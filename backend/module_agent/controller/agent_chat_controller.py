"""智能体会话接口（HTTP）。

提供会话列表、历史消息、删除与运行状态查询，单 Agent / 多 Agent 任务触发与停止，
人工决策提交，以及基于 SSE 的会话事件流与全局状态流订阅；响应统一由
``AgentResponseUtil`` 封装。

包含函数:
api_session_list:             分页获取会话列表
api_session_query_history:    获取会话历史消息
api_session_delete:           删除会话
api_session_get_status:       查询会话运行状态
api_run_agent_task:           触发单 Agent 任务（立即返回，结果通过事件流推送）
api_run_multi_agent:          触发多 Agent 任务
api_stop_task:                停止会话后台任务
api_submit_decision:          提交人工确认/方案选择决策
api_stream_events:            订阅会话事件流（SSE）
api_stream_status:            订阅全局会话状态事件流（SSE）

修改记录:
26-12-08    郑朝军          按编码规范整理注释与格式
"""


import asyncio
from collections.abc import AsyncGenerator
from typing import Annotated, Any

from fastapi import Body, Request
from sqlalchemy.ext.asyncio import AsyncSession
from starlette.responses import JSONResponse, Response, StreamingResponse

from common.aspect.db_session import DBSessionDependency
from common.router import APIRouterPro
from module_agent.dao.agent_dao import AgentSessionDao
from module_agent.entity.vo.agent_vo import (
    HitlDecisionBody,
    RunAgentTaskBody,
    RunMultiAgentBody,
    SessionHistoryBody,
    SessionIdBody,
    SessionListBody,
    StreamEventsBody,
    StreamStatusBody,
)
from module_agent.service.agent_event_bus import AgentEventBus
from module_agent.service.agent_runtime_service import AgentRuntimeService
from module_agent.service.agent_session_service import AgentSessionService
from module_agent.utils.agent_response import AgentResponseUtil
from utils.log_util import logger


agent_chat_controller = APIRouterPro(
    prefix='/agent',
    order_num=20,
    tags=['AI智能体-会话'],
)

G_SSE_HEADERS = {
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    # 关闭反向代理缓冲，否则事件会攒到缓冲区满才下发，表现为「不是流式」
    'X-Accel-Buffering': 'no',
}

# SSE 媒体类型必须带 charset：事件载荷是中文原文（ensure_ascii=False），
# 缺 charset 时个别代理/客户端会按 latin-1 解码导致乱码
G_SSE_MEDIA_TYPE = 'text/event-stream; charset=utf-8'

# 空闲超时：运行中会话不受影响（有心跳续期），无任务时主动收尾，
# 避免浏览器关页/断网后连接长期空挂占用资源
G_SSE_IDLE_TIMEOUT_SECONDS = 180


def _extract_auth_token(request: Request) -> str:
    """从当前 HTTP 请求中提取 ZGIS 鉴权令牌（用于后端拉取文件流附件）。

    优先取 query 参数 ``_auth``，其次取 ``Authorization`` 请求头（剥离 ``Bearer `` 前缀）。
    """
    query_token = str(request.query_params.get('_auth') or '').strip()
    if query_token:
        return query_token
    auth_header = str(request.headers.get('authorization') or '').strip()
    if auth_header.lower().startswith('bearer '):
        return auth_header[7:].strip()
    return auth_header


def _decision_summary(decision: Any, answers: Any) -> str:
    """生成人工决策的可读摘要

    HITL 决策既要点亮模型上下文（让模型知道用户已作答），又不能把原始 JSON
    直接播成聊天气泡，故收敛成一行中文摘要，完整载荷留在 metadata。

    参数:
        decision (Any): 决策值
        answers (Any): 方案选择作答

    返回:
        摘要文本
    """
    parts: list[str] = []
    if decision not in (None, '', []):
        parts.append(f'决策：{decision}')
    if isinstance(answers, list):
        labels: list[str] = []
        for item in answers:
            if isinstance(item, dict):
                header = str(item.get('header') or '').strip()
                selected = item.get('selected')
                if isinstance(selected, list) and selected:
                    text = '、'.join(str(value) for value in selected)
                else:
                    text = str(item.get('custom') or '').strip()
                if text:
                    labels.append(f'{header}：{text}' if header else text)
            elif item:
                labels.append(str(item))
        if labels:
            parts.append('作答：' + '；'.join(labels))
    return '【用户作答】' + '　'.join(parts) if parts else '【用户已提交决策】'


