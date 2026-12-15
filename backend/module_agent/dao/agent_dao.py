"""智能体数据访问层。

封装模型/角色/MCP/知识库配置表、会话与消息表、运行实例表的增删改查，
会话相关查询一律按 ``session_id`` 限定范围。

包含类:
AgentConfigDao:                智能体配置类数据访问层（模型/角色/MCP/知识库）
    list_rows:                 按主键升序获取配置列表
    get_by_key:                按键取单条配置
    get_by_id:                 按主键取单条配置
    save:                      新增或按主键更新配置
    remove_by_id:              按主键删除配置
    remove_by_key:             按键删除配置
AgentSessionDao:               智能体会话与消息数据访问层
    get_session:               取会话记录
    create_session:            新建会话记录
    list_sessions:             分页获取会话列表
    touch_session:             更新会话摘要信息
    remove_session:            删除会话及其消息
    next_msg_index:            获取下一个消息序号
    add_message:               追加一条会话消息
    update_message_content:    更新指定消息的正文（用于同一轮思考内容合并到首条思考消息）
    fetch_history:             获取会话历史消息（按序号倒序取一页后升序返回）
    fetch_since_msg_idx:       取指定水位之后的消息（事件流历史补齐）
AgentRunDao:                   运行实例数据访问层
    create_run:                创建运行实例
    finish_run:                结束运行实例
    latest_run:                取会话最近一次运行实例

修改记录:
26-12-08    郑朝军          按编码规范整理注释与格式
"""


import json
from datetime import datetime
from typing import Any

from sqlalchemy import delete, func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from module_agent.entity.do.agent_do import (
    CxAgtKb,
    CxAgtMcpserver,
    CxAgtMessage,
    CxAgtModel,
    CxAgtRole,
    CxAgtRun,
    CxAgtSession,
)


class AgentConfigDao:
    '''智能体配置类数据访问层（模型/角色/MCP/知识库）'''

    @classmethod
    async def list_rows(cls, db: AsyncSession, entity: type) -> list[Any]:
        """按主键升序获取配置列表

        参数:
            db (AsyncSession): orm对象
            entity (type): 实体类

        返回:
            实体列表
        """
        return list((await db.execute(select(entity).order_by(entity.id.asc()))).scalars().all())

    @classmethod
    async def get_by_key(cls, db: AsyncSession, entity: type, column: str, value: str) -> Any | None:
        """按键取单条配置

        参数:
            db (AsyncSession): orm对象
            entity (type): 实体类
            column (str): 键字段名
            value (str): 键值

        返回:
            实体或None
        """
        stmt = select(entity).where(getattr(entity, column) == value)
        return (await db.execute(stmt)).scalars().first()

    @classmethod
    async def get_by_id(cls, db: AsyncSession, entity: type, value: Any) -> Any | None:
        """按主键取单条配置

        参数:
            db (AsyncSession): orm对象
            entity (type): 实体类
            value (Any): 主键值

        返回:
            实体或None
        """
        return (await db.execute(select(entity).where(entity.id == value))).scalars().first()

    @classmethod
    async def save(cls, db: AsyncSession, entity: type, payload: dict[str, Any]) -> Any:
        """新增或按主键更新配置

        参数:
            db (AsyncSession): orm对象
            entity (type): 实体类
            payload (dict[str, Any]): 配置数据

        返回:
            保存后的实体
        """
        data = dict(payload)
        key_value = data.pop('id', None)
        existing = await cls.get_by_id(db, entity, key_value) if key_value not in (None, '') else None
        if existing is None:
            instance = entity(**{name: value for name, value in data.items() if hasattr(entity, name)})
            db.add(instance)
            await db.commit()
            await db.refresh(instance)
            return instance
        for name, value in data.items():
            if hasattr(entity, name):
                setattr(existing, name, value)
        await db.commit()
        await db.refresh(existing)
        return existing

    @classmethod
    async def remove_by_id(cls, db: AsyncSession, entity: type, value: Any) -> int:
        """按主键删除配置

        参数:
            db (AsyncSession): orm对象
            entity (type): 实体类
            value (Any): 主键值

        返回:
            删除行数
        """
        result = await db.execute(delete(entity).where(entity.id == value))
        await db.commit()
        return result.rowcount or 0

    @classmethod
    async def remove_by_key(cls, db: AsyncSession, entity: type, column: str, value: str) -> int:
        """按键删除配置

        参数:
            db (AsyncSession): orm对象
            entity (type): 实体类
            column (str): 键字段名
            value (str): 键值

        返回:
            删除行数
        """
        result = await db.execute(delete(entity).where(getattr(entity, column) == value))
        await db.commit()
        return result.rowcount or 0


