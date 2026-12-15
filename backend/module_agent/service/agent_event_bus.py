"""智能体事件总线。

以 Redis Stream 承载会话事件，配合自增 seq 实现断点续传：会话事件流、事件序号、
运行状态、全局状态通道、运行权互斥标记与取消标记各自使用独立键。

包含类:
AgentEventBus:               智能体事件总线
    next_seq:                生成下一个事件序号
    infer_event_type:        推断事件类型（仅在调用方未显式给出 type 时兜底）
    publish:                 发布会话事件
    fetch_since:             回放指定序号之后的事件
    stream:                  实时订阅会话事件（回放 + 阻塞读取）
    set_status:              写入会话运行状态
    set_persisted:           记录「已落库水位」
    mark_run_start:          记录本轮 run_start 的序号
    get_replay_floor:        取回放下限（已落库水位与本轮 run_start 的较大者）
    get_status:              读取会话运行状态
    publish_status_event:    发布全局状态通道事件
    stream_status:           订阅全局状态通道
    acquire_task:            申请会话运行权
    release_task:            释放会话运行权
    is_running:              会话是否有运行中的任务
    request_cancel:          请求取消会话任务
    is_cancelled:            是否已请求取消
    new_run_id:              生成运行标识
    sleep:                   异步等待（便于运行器内统一引用）

修改记录:
26-12-08    郑朝军          按编码规范整理注释与格式
"""


import asyncio
import json
import time
import uuid
from collections.abc import AsyncGenerator
from typing import Any

from redis import asyncio as aioredis
from redis.exceptions import TimeoutError as RedisTimeoutError

from utils.log_util import logger


# XREAD 阻塞读取毫秒数。
# redis-py 8.x 默认 socket 读超时为 5s（redis._defaults.DEFAULT_SOCKET_TIMEOUT），
# 若 BLOCK 大于该值，每次阻塞都会被客户端判定为读超时并抛异常，
# 导致 SSE 长连接反复断开、前端不断重连（表现为空闲时也周期性发起请求）。
# 因此阻塞时长必须小于 5s，由外层循环以心跳续期。
G_XREAD_BLOCK_MS: int = 2000

# 心跳发送间隔（秒）。
# XREAD 每 2s 空转一次，若每次都发心跳，一小时会产生 1800 条 ping（纯浪费带宽）。
# 心跳只承担两件事：1) 穿透反向代理的空闲超时（Nginx 默认 60s）；2) 探测客户端断开。
# 15s 足以满足两者，同时对前端渲染无副作用（注释帧不产生事件）。
G_HEARTBEAT_INTERVAL_SECONDS: int = 15

# 回放时单次最多读取的条目数，与 EVENT_MAXLEN 对齐：
# 必须 ≥ MAXLEN，否则「最老的一批已被截断、次老的一批又读不到」会造成续传缺口。
G_REPLAY_LIMIT: int = 5000

# 纯增量帧的事件类型：参考协议里这类帧**不带** type，前端按裸字段
# （content / reason_content / step / step_result / plan）判语义。
# 给它们补 type 会让「按 type 分流、无 type 才走增量分支」的前端把整段正文吞掉。
G_BARE_EVENT_TYPES: set[str] = {'content', 'reasoning', 'tool_call', 'tool_result', 'plan'}


