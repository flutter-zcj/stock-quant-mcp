"""智能体会话服务。

提供会话列表、历史消息、会话删除与运行状态查询，消息实体统一转换为接口输出结构。

包含类:
AgentSessionService:    智能体会话服务
    message_to_dict:    消息实体转接口输出结构
    session_list:       分页获取会话列表
    query_history:      获取会话历史消息
    delete_session:     删除会话
    get_status:         查询会话运行状态

修改记录:
26-12-08    郑朝军          按编码规范整理注释与格式
"""


import json
from typing import Any

from redis import asyncio as aioredis
from sqlalchemy.ext.asyncio import AsyncSession

from module_agent.dao.agent_dao import AgentRunDao, AgentSessionDao
from module_agent.entity.do.agent_do import CxAgtMessage
from module_agent.service.agent_event_bus import AgentEventBus


class AgentSessionService:
    '''智能体会话服务'''

    @classmethod
    def message_to_dict(cls, row: CxAgtMessage) -> dict[str, Any]:
        """消息实体转接口输出结构

        参数:
            row (CxAgtMessage): 消息实体

        返回:
            输出字典
        """
        metadata: Any = {}
        if row.metadata_:
            try:
                metadata = json.loads(row.metadata_)
            except (json.JSONDecodeError, TypeError):
                metadata = {}
        # 附件单独提一层：前端刷新/换端后要还原用户当时发的图片与文件，
        # 直接读 attachments 比层层剥 metadata 更直观（前端可自行回退读 metadata）
        attachments: list[Any] = []
        if isinstance(metadata, dict):
            raw_attachments = metadata.get('attachments')
            if isinstance(raw_attachments, list):
                attachments = raw_attachments
        return {
            'id': row.id,
            'content': row.content,
            'msg_type': row.msg_type,
            'metadata': metadata,
            'attachments': attachments,
            'token_count': row.token_count,
            'msg_index': row.msg_index,
            'role': row.rol,
            'created_at': row.created_at,
        }

    @classmethod
    async def session_list(
        cls, db: AsyncSession, redis: aioredis.Redis, user_id: int, page: int, page_size: int
    ) -> dict[str, Any]:
        """分页获取会话列表

        参数:
            db (AsyncSession): orm对象
            redis (aioredis.Redis): Redis 连接
            user_id (int): 用户标识
            page (int): 页码
            page_size (int): 每页条数

        返回:
            会话列表数据
        """
        total, rows = await AgentSessionDao.list_sessions(db, user_id, page, page_size)
        items: list[dict[str, Any]] = []
        for row in rows:
            status = await AgentEventBus.get_status(redis, row.session_id)
            latest_run = await AgentRunDao.latest_run(db, row.session_id)
            items.append(
                {
                    'id': row.id,
                    'session_id': row.session_id,
                    'user_id': row.user_id,
                    'title': row.title,
                    'model_name': row.model_name,
                    'rols': row.rols,
                    'prompt_template': row.prompt_template,
                    'summary': row.summary,
                    'summary_msg_idx': row.summary_msg_idx,
                    'total_messages': row.total_messages,
                    'token_count': row.token_count,
                    'created_at': row.created_at,
                    'updated_at': row.updated_at,
                    'last_message_at': row.last_message_at,
                    'run_status': status.get('status', 'idle'),
                    'last_run_reason': (latest_run.reason if latest_run is not None else None),
                }
            )
        return {'total': total, 'items': items}

    @classmethod
    async def query_history(
        cls, db: AsyncSession, session_id: str, page_size: int, before_msg_idx: int | None
    ) -> dict[str, Any]:
        """获取会话历史消息

        参数:
            db (AsyncSession): orm对象
            session_id (str): 会话标识
            page_size (int): 每页条数
            before_msg_idx (int | None): 向上加载游标

        返回:
            历史消息数据
        """
        rows, has_more = await AgentSessionDao.fetch_history(db, session_id, page_size, before_msg_idx)
        return {'items': [cls.message_to_dict(row) for row in rows], 'has_more': has_more}

    @classmethod
    async def delete_session(cls, db: AsyncSession, redis: aioredis.Redis, session_id: str) -> dict[str, Any]:
        """删除会话

        参数:
            db (AsyncSession): orm对象
            redis (aioredis.Redis): Redis 连接
            session_id (str): 会话标识

        返回:
            删除结果
        """
        await AgentSessionDao.remove_session(db, session_id)
        try:
            await AgentEventBus.release_task(redis, session_id)
            await redis.delete(AgentEventBus._event_key(session_id))
            await redis.delete(AgentEventBus._seq_key(session_id))
            await redis.delete(AgentEventBus._status_key(session_id))
        except Exception:
            pass
        return {}

    @classmethod
    async def get_status(cls, db: AsyncSession, redis: aioredis.Redis, session_id: str) -> dict[str, Any]:
        """查询会话运行状态

        与参考实现一致：会话不存在时返回 ``{'error': 'Session not found'}``，
        由接口层转成 ``{"ret":1,"msg":"Session not found"}``；不返回「空闲」假状态，
        否则前端会把一个从未创建的会话当成可续传会话去订阅事件流。

        参数:
            db (AsyncSession): orm对象
            redis (aioredis.Redis): Redis 连接
            session_id (str): 会话标识

        返回:
            状态数据；会话不存在时返回带 error 的字典
        """
        if await AgentSessionDao.get_session(db, session_id) is None:
            return {'error': 'Session not found'}

        status = await AgentEventBus.get_status(redis, session_id)
        latest_run = await AgentRunDao.latest_run(db, session_id)
        if latest_run is not None:
            # 引擎标识：运行中一律以总线为准；空闲时用最近一次运行兜底，
            # 使多 Agent 会话在状态哈希过期后仍能显示 multi
            if status.get('status') in ('idle', 'done') and latest_run.engine:
                status['engine'] = latest_run.engine
            if not status.get('last_seq'):
                status['last_seq'] = latest_run.last_seq
            # persisted_seq 以总线记录为准（逐条落库实时推进）；
            # 这里的 run.last_seq 是「整轮结束时的序号」，只在总线缺失时兜底，
            # 否则会把运行中的落库水位抬到末尾，前端据此判缺口必然误判
            if not status.get('persisted_seq'):
                status['persisted_seq'] = latest_run.last_seq
        return status