class AgentSessionDao:
    '''智能体会话与消息数据访问层'''

    @classmethod
    async def get_session(cls, db: AsyncSession, session_id: str) -> CxAgtSession | None:
        """取会话记录

        参数:
            db (AsyncSession): orm对象
            session_id (str): 会话标识

        返回:
            会话或None
        """
        return (
            (await db.execute(select(CxAgtSession).where(CxAgtSession.session_id == session_id))).scalars().first()
        )

    @classmethod
    async def create_session(cls, db: AsyncSession, session_id: str, user_id: int) -> CxAgtSession:
        """新建会话记录

        参数:
            db (AsyncSession): orm对象
            session_id (str): 会话标识
            user_id (int): 用户标识

        返回:
            会话记录
        """
        now = datetime.now()
        session = CxAgtSession(
            session_id=session_id,
            user_id=user_id,
            title=None,
            total_messages=0,
            token_count=0,
            created_at=now,
            updated_at=now,
            last_message_at=now,
        )
        db.add(session)
        await db.commit()
        await db.refresh(session)
        return session

    @classmethod
    async def list_sessions(
        cls, db: AsyncSession, user_id: int, page: int, page_size: int
    ) -> tuple[int, list[CxAgtSession]]:
        """分页获取会话列表

        参数:
            db (AsyncSession): orm对象
            user_id (int): 用户标识
            page (int): 页码
            page_size (int): 每页条数

        返回:
            总数与会话列表
        """
        conditions = [CxAgtSession.user_id == user_id]
        total = (await db.execute(select(func.count()).select_from(CxAgtSession).where(*conditions))).scalar() or 0
        stmt = (
            select(CxAgtSession)
            .where(*conditions)
            .order_by(CxAgtSession.last_message_at.desc(), CxAgtSession.id.desc())
            .offset(max(page - 1, 0) * page_size)
            .limit(page_size)
        )
        rows = list((await db.execute(stmt)).scalars().all())
        return total, rows

    @classmethod
    async def touch_session(
        cls,
        db: AsyncSession,
        session_id: str,
        *,
        title: str | None = None,
        model_name: str | None = None,
        rols: str | None = None,
        total_messages: int | None = None,
        token_count: int | None = None,
    ) -> None:
        """更新会话摘要信息

        参数:
            db (AsyncSession): orm对象
            session_id (str): 会话标识
            title (str | None): 标题
            model_name (str | None): 模型名
            rols (str | None): 角色标识
            total_messages (int | None): 消息总数
            token_count (int | None): Token 总数
        """
        values: dict[str, Any] = {'updated_at': datetime.now(), 'last_message_at': datetime.now()}
        if title:
            values['title'] = title[:500]
        if model_name:
            values['model_name'] = model_name[:64]
        if rols is not None:
            values['rols'] = rols[:256] or None
        if total_messages is not None:
            values['total_messages'] = total_messages
        if token_count is not None:
            values['token_count'] = token_count
        await db.execute(update(CxAgtSession).where(CxAgtSession.session_id == session_id).values(**values))
        await db.commit()

    @classmethod
    async def remove_session(cls, db: AsyncSession, session_id: str) -> None:
        """删除会话及其消息

        参数:
            db (AsyncSession): orm对象
            session_id (str): 会话标识
        """
        await db.execute(delete(CxAgtMessage).where(CxAgtMessage.session_id == session_id))
        await db.execute(delete(CxAgtSession).where(CxAgtSession.session_id == session_id))
        await db.execute(delete(CxAgtRun).where(CxAgtRun.session_id == session_id))
        await db.commit()

    @classmethod
    async def next_msg_index(cls, db: AsyncSession, session_id: str) -> int:
        """获取下一个消息序号

        参数:
            db (AsyncSession): orm对象
            session_id (str): 会话标识

        返回:
            下一个序号
        """
        current = (
            await db.execute(
                select(func.max(CxAgtMessage.msg_index)).where(CxAgtMessage.session_id == session_id)
            )
        ).scalar()
        return int(current or 0) + 1

    @classmethod
    async def add_message(
        cls,
        db: AsyncSession,
        *,
        session_id: str,
        role: str,
        content: str,
        msg_type: str = 'text',
        metadata: dict[str, Any] | None = None,
        token_count: int = 0,
        msg_index: int | None = None,
    ) -> CxAgtMessage:
        """追加一条会话消息

        参数:
            db (AsyncSession): orm对象
            session_id (str): 会话标识
            role (str): 消息角色
            content (str): 消息内容
            msg_type (str): 消息类型
            metadata (dict[str, Any] | None): 元数据
            token_count (int): Token数
            msg_index (int | None): 消息序号，空则自增

        返回:
            消息记录
        """
        index = msg_index if msg_index is not None else await cls.next_msg_index(db, session_id)
        message = CxAgtMessage(
            session_id=session_id,
            rol=role,
            content=content,
            msg_type=msg_type,
            metadata_=json.dumps(metadata, ensure_ascii=False) if metadata else None,
            token_count=token_count,
            msg_index=index,
            created_at=datetime.now(),
        )
        db.add(message)
        await db.commit()
        await db.refresh(message)
        return message

    @classmethod
    async def update_message_content(cls, db: AsyncSession, message_id: int, content: str) -> None:
        """更新指定消息的正文（用于同一轮思考内容合并到首条思考消息）

        参数:
            db (AsyncSession): orm对象
            message_id (int): 消息ID
            content (str): 合并后的完整正文
        """
        await db.execute(update(CxAgtMessage).where(CxAgtMessage.id == message_id).values(content=content))
        await db.commit()

    @classmethod
    async def fetch_history(
        cls, db: AsyncSession, session_id: str, page_size: int, before_msg_idx: int | None
    ) -> tuple[list[CxAgtMessage], bool]:
        """获取会话历史消息（按序号倒序取一页后升序返回）

        参数:
            db (AsyncSession): orm对象
            session_id (str): 会话标识
            page_size (int): 每页条数
            before_msg_idx (int | None): 向上加载游标

        返回:
            消息列表与是否还有更早消息
        """
        conditions = [CxAgtMessage.session_id == session_id]
        if before_msg_idx:
            conditions.append(CxAgtMessage.msg_index < before_msg_idx)
        stmt = (
            select(CxAgtMessage)
            .where(*conditions)
            .order_by(CxAgtMessage.msg_index.desc(), CxAgtMessage.id.desc())
            .limit(page_size + 1)
        )
        rows = list((await db.execute(stmt)).scalars().all())
        has_more = len(rows) > page_size
        rows = rows[:page_size]
        rows.reverse()
        return rows, has_more

    @classmethod
    async def fetch_since_msg_idx(cls, db: AsyncSession, session_id: str, since_msg_idx: int) -> list[CxAgtMessage]:
        """取指定水位之后的消息（事件流历史补齐）

        参数:
            db (AsyncSession): orm对象
            session_id (str): 会话标识
            since_msg_idx (int): 水位

        返回:
            消息列表
        """
        stmt = (
            select(CxAgtMessage)
            .where(CxAgtMessage.session_id == session_id, CxAgtMessage.msg_index > since_msg_idx)
            .order_by(CxAgtMessage.msg_index.asc(), CxAgtMessage.id.asc())
        )
        return list((await db.execute(stmt)).scalars().all())


