"""智能体运行时服务。

组装 agno Agent（模型 + 角色提示词 + MCP 工具 + 多模态附件），把运行事件映射到事件总线，
并按真实发生顺序把思考、工具调用与正文落库为会话消息。

包含类:
AgentTurnWriter:         单轮对话的消息落库器
    begin_thinking:      开启（或延续）思考块
    push_thinking:       追加思考片段
    add_text:            追加正文片段
    flush_thinking:      落库思考内容（同一轮合并到首条思考消息）
    flush_text:          落库正文内容
    save_tool_call:      落库工具调用
    save_tool_result:    落库工具结果
AgentRuntimeService:     智能体运行时
    start_run:           触发单 Agent 任务（fire-and-forget）
    stop_run:            停止会话任务

修改记录:
26-12-08    郑朝军          按编码规范整理注释与格式
"""


import asyncio
import base64
import json
import uuid
from contextlib import AsyncExitStack
from typing import Any

from agno.agent import Agent
from agno.models.message import Message
from agno.run.agent import RunEvent
from redis import asyncio as aioredis
from sqlalchemy.ext.asyncio import AsyncSession

from config.database import DataSourceRegistry
from module_agent.dao.agent_dao import AgentConfigDao, AgentRunDao, AgentSessionDao
from module_agent.entity.do.agent_do import CxAgtMcpserver, CxAgtModel, CxAgtRole
from module_agent.entity.vo.agent_vo import RunAgentTaskBody
from module_agent.service.agent_event_bus import AgentEventBus
from module_agent.utils.agent_attachment import AgentAttachment, AgentAttachmentUtil
from module_agent.utils.agent_mcp import AgentMcpUtil
from utils.log_util import logger


# 计划类工具名（与前端 PLAN_TOOL_NAMES 对齐）：
# 这类工具不按「普通工具」渲染，而是转成 plan 事件驱动计划卡片的状态机
G_PLAN_TOOL_NAMES: set[str] = {'create_plan', 'update_subtask_state', 'finish_subtask'}

# 交互式提问工具名（与前端 ASK_TOOL_NAMES 对齐）
G_ASK_TOOL_NAMES: set[str] = {'ask_user_question'}

# 终止类事件：其 content 是「整轮最终内容」而非增量分片。
# 增量已在 RunContent 中逐片发布并落库，终止事件若再参与追加，
# 同一条回复会被落成两份（历史里出现「武汉武汉」这类重复）。
G_FULL_CONTENT_EVENTS: set[str] = {
    RunEvent.run_completed.value,
    RunEvent.run_content_completed.value,
    RunEvent.run_cancelled.value,
    RunEvent.run_paused.value,
    RunEvent.run_continued.value,
    RunEvent.run_error.value,
}


