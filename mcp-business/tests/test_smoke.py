"""商业 MCP 冒烟测试：服务能装配、20 个工具全部注册。

修改记录:
26-12-15    郑朝军          从 stock-quant-mcp 拆分独立商业工程时新增
"""


import asyncio

from fastmcp import Client

from business_notes_mcp.config import load_settings
from business_notes_mcp.server import build_server


EXPECTED_TOOLS = {
    'search_business_notes',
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
    'search_qa',
    'search_cases',
    'search_playbooks',
    'search_action_advice',
}


def test_build_server_registers_20_tools(monkeypatch) -> None:
    """build_server 注册的工具正好是预期的 20 个。"""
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
    assert len(names) == 20
    assert names == EXPECTED_TOOLS
