"""股票 MCP 冒烟测试：服务能装配、19 个工具全部注册。

修改记录:
26-12-15    郑朝军          从 stock-quant-mcp 拆分独立股票工程时新增
"""


import asyncio

from fastmcp import Client

from stock_notes_mcp.config import load_settings
from stock_notes_mcp.server import build_server


EXPECTED_TOOLS = {
    'search_stock_notes',
    'blogger_latest_view',
    'get_note',
    'list_bloggers',
    'db_stats',
    'list_tables',
    'describe_table',
    'query_table',
    'compare_bloggers',
    'tag_hot',
    'search_by_tag',
    'recent_notes',
    'blogger_timeline',
    'topic_trend',
    'random_note',
    'blogger_activity',
    'keyword_stats',
    'list_speakers',
    'search_by_speaker',
}


def test_build_server_registers_19_tools(monkeypatch) -> None:
    """build_server 注册的工具正好是预期的 19 个。"""
    monkeypatch.setenv(
        'DB_SOURCES',
        '{"primary":{"db_type":"postgresql","db_host":"127.0.0.1","db_port":5432,'
        '"db_username":"postgres","db_password":"x","db_database":"postgres"}}',
    )
    server = build_server(load_settings())

    async def _list() -> list:
        async with Client(server) as client:
            return await client.list_tools()

    tools = asyncio.run(_list())
    names = {tool.name for tool in tools}
    assert len(names) == 19
    assert names == EXPECTED_TOOLS