class AgentTurnWriter:
    '''单轮对话的消息落库器

    按事件产生的真实顺序写入 cx_agt_message，避免思考/工具/正文在历史里错位。
    同时维护「已落库水位」：每落一条消息就把其内容覆盖到的最大 seq 上报总线，
    前端补历史时以此为回放起点，做到不丢不重。
    '''

    def __init__(self, db: AsyncSession, session_id: str, redis: aioredis.Redis | None = None) -> None:
        """初始化单轮落库器。

        参数:
            db (AsyncSession): orm 对象
            session_id (str): 会话标识
            redis (aioredis.Redis | None): Redis 连接，用于上报已落库水位
        """
        self.db = db
        self.session_id = session_id
        self.redis = redis
        self._thinking_buffer: list[str] = []
        self._text_buffer: list[str] = []
        self._thinking_seq = 0
        self._text_seq = 0
        self.thinking_id = 0
        self._thinking_open = False
        self._thinking_msg_id: int | None = None
        self._thinking_text = ''

    async def _mark_persisted(self, seq: int) -> None:
        """上报已落库水位

        参数:
            seq (int): 该消息内容覆盖到的最大事件序号
        """
        if self.redis is None or seq <= 0:
            return
        await AgentEventBus.set_persisted(self.redis, self.session_id, seq)

    def begin_thinking(self) -> int:
        """开启（或延续）思考块

        整轮对话共用一个思考块：正文 / 工具调用之后产生的思考继续追加到同一块，
        避免正文前后各出现一个「已完成思考」。前端按 thinking_id 分组合并。

        返回:
            思考块序号（整轮固定为 1）
        """
        if not self.thinking_id:
            self.thinking_id = 1
        self._thinking_open = True
        return self.thinking_id

    def push_thinking(self, text: str, seq: int = 0) -> None:
        """追加思考片段

        参数:
            text (str): 片段
            seq (int): 该片段的事件序号
        """
        self._thinking_buffer.append(text)
        self._thinking_seq = max(self._thinking_seq, seq)

    def add_text(self, text: str, seq: int = 0) -> None:
        """追加正文片段

        参数:
            text (str): 片段
            seq (int): 该片段的事件序号
        """
        self._thinking_open = False
        self._text_buffer.append(text)
        self._text_seq = max(self._text_seq, seq)

    async def flush_thinking(self) -> str:
        """落库思考内容（同一轮合并到首条思考消息）

        返回:
            本次落库的思考文本
        """
        if not self._thinking_buffer:
            return ''
        content = ''.join(self._thinking_buffer)
        self._thinking_buffer = []
        seq = self._thinking_seq
        if content.strip():
            if self._thinking_msg_id is None:
                message = await AgentSessionDao.add_message(
                    self.db,
                    session_id=self.session_id,
                    role='assistant',
                    content=content,
                    msg_type='thinking',
                    # seq 一并落库：前端 DB 重建时按 metadata.seq 还原段内顺序
                    metadata={'thinking_id': self.thinking_id, 'seq': seq},
                )
                self._thinking_msg_id = message.id
                self._thinking_text = content
            else:
                # 工具调用 / 正文之后再次产生的思考，追加到首条思考消息，保持只展示一次
                self._thinking_text += content
                await AgentSessionDao.update_message_content(self.db, self._thinking_msg_id, self._thinking_text)
            await self._mark_persisted(seq)
        return content

    async def flush_text(self) -> str:
        """落库正文内容

        返回:
            已落库的正文
        """
        if not self._text_buffer:
            return ''
        content = ''.join(self._text_buffer)
        self._text_buffer = []
        seq = self._text_seq
        if content.strip():
            await AgentSessionDao.add_message(
                self.db,
                session_id=self.session_id,
                role='assistant',
                content=content,
                msg_type='text',
                metadata={'seq': seq},
            )
            await self._mark_persisted(seq)
        return content

    async def save_tool_call(
        self, tool_name: str, call_id: str, args: Any, seq: int = 0, title: str = ''
    ) -> None:
        """落库工具调用

        metadata 必须带上 input 与 title：
        * 前端 DB 重建时按 metadata.id 配对工具条目，并从 metadata.input 解析入参
          （计划卡片、提问卡片的还原完全依赖它，存进 content 是读不到的）；
        * metadata.title 是 MCP 工具的中文展示名，实时流与历史重建共用同一来源。

        参数:
            tool_name (str): 工具名
            call_id (str): 调用标识
            args (Any): 入参
            seq (int): 该事件序号
            title (str): 工具展示名
        """
        self._thinking_open = False
        metadata: dict[str, Any] = {
            'id': call_id,
            'tool': tool_name,
            'mcp': str(tool_name).startswith('mcp__'),
            'input': args,
            'seq': seq,
        }
        if title:
            metadata['title'] = title
        await AgentSessionDao.add_message(
            self.db,
            session_id=self.session_id,
            role='assistant',
            content=json.dumps(args, ensure_ascii=False) if not isinstance(args, str) else args,
            msg_type='tool_call',
            metadata=metadata,
        )
        await self._mark_persisted(seq)

    async def save_tool_result(self, tool_name: str, call_id: str, result: Any, seq: int = 0) -> None:
        """落库工具结果

        参数:
            tool_name (str): 工具名
            call_id (str): 调用标识
            result (Any): 结果
            seq (int): 该事件序号
        """
        text = result if isinstance(result, str) else json.dumps(result, ensure_ascii=False, default=str)
        await AgentSessionDao.add_message(
            self.db,
            session_id=self.session_id,
            role='assistant',
            content=text,
            msg_type='tool_result',
            metadata={
                'id': call_id,
                'tool': tool_name,
                'mcp': str(tool_name).startswith('mcp__'),
                'seq': seq,
            },
        )
        await self._mark_persisted(seq)


