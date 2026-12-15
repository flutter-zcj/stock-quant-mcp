"""数据源与数据库会话。

只负责按 ``DataSource`` 建 SQLAlchemy 异步连接池、开会话，
与 backend / zgis-seed-mcp 同一套连接框架（sqlalchemy[asyncio] + asyncpg）；
具体 SQL 查询在 ``dao/notes_dao.py``。

包含类：
Database:
    数据库连接池与会话工厂。

包含函数:
无

修改记录:
26-12-15    郑朝军          照 zgis-seed-mcp 结构重构
"""


from __future__ import annotations

import ssl
from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager
from typing import Any

from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker, create_async_engine

from business_notes_mcp.config import DataSource


class Database:
    """数据库连接池与会话工厂。"""

    def __init__(self, source: DataSource) -> None:
        self.source = source
        self._engine: AsyncEngine | None = None
        self._session_factory: async_sessionmaker[AsyncSession] | None = None

    def _ensure_engine(self) -> AsyncEngine:
        """惰性创建引擎。

        返回:
            AsyncEngine: 异步引擎。

        异常:
            RuntimeError: 未配置数据源（缺 database）时抛出。
        """
        if self._engine is None:
            if not self.source.database:
                raise RuntimeError('未配置数据源：请设置 DB_SOURCES（格式参考 .env.example）')
            connect_args: dict[str, Any] = {}
            if self.source.is_postgres:
                connect_args['timeout'] = self.source.connect_timeout
                if self.source.ssl:
                    # Supabase 要求 SSL；asyncpg 用 ssl 上下文开启（不校验证书链细节与旧版一致）
                    ctx = ssl.create_default_context()
                    ctx.check_hostname = False
                    ctx.verify_mode = ssl.CERT_NONE
                    connect_args['ssl'] = ctx
                search_path = self.source.effective_search_path
                if search_path:
                    connect_args['server_settings'] = {'search_path': search_path}
            self._engine = create_async_engine(
                self.source.url,
                echo=self.source.echo,
                pool_size=self.source.pool_size,
                max_overflow=self.source.max_overflow,
                pool_recycle=self.source.pool_recycle if self.source.pool_recycle > 0 else -1,
                pool_timeout=self.source.pool_timeout,
                pool_pre_ping=True,
                connect_args=connect_args,
            )
            self._session_factory = async_sessionmaker(bind=self._engine, expire_on_commit=False)
        return self._engine

    @asynccontextmanager
    async def session(self) -> AsyncGenerator[AsyncSession, None]:
        """打开一个会话。

        返回:
            AsyncGenerator[AsyncSession, None]: 异步会话上下文。
        """
        self._ensure_engine()
        assert self._session_factory is not None
        async with self._session_factory() as session:
            yield session

    async def dispose(self) -> None:
        """释放连接池。

        返回:
            None: 无返回值。
        """
        if self._engine is not None:
            await self._engine.dispose()
            self._engine = None
            self._session_factory = None

    @property
    def dialect_name(self) -> str:
        """方言名称。

        返回:
            str: ``mysql`` 或 ``postgresql``。
        """
        return 'postgresql' if self.source.is_postgres else 'mysql'


__all__ = ['Database']
