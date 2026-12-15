"""股票笔记 MCP 工具（18 个，只查 stock 库）。

独立工程，只连 Supabase stock-quant 的 stock schema。
校验类错误转成 ``{"error": ...}`` 返回。
搜索类工具通用规则：keyword 空格分隔多词 = AND（每个词都要命中）；
同义词自动 OR 扩展（如打板↔涨停板/涨停、仓位↔仓位管理、龙头↔龙头股、
情绪周期↔情绪、竞价↔集合竞价、承接↔承接力、题材↔热点、指数↔大盘）；
结果按相关度排序（标题命中权重最高、摘要次之、正文再次，同分按时间倒序）；
返回 {total, items}，total 是总命中数，items 是本页结果，offset 翻页。

包含函数:
register_notes_tools:    注册全部 18 个股票笔记查询工具

修改记录:
26-12-15    郑朝军          从 stock-quant-mcp 拆分独立股票工程
"""


from __future__ import annotations

from collections.abc import Awaitable
from typing import Any

from fastmcp import FastMCP

from stock_notes_mcp.service.notes_service import NotesService, ServiceException


async def _guard(coro: Awaitable[Any], as_list: bool) -> Any:
    """把业务校验异常转成 error 返回，其余异常照常抛出。"""
    try:
        return await coro
    except ServiceException as exc:
        error = {'error': str(exc)}
        return [error] if as_list else error


def register_notes_tools(mcp: FastMCP, service: NotesService) -> None:
    """注册全部股票笔记查询工具。"""

    @mcp.tool()
    async def search_stock_notes(keyword: str, limit: int = 10, blogger: str = '',
                                 deep: bool = False, date_from: str | None = None,
                                 date_to: str | None = None, knowledge_base: str = '',
                                 speaker: str = '', content_format: str = '',
                                 offset: int = 0) -> dict:
        """按关键词搜索股票笔记（stock.notes），返回 {total, items}。匹配标题/内容/核心观点/得到大脑整理/行动建议/说话人；deep=true 时连全文转写一起搜（更全但慢）。keyword 空格分隔多词=AND，同义词自动扩展（打板↔涨停板、仓位↔仓位管理、龙头↔龙头股等）。按相关度排序（标题>摘要>正文），offset 翻页。blogger 填博主名过滤；date_from/date_to 为 YYYY-MM-DD 日期范围；knowledge_base/speaker/content_format 可选过滤。"""
        return await _guard(service.search_stock_notes(
            keyword, limit, blogger, deep, date_from, date_to,
            knowledge_base, speaker, content_format, offset), False)

    @mcp.tool()
    async def get_note(note_id: str, max_chars: int = 4000) -> dict:
        """按 id（UUID）取一条股票笔记全文。transcript 默认截断到 max_chars=4000 字（截断时带 transcript_truncated 和总字数），传 max_chars=0 不截断。"""
        return await _guard(service.get_note(note_id, max_chars), False)

    @mcp.tool()
    async def list_bloggers() -> list[dict]:
        """列出股票博主及其笔记数。"""
        return await _guard(service.list_bloggers(), True)

    @mcp.tool()
    async def db_stats() -> dict:
        """返回 stock 库的表和行数概览。"""
        return await _guard(service.db_stats(), False)

    @mcp.tool()
    async def list_tables() -> dict:
        """先定位：列出 stock 库所有表及行数。查数据前先用它确认查哪张表。"""
        return await _guard(service.list_tables(), False)

    @mcp.tool()
    async def describe_table(table: str) -> dict:
        """看 stock 库某张表的字段名和类型。"""
        return await _guard(service.describe_table(table), False)

    @mcp.tool()
    async def query_table(table: str, keyword: str = '', column: str = '',
                          limit: int = 20) -> list[dict]:
        """只读查 stock 库任意一张表。keyword 在文本字段里模糊匹配；column 指定只匹配该字段（先用 describe_table 看字段）。长文本截断到 500 字，api_key 等敏感字段打码。"""
        return await _guard(service.query_table(table, keyword, column, limit), True)

    @mcp.tool()
    async def compare_bloggers(keyword: str, per_blogger: int = 3) -> dict:
        """博主观点对比：同一关键词，分别取每个股票博主最新几条相关笔记的核心观点，用于对比不同博主怎么说。"""
        return await _guard(service.compare_bloggers(keyword, per_blogger), False)

    @mcp.tool()
    async def tag_hot(limit: int = 30) -> list[dict]:
        """标签热度：按出现次数排最热门的标签（已过滤核心观点/投资建议等泛词和噪声标签），看股票笔记都在聊什么主题。"""
        return await _guard(service.tag_hot(limit), True)

    @mcp.tool()
    async def search_by_tag(tag: str, limit: int = 10,
                            offset: int = 0) -> dict:
        """按标签找股票笔记（标签名模糊包含匹配，如 tag=打板 能匹配含打板的标签），返回 {total, items}，offset 翻页。先用 tag_hot 看有哪些标签。"""
        return await _guard(service.search_by_tag(tag, limit, offset), False)

    @mcp.tool()
    async def recent_notes(days: int = 30, limit: int = 20) -> list[dict]:
        """最新股票笔记：取最近 N 天发布的笔记，看博主最近在聊什么。"""
        return await _guard(service.recent_notes(days, limit), True)

    @mcp.tool()
    async def blogger_timeline(blogger: str, keyword: str) -> dict:
        """博主观点时间线：某股票博主对某主题逐月的命中数和每月 1-2 条代表作，看他的说法随时间有没有变。blogger 填博主名，keyword 填主题词。"""
        return await _guard(service.blogger_timeline(blogger, keyword), False)

    @mcp.tool()
    async def topic_trend(keyword: str, months: int = 18) -> dict:
        """主题热度趋势：关键词近 N 个月每月命中股票笔记数，看某个主题什么时候热起来、现在还热不热。"""
        return await _guard(service.topic_trend(keyword, months), False)

    @mcp.tool()
    async def random_note(blogger: str = '', knowledge_base: str = '') -> dict:
        """随机抽一条股票笔记学习/复习，可按博主或知识库过滤。"""
        return await _guard(service.random_note(blogger, knowledge_base), False)

    @mcp.tool()
    async def blogger_activity() -> list[dict]:
        """股票博主活跃度：各博主笔记数、起止日期、最近一条日期、月均更新，看谁还在更新、谁停更了。"""
        return await _guard(service.blogger_activity(), True)

    @mcp.tool()
    async def keyword_stats(keyword: str) -> dict:
        """关键词命中统计：返回该词在股票库的总数与按博主分布。先用它判断有多少、集中在哪，再决定取哪几条。"""
        return await _guard(service.keyword_stats(keyword), False)

    @mcp.tool()
    async def list_speakers(limit: int = 50) -> list[dict]:
        """说话人名单：股票笔记里实际说话的人及笔记数，有北京炒家、涅盘重升、退学炒股等游资语录。先用它看名单，再用 search_by_speaker 取内容。"""
        return await _guard(service.list_speakers(limit), True)

    @mcp.tool()
    async def search_by_speaker(speaker: str, keyword: str = '',
                                limit: int = 10, offset: int = 0) -> dict:
        """按说话人找股票笔记（游资语录）：speaker 填人名如「北京炒家」，keyword 可选再叠加主题词（同义词自动扩展）。按相关度排序，返回 {total, items}，offset 翻页。"""
        return await _guard(
            service.search_by_speaker(speaker, keyword, limit, offset), False)


__all__ = ['register_notes_tools']