class AgentRunDao:
    '''运行实例数据访问层'''

    @classmethod
    async def create_run(cls, db: AsyncSession, session_id: str, run_id: str, engine: str) -> CxAgtRun:
        """创建运行实例

        参数:
            db (AsyncSession): orm对象
            session_id (str): 会话标识
            run_id (str): 运行标识
            engine (str): 执行引擎

        返回:
            运行实例
        """
        run = CxAgtRun(
            session_id=session_id,
            run_id=run_id,
            engine=engine,
            status='running',
            last_seq=0,
            started_at=datetime.now(),
        )
        db.add(run)
        await db.commit()
        await db.refresh(run)
        return run

    @classmethod
    async def finish_run(
        cls,
        db: AsyncSession,
        run_id: str,
        *,
        status: str,
        reason: str | None = None,
        error: str | None = None,
        last_seq: int = 0,
    ) -> None:
        """结束运行实例

        参数:
            db (AsyncSession): orm对象
            run_id (str): 运行标识
            status (str): 状态
            reason (str | None): 结束原因
            error (str | None): 错误信息
            last_seq (int): 最后事件序号
        """
        await db.execute(
            update(CxAgtRun)
            .where(CxAgtRun.run_id == run_id)
            .values(
                status=status,
                reason=reason,
                error=(error or '')[:1000] or None,
                last_seq=last_seq,
                finished_at=datetime.now(),
            )
        )
        await db.commit()

    @classmethod
    async def latest_run(cls, db: AsyncSession, session_id: str) -> CxAgtRun | None:
        """取会话最近一次运行实例

        参数:
            db (AsyncSession): orm对象
            session_id (str): 会话标识

        返回:
            运行实例或None
        """
        stmt = select(CxAgtRun).where(CxAgtRun.session_id == session_id).order_by(CxAgtRun.id.desc()).limit(1)
        return (await db.execute(stmt)).scalars().first()


__all__ = ['AgentConfigDao', 'AgentSessionDao', 'AgentRunDao', 'CxAgtKb', 'CxAgtMcpserver', 'CxAgtModel', 'CxAgtRole']
