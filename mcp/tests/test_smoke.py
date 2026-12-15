"""冒烟测试：服务能装配、16 个工具全部注册。

修改记录:
26-12-15    郑朝军          照 zgis-seed-mcp 结构重构时新增
"""


import asyncio

from fastmcp import Client

from stock_quant_mcp.config import load_settings
from stock_quant_mcp.server import build_server


EXPECTED_TOOLS = {
    'search_stock_notes', 'search_business_notes', 'get_note', 'list_bloggers',
    'db_stats', 'list_tables', 'describe_table', 'query_table',
    'compare_bloggers', 'tag_hot', 'search_by_tag', 'search_qa',
    'search_cases', 'search_playbooks', 'blogger_profile', 'recent_notes',
}


def test_build_server_registers_16_tools(monkeypatch) -> None:
    """build_server 注册的工具正好是预期的 16 个。"""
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
    assert len(names) == 16
    assert names == EXPECTED_TOOLS