@agent_chat_controller.post('/api_session/list', summary='会话列表')
async def api_session_list(
    request: Request,
    query_db: Annotated[AsyncSession, DBSessionDependency()],
    payload: Annotated[SessionListBody | None, Body()] = None,
) -> JSONResponse:
    """分页获取会话列表

    参数:
        request (Request): 请求对象
        query_db (Annotated[AsyncSession, DBSessionDependency()]): orm对象
        payload (Annotated[SessionListBody | None, Body()]): 查询参数

    返回:
        会话列表
    """
    try:
        body = payload or SessionListBody()
        redis = request.app.state.redis
        result = await AgentSessionService.session_list(
            query_db, redis, body.user_id, max(body.page, 1), max(body.page_size, 1)
        )
        return AgentResponseUtil.success(result)
    except Exception as exc:
        logger.exception(f'[Agent] 会话列表查询失败：{exc}')
        return AgentResponseUtil.failed('会话列表查询失败')


@agent_chat_controller.post('/api_session/query_history', summary='会话历史消息')
async def api_session_query_history(
    request: Request,
    query_db: Annotated[AsyncSession, DBSessionDependency()],
    payload: Annotated[SessionHistoryBody | None, Body()] = None,
) -> JSONResponse:
    """获取会话历史消息

    参数:
        request (Request): 请求对象
        query_db (Annotated[AsyncSession, DBSessionDependency()]): orm对象
        payload (Annotated[SessionHistoryBody | None, Body()]): 查询参数

    返回:
        历史消息
    """
    try:
        if payload is None or not payload.session_id:
            return AgentResponseUtil.failed('Missing session_id')
        result = await AgentSessionService.query_history(
            query_db, payload.session_id, max(payload.page_size, 1), payload.before_msg_idx
        )
        return AgentResponseUtil.success(result)
    except Exception as exc:
        logger.exception(f'[Agent] 会话历史查询失败：{exc}')
        return AgentResponseUtil.failed('会话历史查询失败')


@agent_chat_controller.post('/api_session/delete', summary='删除会话')
async def api_session_delete(
    request: Request,
    query_db: Annotated[AsyncSession, DBSessionDependency()],
    payload: Annotated[SessionIdBody | None, Body()] = None,
) -> JSONResponse:
    """删除会话

    参数:
        request (Request): 请求对象
        query_db (Annotated[AsyncSession, DBSessionDependency()]): orm对象
        payload (Annotated[SessionIdBody | None, Body()]): 会话标识

    返回:
        删除结果
    """
    try:
        if payload is None or not payload.session_id:
            return AgentResponseUtil.failed('Missing session_id')
        redis = request.app.state.redis
        return AgentResponseUtil.success(
            await AgentSessionService.delete_session(query_db, redis, payload.session_id)
        )
    except Exception as exc:
        logger.exception(f'[Agent] 会话删除失败：{exc}')
        return AgentResponseUtil.failed('会话删除失败')


@agent_chat_controller.post('/api_session/get_status', summary='会话运行状态')
async def api_session_get_status(
    request: Request,
    query_db: Annotated[AsyncSession, DBSessionDependency()],
    payload: Annotated[SessionIdBody | None, Body()] = None,
) -> JSONResponse:
    """查询会话运行状态

    与参考实现对齐：缺参与会话不存在均走 ``ret=1 + msg``，成功时 ``data`` 为
    ``{status, engine, pending_reply_id, pending_tool, last_seq, persisted_seq}``。

    参数:
        request (Request): 请求对象
        query_db (Annotated[AsyncSession, DBSessionDependency()]): orm对象
        payload (Annotated[SessionIdBody | None, Body()]): 会话标识

    返回:
        状态数据
    """
    try:
        if payload is None or not payload.session_id:
            return AgentResponseUtil.failed('Missing session_id')
        redis = request.app.state.redis
        result = await AgentSessionService.get_status(query_db, redis, payload.session_id)
        return AgentResponseUtil.failed(result['error']) if result.get('error') else AgentResponseUtil.success(result)
    except Exception as exc:
        logger.exception(f'[Agent] 会话状态查询失败：{exc}')
        return AgentResponseUtil.failed('会话状态查询失败')


@agent_chat_controller.post('/api_agent/run_agent_task', summary='触发单Agent任务')
async def api_run_agent_task(
    request: Request,
    payload: Annotated[RunAgentTaskBody | None, Body()] = None,
) -> JSONResponse:
    """触发单 Agent 任务（立即返回，结果通过事件流推送）

    与参考实现对齐：成功返回 ``{"ret":0,"data":{"status":"started","session_id":...}}``，
    会话不存在时按 session_id 兜底建会话；缺参/会话运行中均走 ``ret=1 + msg``。

    参数:
        request (Request): 请求对象
        payload (Annotated[RunAgentTaskBody | None, Body()]): 任务载荷

    返回:
        触发结果
    """
    try:
        if payload is None or not payload.session_id:
            return AgentResponseUtil.failed('Missing session_id')
        if not payload.auth_token:
            payload.auth_token = _extract_auth_token(request) or None
        redis = request.app.state.redis
        result = await AgentRuntimeService.start_run(redis, payload)
        return AgentResponseUtil.failed(result['error']) if result.get('error') else AgentResponseUtil.success(result)
    except Exception as exc:
        logger.exception(f'[Agent] 任务触发失败：{exc}')
        return AgentResponseUtil.failed('任务触发失败')


