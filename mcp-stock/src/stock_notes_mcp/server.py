"""MCP 服务装配。

``build_server()`` 返回可运行的 FastMCP 实例，两种用法：

* 独立进程：``python -m stock_notes_mcp --transport http --port 9101``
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

from stock_notes_mcp.config import Settings, load_settings
from stock_notes_mcp.dao.notes_dao import NotesDao
from stock_notes_mcp.database import Database
from stock_notes_mcp.mcp.notes_mcp import register_notes_tools
from stock_notes_mcp.service.notes_service import NotesService


logger = logging.getLogger('stock_notes_mcp')


def build_server(settings: Settings | None = None,
                 database: Database | None = None) -> FastMCP:
    """构建 MCP 服务实例。

    参数:
        settings (Settings | None): 配置，缺省从环境变量加载。
        database (Database | None): 复用的数据库对象，缺省按配置新建。

    返回:
        FastMCP: 已按业务域注册笔记查询工具（股票 19）的 MCP 实例。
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
            'stock-quant 股票笔记查询服务（只查 stock 库）。'
            '推荐调用顺序：1) 问某博主当前观点/今天能不能买，先用 '
            'blogger_latest_view 看最新观点和距今天数，判断新鲜度；'
            '2) 需要依据时用 search_stock_notes 按主题深挖（同义词自动扩展，'
            '相关度排序，offset 翻页）；3) 不确定命中范围先用 keyword_stats；'
            '4) 多博主对比用 compare_bloggers，观点演变用 blogger_timeline，'
            '主题热度用 topic_trend。'
            '注意：笔记数据可能滞后数日，回答时注明最新笔记日期，不要把旧观点说成今天的判断。'
            '查任意表前先用 list_tables / describe_table 定位。'
        ),
        lifespan=lifespan,
    )
    register_notes_tools(mcp, service)
    return mcp


__all__ = ['build_server']
