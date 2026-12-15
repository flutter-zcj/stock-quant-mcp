"""商业笔记 MCP 工具（20 个，只查 business 库）。

独立工程，只连 Supabase stock-quant 的 business schema。
校验类错误转成 ``{"error": ...}`` 返回。
搜索类工具通用规则：keyword 空格分隔多词 = AND（每个词都要命中）；
返回 {total, items}，total 是总命中数，items 是本页结果。

包含函数:
register_notes_tools:    注册全部 20 个商业笔记查询工具

修改记录:
26-12-15    郑朝军          从 stock-quant-mcp 拆分独立商业工程
"""


from __future__ import annotations

from collections.abc import Awaitable
from typing import Any

from fastmcp import FastMCP

from business_notes_mcp.service.notes_service import NotesService, ServiceException


async def _guard(coro: Awaitable[Any], as_list: bool) -> Any:
    """把业务校验异常转成 error 返回，其余异常照常抛出。"""
    try:
        return await coro
    except ServiceException as exc:
        error = {'error': str(exc)}
        return [error] if as_list else error


def register_notes_tools(mcp: FastMCP, service: NotesService) -> None:
    """注册全部商业笔记查询工具。"""

    @mcp.tool()
    async def search_business_notes(keyword: str, limit: int = 10, blogger: str = '',
                                    deep: bool = False, date_from: str | None = None,
                                    date_to: str | None = None, knowledge_base: str = '',
                                    speaker: str = '', content_format: str = '') -> dict:
        """按关键词搜索商业笔记（business.notes，4890 条），返回 {total, items}。匹配标题/内容/核心观点/得到大脑整理/行动建议/说话人；deep=true 时连全文转写一起搜（更全但慢）。keyword 空格分隔多词=AND。blogger 填博主名过滤；date_from/date_to 为 YYYY-MM-DD 日期范围；knowledge_base/speaker/content_format 可选过滤。"""
        return await _guard(service.search_business_notes(
            keyword, limit, blogger, deep, date_from, date_to,
            knowledge_base, speaker, content_format), False)

    @mcp.tool()
    async def get_note(note_id: str, max_chars: int = 4000) -> dict:
        """按 id（UUID）取一条商业笔记全文。transcript 默认截断到 max_chars=4000 字（截断时带 transcript_truncated 和总字数），传 max_chars=0 不截断。"""
        return await _guard(service.get_note(note_id, max_chars), False)

    @mcp.tool()
    async def list_bloggers() -> list[dict]:
        """列出商业博主及其笔记数。"""
        return await _guard(service.list_bloggers(), True)

    @mcp.tool()
    async def db_stats() -> dict:
        """返回 business 库的表和行数概览。"""
        return await _guard(service.db_stats(), False)

    @mcp.tool()
    async def list_tables() -> dict:
        """先定位：列出 business 库所有表及行数。查数据前先用它确认查哪张表。"""
        return await _guard(service.list_tables(), False)

    @mcp.tool()
    async def describe_table(table: str) -> dict:
        """看 business 库某张表的字段名和类型。"""
        return await _guard(service.describe_table(table), False)

    @mcp.tool()
    async def query_table(table: str, keyword: str = '', column: str = '',
                          limit: int = 20) -> list[dict]:
        """只读查 business 库任意一张表。keyword 在文本字段里模糊匹配；column 指定只匹配该字段（先用 describe_table 看字段）。长文本截断到 500 字，api_key 等敏感字段打码。"""
        return await _guard(service.query_table(table, keyword, column, limit), True)

    @mcp.tool()
    async def compare_bloggers(keyword: str, per_blogger: int = 3) -> dict:
        """博主观点对比：同一关键词，分别取每个商业博主最新几条相关笔记的核心观点，用于对比不同博主怎么说。"""
        return await _guard(service.compare_bloggers(keyword, per_blogger), False)

    @mcp.tool()
    async def tag_hot(limit: int = 30) -> list[dict]:
        """标签热度：按出现次数排最热门的标签，看商业笔记都在聊什么主题。"""
        return await _guard(service.tag_hot(limit), True)

    @mcp.tool()
    async def search_by_tag(tag: str, limit: int = 10) -> list[dict]:
        """按标签找商业笔记：先用 tag_hot 看有哪些标签，再用它取该标签下的笔记。"""
        return await _guard(service.search_by_tag(tag, limit), True)

    @mcp.tool()
    async def recent_notes(days: int = 30, limit: int = 20) -> list[dict]:
        """最新商业笔记：取最近 N 天发布的笔记，看博主最近在聊什么。"""
        return await _guard(service.recent_notes(days, limit), True)

    @mcp.tool()
    async def blogger_timeline(blogger: str, keyword: str) -> dict:
        """博主观点时间线：某商业博主对某主题逐月的命中数和每月 1-2 条代表作，看他的说法随时间有没有变。blogger 填博主名，keyword 填主题词。"""
        return await _guard(service.blogger_timeline(blogger, keyword), False)

    @mcp.tool()
    async def topic_trend(keyword: str, months: int = 18) -> dict:
        """主题热度趋势：关键词近 N 个月每月命中商业笔记数，看某个主题什么时候热起来、现在还热不热。"""
        return await _guard(service.topic_trend(keyword, months), False)

    @mcp.tool()
    async def random_note(blogger: str = '', knowledge_base: str = '') -> dict:
        """随机抽一条商业笔记学习/复习，可按博主或知识库过滤。"""
        return await _guard(service.random_note(blogger, knowledge_base), False)

    @mcp.tool()
    async def blogger_activity() -> list[dict]:
        """商业博主活跃度：各博主笔记数、起止日期、最近一条日期、月均更新，看谁还在更新、谁停更了。"""
        return await _guard(service.blogger_activity(), True)

    @mcp.tool()
    async def keyword_stats(keyword: str) -> dict:
        """关键词命中统计：返回该词在商业库的总数与按博主分布，以及问答/案例/方法库命中数。先用它判断有多少、集中在哪，再决定取哪几条。"""
        return await _guard(service.keyword_stats(keyword), False)

    @mcp.tool()
    async def search_qa(keyword: str, limit: int = 10, blogger: str = '') -> dict:
        """搜商业问答（business.qa，3217 条）：参哥等人答过的真实问题，返回 {total, items}，含问题、核心观点和行动建议。blogger 可选，区分是哪个参哥号答的。"""
        return await _guard(service.search_qa(keyword, limit, blogger), False)

    @mcp.tool()
    async def search_cases(keyword: str, limit: int = 10, blogger: str = '') -> dict:
        """搜商业案例（business.cases，617 条）：按人物或关键词找案例，返回 {total, items}。blogger 可选，按来源笔记博主过滤。"""
        return await _guard(service.search_cases(keyword, limit, blogger), False)

    @mcp.tool()
    async def search_playbooks(keyword: str, limit: int = 10) -> dict:
        """搜变现方法库（business.playbooks，304 条）：返回 {total, items}，含方法名、核心观点、步骤和变现方式。"""
        return await _guard(service.search_playbooks(keyword, limit), False)

    @mcp.tool()
    async def search_action_advice(keyword: str, limit: int = 10) -> dict:
        """可执行建议直达：只搜行动建议字段（商业笔记+商业问答），返回 {total, items}。"""
        return await _guard(service.search_action_advice(keyword, limit), False)


__all__ = ['register_notes_tools']