class AgentRuntimeService:
    '''智能体运行时

    负责组装 agno Agent（模型 + 角色提示词 + MCP 工具 + 多模态附件），把 agno 的运行事件
    映射为 zpub_chat 协议事件写入事件总线，同时把整轮消息落库。

    事件协议约定（三端共用；Web 端固定不可改，故一律「只加字段、不改字段名」）：
    * 生命周期：run_start / agent_start / agent_end / run_end
    * 增量内容：reason_content(+thinking_id) / content / step / step_result / plan
    * 交互：require_user_input / require_user_confirm
    * 错误：ret + msg
    每条事件附带由总线推断的 type 字段，便于日志排查与前向兼容；
    前端仍按既有裸字段消费，行为不变。
    '''

    _tasks: dict[str, asyncio.Task] = {}

    @classmethod
    async def start_run(cls, redis: aioredis.Redis, body: RunAgentTaskBody) -> dict[str, Any]:
        """触发单 Agent 任务（fire-and-forget）

        返回结构对齐参考实现：成功``{'status': 'started', 'session_id': ...}``，
        失败``{'error': '<提示>'}``（接口层转成 ret=1 + msg）。

        参数:
            redis (aioredis.Redis): Redis 连接
            body (RunAgentTaskBody): 触发载荷

        返回:
            触发结果
        """
        session_id = str(body.session_id or '').strip()
        if not session_id:
            return {'error': 'Missing session_id'}
        body.session_id = session_id
        if await AgentEventBus.is_running(redis, session_id):
            return {'error': '会话正在运行'}

        run_id = await AgentEventBus.new_run_id()
        acquired = await AgentEventBus.acquire_task(redis, session_id, run_id)
        if not acquired:
            return {'error': '会话正在运行'}

        # 直接置 running 而不是 pending：参考实现触发后状态立即可见为 running，
        # 前端据此决定是否挂事件流，pending 会让等待确认/停止按钮短暂失联
        engine = (body.pipeline_type or '').strip() or 'single'
        try:
            await AgentEventBus.set_status(redis, session_id, status='running', engine=engine, run_id=run_id)
            task = asyncio.create_task(cls._execute(redis, body, run_id))
            cls._tasks[run_id] = task
            task.add_done_callback(lambda _task, key=run_id: cls._tasks.pop(key, None))
        except Exception as exc:
            await AgentEventBus.release_task(redis, session_id)
            logger.exception(f'[Agent] 任务启动失败：{exc}')
            return {'error': '任务启动失败'}

        return {'status': 'started', 'session_id': session_id}

    @classmethod
    async def stop_run(cls, redis: aioredis.Redis, session_id: str) -> dict[str, Any]:
        """停止会话任务

        与参考实现一致返回 ``{'status': 'stopping', 'session_id': ...}``：
        前端据此立即把按钮切到「停止中」，不必等状态通道回推。
        会话不存在/未运行时同样返回该结构（停止是幂等动作）。

        参数:
            redis (aioredis.Redis): Redis 连接
            session_id (str): 会话标识

        返回:
            停止结果
        """
        await AgentEventBus.request_cancel(redis, session_id)
        return {'status': 'stopping', 'session_id': session_id}

    @classmethod
    async def _publish_status(
        cls,
        redis: aioredis.Redis,
        session_id: str,
        status: str,
        *,
        reason: str | None = None,
        last_seq: int = 0,
    ) -> None:
        """发布全局状态事件

        状态通道前端读的是 status / last_run_reason 两个字段，
        publish_status_event 内部已做别名归一。

        参数:
            redis (aioredis.Redis): Redis 连接
            session_id (str): 会话标识
            status (str): 状态
            reason (str | None): 结束原因
            last_seq (int): 最后事件序号
        """
        try:
            await AgentEventBus.publish_status_event(
                redis,
                {
                    'session_id': session_id,
                    'status': status,
                    'reason': reason,
                    'last_seq': last_seq,
                },
            )
        except Exception as exc:
            logger.debug(f'[Agent] 状态事件发布失败：{exc}')

    @classmethod
    async def _execute(cls, redis: aioredis.Redis, body: RunAgentTaskBody, run_id: str) -> None:
        """执行一次单 Agent 运行

        参数:
            redis (aioredis.Redis): Redis 连接
            body (RunAgentTaskBody): 触发载荷
            run_id (str): 运行标识
        """
        session_id = body.session_id
        engine = (body.pipeline_type or '').strip() or 'single'
        last_seq = 0
        status = 'done'
        reason = 'completed'
        error_message: str | None = None
        try:
            async with DataSourceRegistry.session() as db:
                session = await AgentSessionDao.get_session(db, session_id)
                if session is None:
                    session = await AgentSessionDao.create_session(db, session_id, body.user_id)

                user_text = cls._extract_user_text(body)
                attachments = AgentAttachmentUtil.parse(body.files)
                history = await cls._load_history(db, session_id)
                # 用户消息把附件写进 metadata：前端刷新/换端后仍能还原当时发的图片与文件
                await AgentSessionDao.add_message(
                    db,
                    session_id=session_id,
                    role='user',
                    content=user_text,
                    msg_type='text',
                    metadata={'attachments': [item.to_public() for item in attachments]} if attachments else None,
                )
                await AgentSessionDao.touch_session(
                    db,
                    session_id,
                    title=(session.title or cls._make_title(user_text)),
                    model_name=body.model,
                    rols=body.role_key,
                )

                model_row = await cls._resolve_model(db, body.model)
                if model_row is None:
                    raise RuntimeError('未找到可用模型，请先在 api_model 中配置')
                role_row = await cls._resolve_role(db, body.role_key)
                mcp_rows = await cls._resolve_mcp_servers(db, body, role_row)

                await AgentRunDao.create_run(db, session_id, run_id, engine)
                await AgentEventBus.set_status(redis, session_id, status='running', engine=engine, run_id=run_id)

                # 本轮起点：前端据此清空跨轮 Agent 映射、定位提问气泡插入点。
                # 该事件不进回放（序号记入 status.run_start_seq），否则会在 DB 重建之后
                # 把刚重建的消息映射清掉，造成重复气泡。
                started = await AgentEventBus.publish(
                    redis,
                    session_id,
                    {
                        'type': 'run_start',
                        # 参考实现的 run_start 带 session_id：多端订阅时前端据此确认
                        # 「这帧属于当前会话」，缺它会让多标签页互相串帧
                        'session_id': session_id,
                        'engine': engine,
                        'pipeline_type': engine,
                        'run_id': run_id,
                    },
                )
                last_seq = int(started.get('seq') or 0)
                await AgentEventBus.mark_run_start(redis, session_id, last_seq)
                # 一开始就广播 running：多端/多标签页据此自动挂上事件流，不必轮询
                await cls._publish_status(redis, session_id, 'running', last_seq=last_seq)

                agent_name = role_row.name if role_row is not None else 'assistant'
                published = await AgentEventBus.publish(redis, session_id, {'type': 'agent_start', 'agent': agent_name})
                last_seq = int(published.get('seq') or last_seq)

                writer = AgentTurnWriter(db, session_id, redis)
                last_seq = await cls._run_agent(
                    redis=redis,
                    body=body,
                    model_row=model_row,
                    role_row=role_row,
                    mcp_rows=mcp_rows,
                    history=history,
                    attachments=attachments,
                    writer=writer,
                    agent_name=agent_name,
                    last_seq=last_seq,
                )
                if await AgentEventBus.is_cancelled(redis, session_id):
                    status, reason = 'cancelled', 'stopped'
                await writer.flush_thinking()
                await writer.flush_text()
                published = await AgentEventBus.publish(
                    redis, session_id, {'type': 'agent_end', 'agent': agent_name}
                )
                last_seq = int(published.get('seq') or last_seq)
                await cls._refresh_session_stats(db, session_id)
                await AgentRunDao.finish_run(
                    db, run_id, status=status, reason=reason, error=error_message, last_seq=last_seq
                )
        except Exception as exc:
            status, reason = 'error', 'error'
            error_message = str(exc)
            logger.exception(f'[Agent] 运行异常 session={session_id}: {exc}')
            try:
                await AgentEventBus.publish(
                    redis, session_id, {'ret': -1, 'msg': f'执行失败：{error_message[:300]}'}
                )
            except Exception:
                pass
        finally:
            try:
                # last_seq 必须等于 run_end 自身序号：前端拿它当下一轮续传水位，
                # 若小于自身序号，重连会重复收到同一条 run_end
                end_seq = await AgentEventBus.next_seq(redis, session_id)
                await AgentEventBus.publish(
                    redis,
                    session_id,
                    {
                        'type': 'run_end',
                        'status': status,
                        'reason': reason,
                        'error': error_message,
                        'last_seq': end_seq,
                    },
                    seq=end_seq,
                )
                last_seq = end_seq
            except Exception:
                pass
            run_status = 'idle' if status == 'done' else status
            if status == 'done':
                # 正常收尾时把已落库水位对齐到末尾序号：run_end / agent_end 等控制事件
                # 不产生消息行，水位若停在上一条消息上，前端每次收尾都会判「内存落后于 DB」
                # 而整段重载历史。失败/取消仍保留真实水位，避免掩盖未落库内容。
                try:
                    await AgentEventBus.set_persisted(redis, session_id, last_seq)
                except Exception:
                    pass
            try:
                await AgentEventBus.set_status(redis, session_id, status=run_status, engine=engine, run_id=run_id)
            except Exception:
                pass
            await AgentEventBus.release_task(redis, session_id)
            await cls._publish_status(redis, session_id, run_status, reason=reason, last_seq=last_seq)

    @classmethod
    async def _run_agent(
        cls,
        *,
        redis: aioredis.Redis,
        body: RunAgentTaskBody,
        model_row: CxAgtModel,
        role_row: CxAgtRole | None,
        mcp_rows: list[CxAgtMcpserver],
        history: list[Message],
        attachments: list[AgentAttachment],
        writer: AgentTurnWriter,
        agent_name: str,
        last_seq: int = 0,
    ) -> int:
        """构建并运行 agno Agent，把事件映射到总线

        参数:
            redis (aioredis.Redis): Redis 连接
            body (RunAgentTaskBody): 触发载荷
            model_row (CxAgtModel): 模型配置
            role_row (CxAgtRole | None): 角色配置
            mcp_rows (list[CxAgtMcpserver]): MCP 服务器配置
            history (list[Message]): 历史消息
            attachments (list[AgentAttachment]): 本轮附件
            writer (AgentTurnWriter): 消息落库器
            agent_name (str): Agent 名称
            last_seq (int): 起始事件序号

        返回:
            最后事件序号
        """
        async with AsyncExitStack() as stack:
            tools = await cls._build_tools(stack, mcp_rows)
            agent = cls._build_agent(model_row, role_row, tools, body.isthink)
            auth_token = str(body.auth_token or '').strip()
            loaded_images = await AgentAttachmentUtil.load_image_map(attachments, auth_token=auth_token)
            user_text = await cls._compose_user_text(
                cls._extract_user_text(body),
                attachments,
                auth_token=auth_token,
                loaded_image_ids=set(loaded_images.keys()),
            )
            image_parts = [loaded_images[item.id] for item in attachments if item.is_image and item.id in loaded_images]
            user_message = await cls._build_user_message(user_text, image_parts)
            messages = [*history, user_message]

            async for chunk in agent.arun(messages, stream=True, stream_events=True):
                if await AgentEventBus.is_cancelled(redis, body.session_id):
                    break
                event = getattr(chunk, 'event', None)
                reasoning = getattr(chunk, 'reasoning_content', None)
                content = getattr(chunk, 'content', None)

                if event == RunEvent.tool_call_started:
                    tool = getattr(chunk, 'tool', None)
                    if tool is not None:
                        await writer.flush_thinking()
                        await writer.flush_text()
                        last_seq = await cls._publish_tool_call(
                            redis=redis,
                            body=body,
                            tool=tool,
                            mcp_rows=mcp_rows,
                            writer=writer,
                            agent_name=agent_name,
                            last_seq=last_seq,
                        )
                    continue

                if event in (RunEvent.tool_call_completed, RunEvent.tool_call_error):
                    tool = getattr(chunk, 'tool', None)
                    if tool is not None:
                        last_seq = await cls._publish_tool_result(
                            redis=redis,
                            body=body,
                            tool=tool,
                            writer=writer,
                            agent_name=agent_name,
                            last_seq=last_seq,
                        )
                    continue

                # 失败事件先处理：它的 content 是错误文案，不能当正文落库
                if event == RunEvent.run_error.value:
                    message = getattr(chunk, 'content', None) or '模型执行失败'
                    published = await AgentEventBus.publish(
                        redis, body.session_id, {'ret': -1, 'msg': str(message)[:300], 'agent': agent_name}
                    )
                    last_seq = int(published.get('seq') or last_seq)
                    continue

                # 终止事件携带整段最终内容，增量分片已在上面发过，跳过以免双份正文
                if event in G_FULL_CONTENT_EVENTS:
                    continue

                if reasoning:
                    # 先由落库器分配 thinking_id，再带 id 发布：前端靠它把连续分片合并成同一块
                    thinking_id = writer.begin_thinking()
                    published = await AgentEventBus.publish(
                        redis,
                        body.session_id,
                        {'reason_content': str(reasoning), 'thinking_id': thinking_id, 'agent': agent_name},
                    )
                    last_seq = int(published.get('seq') or last_seq)
                    writer.push_thinking(str(reasoning), last_seq)
                    continue

                if content:
                    published = await AgentEventBus.publish(
                        redis,
                        body.session_id,
                        {'content': str(content), 'agent': agent_name},
                    )
                    last_seq = int(published.get('seq') or last_seq)
                    writer.add_text(str(content), last_seq)
                    continue

            await writer.flush_thinking()
            await writer.flush_text()
        return last_seq

    @classmethod
    async def _publish_tool_call(
        cls,
        *,
        redis: aioredis.Redis,
        body: RunAgentTaskBody,
        tool: Any,
        mcp_rows: list[CxAgtMcpserver],
        writer: AgentTurnWriter,
        agent_name: str,
        last_seq: int,
    ) -> int:
        """发布工具调用事件（计划类/提问类工具走专用事件）

        参数:
            redis (aioredis.Redis): Redis 连接
            body (RunAgentTaskBody): 触发载荷
            tool (Any): agno 工具对象
            mcp_rows (list[CxAgtMcpserver]): MCP 服务器配置
            writer (AgentTurnWriter): 消息落库器
            agent_name (str): Agent 名称
            last_seq (int): 当前事件序号

        返回:
            最后序号
        """
        tool_name = str(getattr(tool, 'tool_name', '') or '')
        call_id = str(getattr(tool, 'tool_call_id', '') or '')
        args = cls._jsonable(getattr(tool, 'tool_args', None))
        parsed = cls._as_dict(args)

        # 计划类工具：转成 plan 事件驱动计划卡片，不按普通工具渲染
        if tool_name in G_PLAN_TOOL_NAMES:
            plan_payload = cls._build_plan_payload(tool_name, parsed)
            if plan_payload is not None:
                published = await AgentEventBus.publish(
                    redis,
                    body.session_id,
                    {'step': tool_name, 'plan': plan_payload, 'id': call_id, 'agent': agent_name},
                )
                return int(published.get('seq') or last_seq)

        published = await AgentEventBus.publish(
            redis,
            body.session_id,
            {
                'step': tool_name,
                'id': call_id,
                'mcp': tool_name.startswith('mcp__'),
                'input': args,
                'title': cls._tool_title(tool_name, mcp_rows),
                'agent': agent_name,
            },
        )
        last_seq = int(published.get('seq') or last_seq)
        await writer.save_tool_call(
            tool_name, call_id, args, last_seq, title=cls._tool_title(tool_name, mcp_rows)
        )

        # 交互式提问：工具条目就绪后再下发问题载荷，前端就地转成可交互卡片
        if tool_name in G_ASK_TOOL_NAMES:
            last_seq = await cls._publish_require_user_input(
                redis=redis, body=body, parsed=parsed, call_id=call_id, agent_name=agent_name, last_seq=last_seq
            )
        return last_seq

    @classmethod
    async def _publish_require_user_input(
        cls,
        *,
        redis: aioredis.Redis,
        body: RunAgentTaskBody,
        parsed: dict[str, Any],
        call_id: str,
        agent_name: str,
        last_seq: int,
    ) -> int:
        """发布交互式提问事件

        参数:
            redis (aioredis.Redis): Redis 连接
            body (RunAgentTaskBody): 触发载荷
            parsed (dict[str, Any]): 工具入参
            call_id (str): 工具调用标识
            agent_name (str): Agent 名称
            last_seq (int): 当前事件序号

        返回:
            最后序号
        """
        questions = parsed.get('questions')
        if not isinstance(questions, list) or not questions:
            return last_seq
        reply_id = str(uuid.uuid4())
        try:
            published = await AgentEventBus.publish(
                redis,
                body.session_id,
                {
                    'require_user_input': {
                        'tool_call_id': call_id,
                        'reply_id': reply_id,
                        'questions': questions,
                    },
                    'agent': agent_name,
                },
            )
            last_seq = int(published.get('seq') or last_seq)
            # 挂起标识落状态，供 get_status 展示与 HITL 提交校验
            try:
                await redis.hset(AgentEventBus._status_key(body.session_id), mapping={'pending_reply_id': reply_id})
            except Exception:
                pass
        except Exception as exc:
            logger.warning(f'[Agent] 提问事件发布失败：{exc}')
        return last_seq

    @classmethod
    async def _publish_tool_result(
        cls,
        *,
        redis: aioredis.Redis,
        body: RunAgentTaskBody,
        tool: Any,
        writer: AgentTurnWriter,
        agent_name: str,
        last_seq: int,
    ) -> int:
        """发布工具结果事件

        参数:
            redis (aioredis.Redis): Redis 连接
            body (RunAgentTaskBody): 触发载荷
            tool (Any): agno 工具对象
            writer (AgentTurnWriter): 消息落库器
            agent_name (str): Agent 名称
            last_seq (int): 当前事件序号

        返回:
            最后序号
        """
        tool_name = str(getattr(tool, 'tool_name', '') or '')
        call_id = str(getattr(tool, 'tool_call_id', '') or '')
        result = getattr(tool, 'result', None)
        # 计划类工具的结果只是确认回执，前端已由 plan 事件表达状态，不再走普通工具结果
        if tool_name in G_PLAN_TOOL_NAMES:
            return last_seq
        text = result if isinstance(result, str) else json.dumps(result, ensure_ascii=False, default=str)
        # 注意：这里**不能**带 step 字段。
        # 前端（Web / Flutter 一致）按「先 step 后 step_result」的顺序判定事件语义，
        # step_result 一旦附带 step 会被当成「工具开始」，结果事件永远走不到配对分支，
        # 表现为工具结果全丢且重复渲染一个工具条目。工具名前端并不需要（按 id 配对）。
        published = await AgentEventBus.publish(
            redis,
            body.session_id,
            {
                'step_result': text,
                'id': call_id,
                'is_subtask': False,
                'agent': agent_name,
            },
        )
        last_seq = int(published.get('seq') or last_seq)
        await writer.save_tool_result(tool_name, call_id, result, last_seq)
        if tool_name in G_ASK_TOOL_NAMES:
            try:
                await redis.hdel(AgentEventBus._status_key(body.session_id), 'pending_reply_id')
            except Exception:
                pass
        return last_seq

    @staticmethod
    def _jsonable(value: Any) -> Any:
        """递归转成可 JSON 序列化的结构

        工具入参来自 MCP，可能包含非标量对象；直接塞进事件载荷会让
        SSE 序列化抛 TypeError，整条流因此中断。

        参数:
            value (Any): 原始值

        返回:
            可序列化值
        """
        if value is None or isinstance(value, (str, int, float, bool)):
            return value
        if isinstance(value, dict):
            return {str(key): AgentRuntimeService._jsonable(item) for key, item in value.items()}
        if isinstance(value, (list, tuple, set)):
            return [AgentRuntimeService._jsonable(item) for item in value]
        return str(value)

    @staticmethod
    def _as_dict(value: Any) -> dict[str, Any]:
        """把工具入参归一为字典

        参数:
            value (Any): 原始入参

        返回:
            字典
        """
        if isinstance(value, dict):
            return value
        if isinstance(value, str):
            try:
                parsed = json.loads(value)
            except (json.JSONDecodeError, TypeError):
                return {}
            return parsed if isinstance(parsed, dict) else {}
        return {}

    @classmethod
    def _build_plan_payload(cls, tool_name: str, parsed: dict[str, Any]) -> dict[str, Any] | None:
        """构造 plan 事件载荷

        前端约定：create_plan 读 plan.subtasks（或 plan.tasks）；
        update_subtask_state 读 plan.subtask_idx + plan.state；finish_subtask 读 plan.subtask_idx。

        参数:
            tool_name (str): 计划工具名
            parsed (dict[str, Any]): 工具入参

        返回:
            plan 载荷；无法构造时返回 None
        """
        if tool_name == 'create_plan':
            subtasks = parsed.get('subtasks') or parsed.get('tasks')
            if subtasks is None and not parsed:
                return None
            payload = dict(parsed)
            if subtasks is not None:
                payload['subtasks'] = subtasks
            return payload
        if tool_name == 'update_subtask_state':
            if 'subtask_idx' not in parsed:
                return None
            return {
                'subtask_idx': parsed.get('subtask_idx'),
                'state': parsed.get('state') or parsed.get('status') or 'in_progress',
            }
        if tool_name == 'finish_subtask':
            if 'subtask_idx' not in parsed:
                return None
            return {'subtask_idx': parsed.get('subtask_idx')}
        return None

    @staticmethod
    def _tool_title(tool_name: str, mcp_rows: list[CxAgtMcpserver]) -> str:
        """生成工具展示名（MCP 服务器中文名 + 工具短名）

        前端优先用该字段渲染，缺失时回退「剥离 mcp__ 前缀的短名」。

        参数:
            tool_name (str): 工具名
            mcp_rows (list[CxAgtMcpserver]): MCP 服务器配置

        返回:
            展示名；非 MCP 工具返回空串
        """
        if not tool_name.startswith('mcp__'):
            return ''
        rest = tool_name[len('mcp__') :]
        for row in mcp_rows:
            prefix = f'{row.server_key}__'
            if rest.startswith(prefix):
                short = rest[len(prefix) :]
                return f'{row.name}·{short}' if row.name else short
        return ''

    @classmethod
    async def _compose_user_text(
        cls,
        text: str,
        attachments: list[AgentAttachment],
        *,
        auth_token: str = '',
        loaded_image_ids: set[str] | None = None,
    ) -> str:
        """拼接用户输入与附件上下文

        参数:
            text (str): 用户文本
            attachments (list[AgentAttachment]): 附件列表
            auth_token (str): ZGIS 鉴权令牌
            loaded_image_ids (set[str] | None): 已成功拉取的图片附件 ID 集合

        返回:
            注入模型前的用户文本
        """
        if not attachments:
            return text
        context = await AgentAttachmentUtil.build_text_context(
            attachments, auth_token=auth_token, loaded_image_ids=loaded_image_ids
        )
        if not context:
            return text
        return f'{text}\n\n{context}' if text else context

    @classmethod
    async def _build_user_message(cls, text: str, image_parts: list[tuple[bytes, str]]) -> Message:
        """构造用户消息（图片以多模态方式随消息下发）

        图片取二进制直接内联：文件服务是内网地址，外呼的模型 API 无法回源拉取，
        只能由后端取回后以 bytes/base64 形式附在消息上。

        参数:
            text (str): 用户文本（已含附件文本上下文）
            image_parts (list[tuple[bytes, str]]): 已拉取的图片列表 [(bytes, fmt), ...]

        返回:
            agno Message
        """
        if not image_parts:
            return Message(role='user', content=text)
        try:
            from agno.media import Image

            images = []
            for data, fmt in image_parts:
                image = cls._make_image(Image, data, fmt)
                if image is not None:
                    images.append(image)
            if not images:
                return Message(role='user', content=text)
            return Message(role='user', content=text, images=images)
        except Exception as exc:
            logger.warning(f'[Agent] 图片附加失败，降级为纯文本：{exc}')
            return Message(role='user', content=text)

    @staticmethod
    def _make_image(image_cls: Any, data: bytes, fmt: str) -> Any:
        """构造 agno Image（兼容不同版本的构造签名）

        参数:
            image_cls (Any): agno.media.Image
            data (bytes): 图片二进制
            fmt (str): 图片格式

        返回:
            Image 实例；失败返回 None
        """
        for kwargs in ({'content': data, 'format': fmt}, {'content': data}):
            try:
                return image_cls(**kwargs)
            except TypeError:
                continue
        try:
            payload = base64.b64encode(data).decode()
            return image_cls(url=f'data:image/{fmt};base64,{payload}')
        except Exception:
            return None

    @classmethod
    def _build_agent(
        cls,
        model_row: CxAgtModel,
        role_row: CxAgtRole | None,
        tools: list[Any],
        is_think: bool,
    ) -> Agent:
        """构建 agno Agent

        参数:
            model_row (CxAgtModel): 模型配置
            role_row (CxAgtRole | None): 角色配置
            tools (list[Any]): 工具列表
            is_think (bool): 是否启用思考

        返回:
            Agent 实例
        """
        model = cls._build_model(model_row, is_think)
        instructions: list[str] = []
        if role_row is not None and role_row.system_prompt:
            instructions.append(role_row.system_prompt)
        kwargs: dict[str, Any] = {
            'model': model,
            'tools': tools,
            'markdown': True,
            'debug_mode': False,
        }
        if instructions:
            kwargs['instructions'] = instructions
        return Agent(**kwargs)

    @classmethod
    def _build_model(cls, model_row: CxAgtModel, is_think: bool) -> Any:
        """按模型配置构建 agno 模型对象

        参数:
            model_row (CxAgtModel): 模型配置
            is_think (bool): 是否启用思考

        返回:
            agno 模型实例
        """
        provider = (model_row.provider or '').lower()
        api_key = model_row.api_key or ''
        base_url = model_row.api_base or None
        common: dict[str, Any] = {
            'id': model_row.model_name,
            'api_key': api_key,
            'temperature': float(model_row.temperature or 0.7),
            'top_p': float(model_row.top_p or 1.0),
            'max_tokens': int(model_row.max_tokens or 4096),
            'timeout': max(int(model_row.timeout or 60000) / 1000, 5.0),
            'retries': int(model_row.retry_times or 3),
        }
        if 'deepseek' in provider or '深度求索' in provider or 'deepseek' in (model_row.model_name or '').lower():
            from agno.models.deepseek import DeepSeek

            return DeepSeek(**common, base_url=base_url or 'https://api.deepseek.com', use_thinking=bool(is_think))
        from agno.models.openai import OpenAIChat

        return OpenAIChat(**common, base_url=base_url)

    @classmethod
    async def _build_tools(cls, stack: AsyncExitStack, mcp_rows: list[CxAgtMcpserver]) -> list[Any]:
        """连接 MCP 服务器并构建工具列表

        参数:
            stack (AsyncExitStack): 异步上下文栈
            mcp_rows (list[CxAgtMcpserver]): MCP 服务器配置

        返回:
            工具列表
        """
        from agno.tools.mcp import MCPTools

        tools: list[Any] = []
        for row in mcp_rows:
            kwargs = AgentMcpUtil.build_kwargs(row.config, prefix=f'mcp__{row.server_key}_')
            if not kwargs.get('url') and not kwargs.get('command'):
                continue
            try:
                toolkit = await stack.enter_async_context(MCPTools(**kwargs))
                tools.append(toolkit)
            except Exception as exc:
                logger.warning(f'[Agent] MCP 服务器 {row.server_key} 连接失败：{exc}')
        return tools

    @classmethod
    async def _resolve_model(cls, db: AsyncSession, model_key: str | None) -> CxAgtModel | None:
        """解析本次运行使用的模型

        参数:
            db (AsyncSession): orm对象
            model_key (str | None): 模型标识

        返回:
            模型配置
        """
        if model_key:
            row = await AgentConfigDao.get_by_key(db, CxAgtModel, 'model_key', model_key)
            if row is not None:
                return row
        rows = await AgentConfigDao.list_rows(db, CxAgtModel)
        for row in rows:
            if row.is_default and not row.disabled:
                return row
        for row in rows:
            if not row.disabled:
                return row
        return None

    @classmethod
    async def _resolve_role(cls, db: AsyncSession, role_key: str | None) -> CxAgtRole | None:
        """解析角色配置

        参数:
            db (AsyncSession): orm对象
            role_key (str | None): 角色标识

        返回:
            角色配置或None
        """
        if not role_key:
            return None
        return await AgentConfigDao.get_by_key(db, CxAgtRole, 'role_key', role_key)

    @classmethod
    async def _resolve_mcp_servers(
        cls, db: AsyncSession, body: RunAgentTaskBody, role_row: CxAgtRole | None
    ) -> list[CxAgtMcpserver]:
        """解析启用的 MCP 服务器

        参数:
            db (AsyncSession): orm对象
            body (RunAgentTaskBody): 触发载荷
            role_row (CxAgtRole | None): 角色配置

        返回:
            MCP 服务器列表
        """
        keys = [str(item) for item in (body.mcp_servers or []) if item]
        if not keys and role_row is not None and role_row.mcp_servers:
            keys = [item.strip() for item in str(role_row.mcp_servers).split(',') if item.strip()]
        if not keys:
            return []
        rows = await AgentConfigDao.list_rows(db, CxAgtMcpserver)
        wanted = set(keys)
        return [row for row in rows if row.server_key in wanted and not row.disabled]

    @classmethod
    async def _load_history(cls, db: AsyncSession, session_id: str, limit: int = 20) -> list[Message]:
        """加载历史对话（供上下文使用）

        仅回填正文：历史里的图片不再重复内联（单轮图片已消费过，多轮反复附会成倍放大
        token 开销）；文档类附件在其当轮已以抽取文本形式进入上下文。

        DAO 的 fetch_history 已按「取最新一页后升序」返回，这里显式按 msg_index 升序
        整理后直接交给模型；若再次翻转，模型会把最早的提问当成最后一轮输入，
        表现为「第二轮输入仍按第一轮的问题执行」。

        参数:
            db (AsyncSession): orm对象
            session_id (str): 会话标识
            limit (int): 最大条数

        返回:
            历史消息（时间正序）
        """
        rows, _has_more = await AgentSessionDao.fetch_history(db, session_id, limit, None)
        messages: list[Message] = []
        # 上下文必须时间正序：最早的在最前、最新一轮在末尾，模型才能正确理解本轮意图
        for row in sorted(rows, key=lambda item: (item.msg_index or 0, item.id or 0)):
            if row.msg_type != 'text':
                continue
            role = 'user' if row.rol == 'user' else 'assistant'
            messages.append(Message(role=role, content=row.content))
        return messages

    @classmethod
    async def _refresh_session_stats(cls, db: AsyncSession, session_id: str) -> None:
        """刷新会话统计信息

        参数:
            db (AsyncSession): orm对象
            session_id (str): 会话标识
        """
        rows, _has_more = await AgentSessionDao.fetch_history(db, session_id, 10000, None)
        await AgentSessionDao.touch_session(db, session_id, total_messages=len(rows))

    @staticmethod
    def _extract_user_text(body: RunAgentTaskBody) -> str:
        """提取本轮用户输入文本

        参数:
            body (RunAgentTaskBody): 触发载荷

        返回:
            用户文本
        """
        if isinstance(body.message, str):
            return body.message
        texts = []
        for item in body.message or []:
            content = getattr(item, 'content', None)
            if getattr(item, 'role', 'user') == 'user' and content is not None:
                texts.append(str(content))
        return texts[-1] if texts else ''

    @staticmethod
    def _make_title(text: str) -> str:
        """由首条消息生成标题

        参数:
            text (str): 用户文本

        返回:
            标题
        """
        title = (text or '').strip().replace('\n', ' ')
        return title[:30] or '新对话'