class AgentEventBus:
    '''智能体事件总线

    以 Redis Stream 承载会话事件，配合自增 seq 实现断点续传：
    * `agt:evt:{session_id}`  会话事件流（MAXLEN 截断，保留近期事件供回放）
    * `agt:seq:{session_id}`  会话事件序号
    * `agt:status:{session_id}` 会话运行状态（Hash：status / engine / last_seq / run_id）
    * `agt:status_stream`     全局状态通道
    * `agt:task:{session_id}` 运行中的 run_id（互斥标记）
    * `agt:cancel:{session_id}` 取消标记
    '''

    STREAM_KEY_PREFIX: str = 'agt:evt'
    SEQ_KEY_PREFIX: str = 'agt:seq'
    STATUS_KEY_PREFIX: str = 'agt:status'
    STATUS_STREAM_KEY: str = 'agt:status_stream'
    STATUS_SEQ_KEY: str = 'agt:status_seq'
    TASK_KEY_PREFIX: str = 'agt:task'
    CANCEL_KEY_PREFIX: str = 'agt:cancel'
    EVENT_MAXLEN: int = 5000
    EVENT_TTL_SECONDS: int = 7 * 24 * 3600

    @classmethod
    def _event_key(cls, session_id: str) -> str:
        """会话事件流键

        参数:
            session_id (str): 会话标识

        返回:
            Redis 键
        """
        return f'{cls.STREAM_KEY_PREFIX}:{session_id}'

    @classmethod
    def _seq_key(cls, session_id: str) -> str:
        """会话事件序号键

        参数:
            session_id (str): 会话标识

        返回:
            Redis 键
        """
        return f'{cls.SEQ_KEY_PREFIX}:{session_id}'

    @classmethod
    def _status_key(cls, session_id: str) -> str:
        """会话状态键

        参数:
            session_id (str): 会话标识

        返回:
            Redis 键
        """
        return f'{cls.STATUS_KEY_PREFIX}:{session_id}'

    @classmethod
    def _task_key(cls, session_id: str) -> str:
        """会话任务键

        参数:
            session_id (str): 会话标识

        返回:
            Redis 键
        """
        return f'{cls.TASK_KEY_PREFIX}:{session_id}'

    @classmethod
    def _cancel_key(cls, session_id: str) -> str:
        """会话取消标记键

        参数:
            session_id (str): 会话标识

        返回:
            Redis 键
        """
        return f'{cls.CANCEL_KEY_PREFIX}:{session_id}'

    @classmethod
    async def next_seq(cls, redis: aioredis.Redis, session_id: str) -> int:
        """生成下一个事件序号

        参数:
            redis (aioredis.Redis): Redis 连接
            session_id (str): 会话标识

        返回:
            序号
        """
        return int(await redis.incr(cls._seq_key(session_id)))

    @classmethod
    def infer_event_type(cls, payload: dict[str, Any]) -> str:
        """推断事件类型（仅在调用方未显式给出 type 时兜底）

        结果有两类用途：
        * 控制帧（run_start / agent_start / agent_end / run_end / history_patch /
          heartbeat / error 等）把 type 写进帧里，前端据此走控制分支；
        * 增量帧（content / reason_content / step / step_result / plan）只用于内部
          判定，**不写进帧里**，保持与参考实现一致的裸字段形态。

        参数:
            payload (dict[str, Any]): 事件载荷

        返回:
            事件类型
        """
        explicit = payload.get('type')
        if explicit:
            return str(explicit)
        # 顺序敏感：plan 类事件同时带 step，必须先于 tool_call 判定
        if payload.get('plan') is not None:
            return 'plan'
        if payload.get('step_result') is not None:
            return 'tool_result'
        if payload.get('step') is not None:
            return 'tool_call'
        if payload.get('require_user_input') is not None:
            return 'require_user_input'
        if payload.get('require_user_confirm') is not None:
            return 'require_user_confirm'
        if payload.get('reason_content') is not None:
            return 'reasoning'
        if payload.get('content') is not None:
            return 'content'
        ret = payload.get('ret')
        if ret is not None:
            try:
                return 'error' if int(ret) != 0 else 'ok'
            except (TypeError, ValueError):
                return 'error'
        return 'event'

    @classmethod
    async def publish(
        cls, redis: aioredis.Redis, session_id: str, event: dict[str, Any], *, seq: int | None = None
    ) -> dict[str, Any]:
        """发布会话事件

        参数:
            redis (aioredis.Redis): Redis 连接
            session_id (str): 会话标识
            event (dict[str, Any]): 事件载荷（seq / type 由总线填充）
            seq (int | None): 指定序号（用于需要在载荷里引用自身序号的场景，如 run_end.last_seq）

        返回:
            已填充 seq 的事件
        """
        if seq is None:
            seq = await cls.next_seq(redis, session_id)
        payload = dict(event)
        payload['seq'] = seq
        # 增量帧保持「裸字段」形态（不带 type）：与参考实现的帧结构逐字段对齐，
        # 避免对方的 type 分支把正文/工具帧当成未知控制事件丢弃
        event_type = cls.infer_event_type(payload)
        if payload.get('type') or event_type not in G_BARE_EVENT_TYPES:
            payload['type'] = event_type
        await redis.xadd(
            cls._event_key(session_id),
            {'data': json.dumps(payload, ensure_ascii=False)},
            maxlen=cls.EVENT_MAXLEN,
            approximate=True,
        )
        await redis.hset(cls._status_key(session_id), mapping={'last_seq': seq})
        await redis.expire(cls._status_key(session_id), cls.EVENT_TTL_SECONDS)
        return payload

    @classmethod
    async def fetch_since(
        cls, redis: aioredis.Redis, session_id: str, since_seq: int, *, limit: int = G_REPLAY_LIMIT
    ) -> tuple[list[dict[str, Any]], str | None, bool]:
        """回放指定序号之后的事件

        实现要点（历史 bug 修复）：
        * 旧实现用 `XRANGE count=limit` 取**最老的一批**条目再按 seq 过滤，
          当事件总数超过 limit 时，次老的条目既不在回放窗口内、也不会被后续
          XREAD 读到 —— 续传一次就永久丢一大段（实测 8589 条 seq / MAXLEN 5000
          的场景下丢 3000+ 条）。
        * 改为 `XREVRANGE count=limit` 取**最新的一批**再翻正，保证「离当前最近
          的历史」优先可见；调用方据此续读，缺口只会出现在很久以前。
        * 同时返回最后一条已读条目的**真实 entry id**（而非自定义毫秒串），
          调用方用它作为 XREAD 起点，才能精确衔接、不跳不重。

        参数:
            redis (aioredis.Redis): Redis 连接
            session_id (str): 会话标识
            since_seq (int): 起始序号（不含）
            limit (int): 最大条数

        返回:
            (事件列表, 最后一条条目 ID, 是否存在无法补齐的缺口)
        """
        key = cls._event_key(session_id)
        try:
            entries = await redis.xrevrange(key, count=limit)
        except Exception as exc:
            logger.warning(f'[AgentEvent] 事件回放失败：{exc}')
            return [], None, False
        entries = list(reversed(entries))
        events: list[dict[str, Any]] = []
        last_entry_id: str | None = None
        min_seq: int | None = None
        for entry_id, fields in entries:
            try:
                event = json.loads(fields.get('data', '{}'))
            except (json.JSONDecodeError, TypeError):
                continue
            last_entry_id = entry_id
            seq = int(event.get('seq') or 0)
            if min_seq is None:
                min_seq = seq
            if seq > since_seq:
                # 回放帧与实时帧保持同构：参考实现每帧都带 _entry_id（Stream 条目 ID），
                # 前端用它做帧去重与定位，缺这个字段会让同一帧被反复渲染
                event['_entry_id'] = entry_id
                events.append(event)
        # 缺口判定：客户端带着水位重连，但 Stream 里最老的一条已经晚于「水位+1」
        # → 中间那段被 MAXLEN 淘汰了，只能让前端走整段历史重载，不能静默跳号。
        has_gap = bool(since_seq > 0 and min_seq is not None and min_seq > since_seq + 1)
        return events, last_entry_id, has_gap

    @classmethod
    async def _xread(
        cls,
        redis: aioredis.Redis,
        key: str,
        last_id: str,
        *,
        count: int,
        block_ms: int,
    ) -> Any:
        """带超时兜底的阻塞读取

        redis-py 8.x 默认 socket 读超时为 5s，即使 BLOCK 已调小，网络抖动时仍可能触发
        读超时。此处把超时视为「本轮无新事件」返回 None，由调用方按空闲逻辑发送心跳，
        避免整条 SSE 长连接因一次超时被中断、前端随之反复重连。

        参数:
            redis (aioredis.Redis): Redis 连接
            key (str): Stream 键
            last_id (str): 起始条目 ID
            count (int): 单次最大条数
            block_ms (int): 阻塞毫秒数

        返回:
            XREAD 结果；读超时返回 None
        """
        try:
            return await redis.xread({key: last_id}, count=count, block=block_ms)
        except (RedisTimeoutError, asyncio.TimeoutError):
            return None

    @classmethod
    async def stream(
        cls,
        redis: aioredis.Redis,
        session_id: str,
        since_seq: int,
        *,
        block_ms: int = G_XREAD_BLOCK_MS,
        idle_timeout_seconds: int = 600,
    ) -> AsyncGenerator[dict[str, Any], None]:
        """实时订阅会话事件（回放 + 阻塞读取）

        参数:
            redis (aioredis.Redis): Redis 连接
            session_id (str): 会话标识
            since_seq (int): 起始序号
            block_ms (int): XREAD 阻塞毫秒数
            idle_timeout_seconds (int): 空闲超时（超时后结束流）

        返回:
            事件异步生成器，逐个产出事件字典
        """
        key = cls._event_key(session_id)
        last_seq = since_seq
        idle_started = time.time()
        heartbeat_started = time.time()

        events, last_entry_id, has_gap = await cls.fetch_since(redis, session_id, since_seq)
        for event in events:
            last_seq = max(last_seq, int(event.get('seq') or 0))
            yield event
        if has_gap:
            # 缺口显式下发：前端据此改走整段历史重载，而不是把断点续传当成「已经齐了」
            yield {
                'type': 'history_gap',
                'since_seq': since_seq,
                'first_seq': int(events[0].get('seq') or 0) if events else since_seq,
                'action': 'reload_history',
            }
        # 起点必须是「最后一条已回放条目的真实 entry id」。
        # 旧实现用 XREVRANGE(count=1) 取队尾，会把回放窗口与队尾之间的事件永久跳过。
        last_id = last_entry_id or '0-0'

        while True:
            if await cls.is_cancelled(redis, session_id):
                running = await cls.is_running(redis, session_id)
                if not running:
                    break
            streams = await cls._xread(redis, key, last_id, count=100, block_ms=block_ms)
            if not streams:
                if time.time() - idle_started > idle_timeout_seconds and not await cls.is_running(redis, session_id):
                    break
                # 心跳按间隔节流：XREAD 每 block_ms（2s）空转一次，不能每次都发 ping
                if time.time() - heartbeat_started >= G_HEARTBEAT_INTERVAL_SECONDS:
                    heartbeat_started = time.time()
                    yield {'type': 'heartbeat'}
                continue
            idle_started = time.time()
            for _stream_name, items in streams:
                for entry_id, fields in items:
                    last_id = entry_id
                    try:
                        event = json.loads(fields.get('data', '{}'))
                    except (json.JSONDecodeError, TypeError):
                        continue
                    seq = int(event.get('seq') or 0)
                    if seq <= last_seq:
                        continue
                    last_seq = seq
                    # 同回放帧：实时帧也带 _entry_id，保证「刚收到的帧」与「回放帧」结构一致
                    event['_entry_id'] = entry_id
                    yield event
                    if event.get('type') == 'run_end':
                        return

    @classmethod
    async def set_status(
        cls,
        redis: aioredis.Redis,
        session_id: str,
        *,
        status: str,
        engine: str = 'single',
        run_id: str | None = None,
    ) -> None:
        """写入会话运行状态

        参数:
            redis (aioredis.Redis): Redis 连接
            session_id (str): 会话标识
            status (str): 状态
            engine (str): 引擎
            run_id (str | None): 运行标识
        """
        mapping = {'status': status, 'engine': engine, 'session_id': session_id}
        if run_id:
            mapping['run_id'] = run_id
        await redis.hset(cls._status_key(session_id), mapping=mapping)
        await redis.expire(cls._status_key(session_id), cls.EVENT_TTL_SECONDS)

    @classmethod
    async def set_persisted(cls, redis: aioredis.Redis, session_id: str, seq: int) -> None:
        """记录「已落库水位」

        事件流与数据库是两条独立通道：落库（cx_agt_message）与发布（Redis Stream）
        没有共同事务，前端若「整段历史补齐 + 从 0 回放」必然重复渲染。
        因此每落一条消息就把「该消息内容覆盖到的最大 seq」记为 persisted_seq，
        补历史时以此为回放起点，实现不丢不重。

        参数:
            redis (aioredis.Redis): Redis 连接
            session_id (str): 会话标识
            seq (int): 已落库内容覆盖到的最大事件序号
        """
        if seq <= 0:
            return
        try:
            key = cls._status_key(session_id)
            current = int(await redis.hget(key, 'persisted_seq') or 0)
            if seq <= current:
                return
            await redis.hset(key, mapping={'persisted_seq': seq})
            await redis.expire(key, cls.EVENT_TTL_SECONDS)
        except Exception as exc:
            logger.debug(f'[AgentEvent] 记录落库水位失败：{exc}')

    @classmethod
    async def mark_run_start(cls, redis: aioredis.Redis, session_id: str, seq: int) -> None:
        """记录本轮 run_start 的序号

        回放时必须排除 run_start：前端把它当作「本轮起点」清空 Agent 消息映射，
        一旦在 history_patch 之后回放到它，刚由 DB 重建的消息就会被丢弃并重复创建。

        参数:
            redis (aioredis.Redis): Redis 连接
            session_id (str): 会话标识
            seq (int): run_start 的事件序号
        """
        try:
            await redis.hset(cls._status_key(session_id), mapping={'run_start_seq': seq})
        except Exception as exc:
            logger.debug(f'[AgentEvent] 记录 run_start 序号失败：{exc}')

    @classmethod
    async def get_replay_floor(cls, redis: aioredis.Redis, session_id: str) -> int:
        """取回放下限（已落库水位与本轮 run_start 的较大者）

        参数:
            redis (aioredis.Redis): Redis 连接
            session_id (str): 会话标识

        返回:
            回放下限（不含）
        """
        try:
            data = await redis.hmget(cls._status_key(session_id), 'persisted_seq', 'run_start_seq')
        except Exception:
            return 0
        values = [int(item or 0) for item in (data or []) if item is not None]
        return max(values) if values else 0

    @classmethod
    async def get_status(cls, redis: aioredis.Redis, session_id: str) -> dict[str, Any]:
        """读取会话运行状态

        输出字段集与参考实现严格对齐（恒定 6 键、缺省值不留 null）：
        `status` / `engine` / `pending_reply_id` / `pending_tool` / `last_seq` / `persisted_seq`。
        前端按固定键取值，字段「有值才出现」会让等待确认、缺口判定等分支静默失效。

        参数:
            redis (aioredis.Redis): Redis 连接
            session_id (str): 会话标识

        返回:
            状态字典
        """
        data = await redis.hgetall(cls._status_key(session_id)) or {}
        return {
            'status': data.get('status') or 'idle',
            'engine': data.get('engine') or 'single',
            # 人工确认挂起中的回复号 / 待确认工具名：无挂起时给空串而非缺键
            'pending_reply_id': data.get('pending_reply_id') or '',
            'pending_tool': data.get('pending_tool') or '',
            'last_seq': int(data.get('last_seq') or 0),
            # 已落库水位：前端据此判断「内存是否落后于 DB」，落后就走整段历史重载
            'persisted_seq': int(data.get('persisted_seq') or 0),
        }

    @classmethod
    async def publish_status_event(cls, redis: aioredis.Redis, payload: dict[str, Any]) -> None:
        """发布全局状态通道事件

        字段归一化（兼容修复）：前端状态通道读取的是 `status` / `last_run_reason`，
        而运行器历史上报的是 `run_status` / `reason`，字段名不一致会让「会话列表徽标
        与停止按钮复位」静默失效。此处统一补齐两套别名，既有调用方无需改动。

        参数:
            redis (aioredis.Redis): Redis 连接
            payload (dict[str, Any]): 事件载荷
        """
        seq = int(await redis.incr(cls.STATUS_SEQ_KEY))
        event = dict(payload)
        status = event.get('status', event.get('run_status'))
        if status is not None:
            event['status'] = status
            event.setdefault('run_status', status)
        reason = event.get('last_run_reason', event.get('reason'))
        if reason is not None:
            event['last_run_reason'] = reason
            event.setdefault('reason', reason)
        event['type'] = event.get('type') or 'status'
        event['seq'] = seq
        await redis.xadd(
            cls.STATUS_STREAM_KEY,
            {'data': json.dumps(event, ensure_ascii=False)},
            maxlen=2000,
            approximate=True,
        )

    @classmethod
    async def stream_status(
        cls, redis: aioredis.Redis, since_seq: int, *, skip_replay: bool, block_ms: int = G_XREAD_BLOCK_MS
    ) -> AsyncGenerator[dict[str, Any], None]:
        """订阅全局状态通道

        参数:
            redis (aioredis.Redis): Redis 连接
            since_seq (int): 起始序号
            skip_replay (bool): 是否跳过回放
            block_ms (int): 阻塞毫秒数

        返回:
            事件异步生成器，逐个产出事件字典
        """
        last_seq = since_seq
        if not skip_replay:
            try:
                entries = await redis.xrange(cls.STATUS_STREAM_KEY, count=500)
            except Exception:
                entries = []
            for _entry_id, fields in entries:
                try:
                    event = json.loads(fields.get('data', '{}'))
                except (json.JSONDecodeError, TypeError):
                    continue
                if int(event.get('seq') or 0) > last_seq:
                    last_seq = int(event['seq'])
                    yield event

        entries = await redis.xrevrange(cls.STATUS_STREAM_KEY, count=1)
        last_id = entries[0][0] if entries else '$'
        heartbeat_started = time.time()
        while True:
            streams = await cls._xread(redis, cls.STATUS_STREAM_KEY, last_id, count=50, block_ms=block_ms)
            if not streams:
                # 与会话事件流一致：心跳按间隔节流，避免每 2s 一条 ping
                if time.time() - heartbeat_started >= G_HEARTBEAT_INTERVAL_SECONDS:
                    heartbeat_started = time.time()
                    yield {'type': 'heartbeat'}
                continue
            for _stream_name, items in streams:
                for entry_id, fields in items:
                    last_id = entry_id
                    try:
                        event = json.loads(fields.get('data', '{}'))
                    except (json.JSONDecodeError, TypeError):
                        continue
                    yield event

    @classmethod
    async def acquire_task(cls, redis: aioredis.Redis, session_id: str, run_id: str) -> bool:
        """申请会话运行权

        参数:
            redis (aioredis.Redis): Redis 连接
            session_id (str): 会话标识
            run_id (str): 运行标识

        返回:
            是否申请成功
        """
        return bool(await redis.set(cls._task_key(session_id), run_id, nx=True, ex=3600))

    @classmethod
    async def release_task(cls, redis: aioredis.Redis, session_id: str) -> None:
        """释放会话运行权

        参数:
            redis (aioredis.Redis): Redis 连接
            session_id (str): 会话标识
        """
        await redis.delete(cls._task_key(session_id), cls._cancel_key(session_id))

    @classmethod
    async def is_running(cls, redis: aioredis.Redis, session_id: str) -> bool:
        """会话是否有运行中的任务

        参数:
            redis (aioredis.Redis): Redis 连接
            session_id (str): 会话标识

        返回:
            是否运行中
        """
        return bool(await redis.exists(cls._task_key(session_id)))

    @classmethod
    async def request_cancel(cls, redis: aioredis.Redis, session_id: str) -> None:
        """请求取消会话任务

        参数:
            redis (aioredis.Redis): Redis 连接
            session_id (str): 会话标识
        """
        await redis.set(cls._cancel_key(session_id), '1', ex=600)

    @classmethod
    async def is_cancelled(cls, redis: aioredis.Redis, session_id: str) -> bool:
        """是否已请求取消

        参数:
            redis (aioredis.Redis): Redis 连接
            session_id (str): 会话标识

        返回:
            是否已取消
        """
        return bool(await redis.exists(cls._cancel_key(session_id)))

    @classmethod
    async def new_run_id(cls) -> str:
        """生成运行标识

        返回:
            运行标识
        """
        return str(uuid.uuid4())

    @classmethod
    async def sleep(cls, seconds: float) -> None:
        """异步等待（便于运行器内统一引用）

        参数:
            seconds (float): 秒
        """
        await asyncio.sleep(seconds)
