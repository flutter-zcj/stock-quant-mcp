"""笔记 MCP 工具（16 个）。

工具名、参数与重构前完全一致，仅内部改为走 ``NotesService`` → ``NotesDao``
（SQLAlchemy 异步）。校验类错误转成 ``{"error": ...}`` 返回，与重构前一致。

包含函数:
register_notes_tools:    注册全部 16 个笔记查询工具

修改记录:
26-12-15    郑朝军          照 zgis-seed-mcp 分层重构
"""


from __future__ import annotations

from collections.abc import Awaitable
from typing import Any

from fastmcp import FastMCP

from stock_quant_mcp.service.notes_service import NotesService, ServiceException


async def _guard(coro: Awaitable[Any], as_list: bool) -> Any:
    """把业务校验异常转成 error 返回，其余异常照常抛出。

    参数:
        coro (Awaitable): service 方法协程。
        as_list (bool): 工具返回列表时 error 也包成单元素列表。

    返回:
        Any: service 结果，或 {"error": ...} / [{"error": ...}]。
    """
    try:
        return await coro
    except ServiceException as exc:
        error = {'error': str(exc)}
        return [error] if as_list else error


def register_notes_tools(mcp: FastMCP, service: NotesService) -> None:
    """注册全部笔记查询工具。

    参数:
        mcp (FastMCP): FastMCP 实例。
        service (NotesService): 笔记业务服务。

    返回:
        None: 无返回值。
    """

    @mcp.tool()
    async def search_stock_notes(keyword: str, limit: int = 10,
                                 blogger: str = '') -> list[dict]:
        """按关键词搜索股票笔记（stock.notes，3578 条），返回标题、博主、分类和核心观点摘要。blogger 可选，填博主名如「野人」「启航」只搜该博主。"""
        return await _guard(service.search_stock_notes(keyword, limit, blogger), True)

    @mcp.tool()
    async def search_business_notes(keyword: str, limit: int = 10,
                                    blogger: str = '') -> list[dict]:
        """按关键词搜索商业笔记（business.notes，4890 条），返回标题、博主、分类和核心观点摘要。blogger 可选，填博主名只搜该博主。"""
        return await _guard(service.search_business_notes(keyword, limit, blogger), True)

    @mcp.tool()
    async def get_note(schema: str, note_id: int) -> dict:
        """按 id 取一条笔记全文。schema 只能是 stock 或 business。"""
        return await _guard(service.get_note(schema, note_id), False)

    @mcp.tool()
    async def list_bloggers(schema: str = 'stock') -> list[dict]:
        """列出博主及其笔记数。schema 只能是 stock 或 business。"""
        return await _guard(service.list_bloggers(schema), True)

    @mcp.tool()
    async def db_stats() -> dict:
        """返回 stock / business / zgis 三个模式的表和行数概览。"""
        return await _guard(service.db_stats(), False)

    @mcp.tool()
    async def list_tables() -> dict:
        """先定位：列出 stock/business/zgis 三个模式下所有表及行数。查数据前先用它确认查哪张表。"""
        return await _guard(service.list_tables(), False)

    @mcp.tool()
    async def describe_table(schema: str, table: str) -> dict:
        """看某张表的字段名和类型。schema 只能是 stock/business/zgis。"""
        return await _guard(service.describe_table(schema, table), False)

    @mcp.tool()
    async def query_table(schema: str, table: str, keyword: str = '', column: str = '',
                          limit: int = 20) -> list[dict]:
        """只读查任意一张表。keyword 在文本字段里模糊匹配；column 指定只匹配该字段（先用 describe_table 看字段）。长文本截断到 500 字，api_key 等敏感字段打码。"""
        return await _guard(service.query_table(schema, table, keyword, column, limit), True)

    @mcp.tool()
    async def compare_bloggers(keyword: str, schema: str = 'stock',
                               per_blogger: int = 3) -> dict:
        """博主观点对比：同一关键词，分别取每个博主最新几条相关笔记的核心观点，用于对比不同博主怎么说。schema 只能是 stock 或 business。"""
        return await _guard(service.compare_bloggers(keyword, schema, per_blogger), False)

    @mcp.tool()
    async def tag_hot(schema: str = 'stock', limit: int = 30) -> list[dict]:
        """标签热度：按出现次数排最热门的标签，看笔记都在聊什么主题。schema 只能是 stock 或 business。"""
        return await _guard(service.tag_hot(schema, limit), True)

    @mcp.tool()
    async def search_by_tag(tag: str, schema: str = 'stock', limit: int = 10) -> list[dict]:
        """按标签找笔记：先用 tag_hot 看有哪些标签，再用它取该标签下的笔记。"""
        return await _guard(service.search_by_tag(tag, schema, limit), True)

    @mcp.tool()
    async def search_qa(keyword: str, limit: int = 10) -> list[dict]:
        """搜商业问答（business.qa，3217 条）：参哥等人答过的真实问题，返回问题、核心观点和行动建议。"""
        return await _guard(service.search_qa(keyword, limit), True)

    @mcp.tool()
    async def search_cases(keyword: str, limit: int = 10) -> list[dict]:
        """搜商业案例（business.cases，617 条）：按人物或关键词找案例。"""
        return await _guard(service.search_cases(keyword, limit), True)

    @mcp.tool()
    async def search_playbooks(keyword: str, limit: int = 10) -> list[dict]:
        """搜变现方法库（business.playbooks，304 条）：返回方法名、核心观点、步骤和变现方式。"""
        return await _guard(service.search_playbooks(keyword, limit), True)

    @mcp.tool()
    async def blogger_profile(blogger: str) -> dict:
        """博主画像：在股票和商业两个库里查该博主的风格、风险偏好/主要话题和笔记数。"""
        return await _guard(service.blogger_profile(blogger), False)

    @mcp.tool()
    async def recent_notes(schema: str = 'stock', days: int = 30,
                           limit: int = 20) -> list[dict]:
        """最新笔记：取最近 N 天发布的笔记，看博主最近在聊什么。schema 只能是 stock 或 business。"""
        return await _guard(service.recent_notes(schema, days, limit), True)


__all__ = ['register_notes_tools']