@agent_chat_controller.post('/api_agent_multi/run_multi_agent', summary='触发多Agent任务')
async def api_run_multi_agent(
    request: Request,
    payload: Annotated[RunMultiAgentBody | None, Body()] = None,
) -> JSONResponse:
    """触发多 Agent 任务

    当前版本按顺序流水线执行首个 Agent 的配置；完整多 Agent 编排在后续版本提供。

    参数:
        request (Request): 请求对象
        payload (Annotated[RunMultiAgentBody | None, Body()]): 任务载荷

    返回:
        触发结果
    """
    try:
        if payload is None or not payload.session_id:
            return AgentResponseUtil.failed('Missing session_id')
        redis = request.app.state.redis
        role_keys = []
        for item in payload.agents or []:
            if isinstance(item, str):
                role_keys.append(item)
            elif isinstance(item, dict) and item.get('role_key'):
                role_keys.append(str(item['role_key']))
        single = RunAgentTaskBody(
            model=payload.model,
            message=payload.message,
            session_id=payload.session_id,
            isthink=True,
            role_key=role_keys[0] if role_keys else None,
            # 编排模式随载荷下传：事件流里的 run_start / 状态通道要以它为准，
            # 否则多 Agent 会话在状态里永远显示 single
            pipeline_type=payload.pipeline_type,
            user_id=payload.user_id,
            auth_token=payload.auth_token or _extract_auth_token(request) or None,
        )
        result = await AgentRuntimeService.start_run(redis, single)
        return AgentResponseUtil.failed(result['error']) if result.get('error') else AgentResponseUtil.success(result)
    except Exception as exc:
        logger.exception(f'[Agent] 多Agent任务触发失败：{exc}')
        return AgentResponseUtil.failed('多Agent任务触发失败')


@agent_chat_controller.post('/api_agent/stop_task', summary='停止会话任务')
async def api_stop_task(
    request: Request,
    payload: Annotated[SessionIdBody | None, Body()] = None,
) -> JSONResponse:
    """停止会话后台任务

    参数:
        request (Request): 请求对象
        payload (Annotated[SessionIdBody | None, Body()]): 会话标识

    返回:
        停止结果
    """
    try:
        if payload is None or not payload.session_id:
            return AgentResponseUtil.failed('Missing session_id')
        redis = request.app.state.redis
        return AgentResponseUtil.success(await AgentRuntimeService.stop_run(redis, payload.session_id))
    except Exception as exc:
        logger.exception(f'[Agent] 任务停止失败：{exc}')
        return AgentResponseUtil.failed('任务停止失败')


@agent_chat_controller.post('/api_hitl/submit_user_decision', summary='提交人工决策')
async def api_submit_decision(
    request: Request,
    query_db: Annotated[AsyncSession, DBSessionDependency()],
    payload: Annotated[HitlDecisionBody | None, Body()] = None,
) -> JSONResponse:
    """提交人工确认/方案选择决策

    当前版本工具默认放行，决策仅做落库留痕；后续接入 HITL 挂起时会唤醒运行。

    参数:
        request (Request): 请求对象
        query_db (Annotated[AsyncSession, DBSessionDependency()]): orm对象
        payload (Annotated[HitlDecisionBody | None, Body()]): 决策载荷

    返回:
        提交结果
    """
    try:
        if payload is None or not payload.session_id:
            return AgentResponseUtil.failed('Missing session_id')
        redis = request.app.state.redis
        # 落库为一条可读的用户行：content 直接进模型上下文，完整载荷留在 metadata，
        # 既让模型知道「用户已作答」，又不会把生 JSON 播到聊天气泡里。
        summary = _decision_summary(payload.decision, payload.answers)
        await AgentSessionDao.add_message(
            query_db,
            session_id=payload.session_id,
            role='user',
            content=summary,
            msg_type='hitl_decision',
            metadata={
                'reply_id': payload.reply_id,
                'decision': payload.decision,
                'answers': payload.answers,
            },
        )
        # 作答后清掉挂起标识：会话不再处于等待确认态，前端 ask 卡片转为只读
        try:
            await redis.hdel(AgentEventBus._status_key(payload.session_id), 'pending_reply_id')
        except Exception:
            pass
        return AgentResponseUtil.success({})
    except Exception as exc:
        logger.exception(f'[Agent] 决策提交失败：{exc}')
        return AgentResponseUtil.failed('决策提交失败')


