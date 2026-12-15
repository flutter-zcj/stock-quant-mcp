"""MCP 服务装配。

``build_server()`` 返回可运行的 FastMCP 实例，两种用法：

* 独立进程：``python -m business_notes_mcp --transport http --port 9102``
* 嵌入宿主：``app.mount('/mcp', build_server().http_app(path='/mcp'))``

包含函数:
build_server:    构建 MCP 服务实例（含连接释放）

修改记录:
26-12-15    郑朝军          照 zgis-seed-mcp 结构重构
"""


from __future__ import annotations

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Any

from fastmcp import FastMCP

from business_notes_mcp.config import Settings, load_settings
from business_notes_mcp.dao.notes_dao import NotesDao
from business_notes_mcp.database import Database
from business_notes_mcp.mcp.notes_mcp import register_notes_tools
from business_notes_mcp.service.notes_service import NotesService


logger = logging.getLogger('business_notes_mcp')


def build_server(settings: Settings | None = None,
                 database: Database | None = None) -> FastMCP:
    """构建 MCP 服务实例。

    参数:
        settings (Settings | None): 配置，缺省从环境变量加载。
        database (Database | None): 复用的数据库对象，缺省按配置新建。

    返回:
        FastMCP: 已按业务域注册笔记查询工具（股票 18 / 商业 20）的 MCP 实例。
    """
    cfg = settings or load_settings()
    db = database or Database(cfg.source)
    service = NotesService(NotesDao(db))

    @asynccontextmanager
    async def lifespan(_server: Any) -> AsyncIterator[Any]:
        """服务生命周期：启动就绪日志，退出释放连接。

        参数:
            _server (Any): MCP 服务实例（未使用）。

        返回:
            AsyncIterator[Any]: 异步上下文。
        """
        try:
            logger.info(
                '[启动] MCP 服务已就绪，工具可调用 name=%s version=%s',
                cfg.app.mcp_name,
                cfg.app.version or '-',
            )
            yield
        finally:
            logger.info('[退出] 释放数据库连接')
            await db.dispose()

    mcp = FastMCP(
        # mcp_name 决定客户端侧的工具前缀，改了就断已接入的客户端
        name=cfg.app.mcp_name,
        version=cfg.app.version or None,
        instructions=(
            f'stock-quant {"股票" if cfg.domain == "stock" else "商业"}笔记查询服务'
            f'（只查 {cfg.domain} 库）：关键词搜索、博主观点对比与时间线、标签、'
            '主题趋势，以及本域的通用只读定位与查询。'
            '查任意表前先用 list_tables / describe_table 定位。'
        ),
        lifespan=lifespan,
    )
    register_notes_tools(mcp, service)
    return mcp


__all__ = ['build_server']