@agent_chat_controller.post('/api_agent/stream_events', summary='订阅会话事件流', response_model=None)
async def api_stream_events(
    request: Request,
    query_db: Annotated[AsyncSession, DBSessionDependency()],
    payload: Annotated[StreamEventsBody | None, Body()] = None,
) -> Response:
    """订阅会话事件流（SSE）

    参数:
        request (Request): 请求对象
        query_db (Annotated[AsyncSession, DBSessionDependency()]): orm对象
        payload (Annotated[StreamEventsBody | None, Body()]): 订阅参数

    返回:
        SSE 流
    """
    if payload is None or not payload.session_id:
        return AgentResponseUtil.failed('session_id 不能为空')

    redis = request.app.state.redis
    session_id = payload.session_id
    since_seq = max(int(payload.since_seq or 0), 0)
    with_history = bool(payload.with_history)
    since_msg_idx = max(int(payload.since_msg_idx or 0), 0)

    async def _generator() -> AsyncGenerator[str, None]:
        """补齐历史消息并持续输出会话事件帧（SSE 文本）。"""
        replay_from = since_seq
        if with_history:
            # 原子补齐：DB 快照 + 共享水位。
            # 回放起点不能直接用 since_seq（通常为 0），否则会把「已经落库的内容」
            # 再放一遍，前端在 history_patch 重建之后又追加一次 → 重复渲染。
            # 水位 = max(已落库 seq, 本轮 run_start seq)：前者跳过已落库内容，
            # 后者跳过 run_start（前端收到它会清空 Agent 映射，误伤刚重建的消息）。
            try:
                rows = await AgentSessionDao.fetch_since_msg_idx(query_db, session_id, since_msg_idx)
                floor = await AgentEventBus.get_replay_floor(redis, session_id)
                items = [AgentSessionService.message_to_dict(row) for row in rows] if rows else []
                max_msg_index = max([int(item.get('msg_index') or 0) for item in items], default=0)
                yield (
                    'data: '
                    + AgentResponseUtil.dumps(
                        {
                            'type': 'history_patch',
                            'items': items,
                            'max_msg_index': max_msg_index,
                            'max_seq': floor,
                        }
                    )
                    + '\n\n'
                )
                replay_from = max(since_seq, floor)
            except Exception as exc:
                logger.warning(f'[Agent] 历史补齐失败：{exc}')
        try:
            async for event in AgentEventBus.stream(
                redis, session_id, replay_from, idle_timeout_seconds=G_SSE_IDLE_TIMEOUT_SECONDS
            ):
                if await request.is_disconnected():
                    break
                if event.get('type') == 'heartbeat':
                    yield ': ping\n\n'
                    continue
                yield f'data: {AgentResponseUtil.dumps(event)}\n\n'
                if event.get('type') == 'run_end':
                    break
        except asyncio.CancelledError:
            raise
        except Exception as exc:
            logger.warning(f'[Agent] 事件流异常：{exc}')
            yield f'data: {AgentResponseUtil.dumps({"type": "error", "ret": -1, "msg": "事件流已断开"})}\n\n'

    return StreamingResponse(_generator(), media_type=G_SSE_MEDIA_TYPE, headers=G_SSE_HEADERS)


@agent_chat_controller.post('/api_agent/stream_status', summary='订阅全局状态通道', response_model=None)
async def api_stream_status(
    request: Request,
    payload: Annotated[StreamStatusBody | None, Body()] = None,
) -> Response:
    """订阅全局会话状态事件流（SSE）

    参数:
        request (Request): 请求对象
        payload (Annotated[StreamStatusBody | None, Body()]): 订阅参数

    返回:
        SSE 流
    """
    body = payload or StreamStatusBody()
    redis = request.app.state.redis

    async def _generator() -> AsyncGenerator[str, None]:
        """持续输出全局状态事件帧（SSE 文本）。"""
        try:
            async for event in AgentEventBus.stream_status(
                redis, int(body.since_seq or 0), skip_replay=bool(body.skip_replay)
            ):
                if await request.is_disconnected():
                    break
                if event.get('type') == 'heartbeat':
                    yield ': ping\n\n'
                    continue
                yield f'data: {AgentResponseUtil.dumps(event)}\n\n'
        except asyncio.CancelledError:
            raise
        except Exception as exc:
            logger.warning(f'[Agent] 状态流异常：{exc}')
            # 异常不能静默：前端要靠这条事件知道连接已失效，否则会一直显示「运行中」
            try:
                yield f'data: {AgentResponseUtil.dumps({"type": "error", "ret": -1, "msg": "状态流已断开"})}\n\n'
            except Exception:
                pass

    return StreamingResponse(_generator(), media_type=G_SSE_MEDIA_TYPE, headers=G_SSE_HEADERS)
