"""商业笔记业务服务：参数校验与结果组装（只查 business 库）。

本工程是独立的商业 MCP，只连 Supabase stock-quant 的 business schema，
域白名单硬编码为 DOMAIN，不接受跨域查询。limit 钳制、敏感字段打码
都在这一层；SQL 查询交给 ``dao/notes_dao.py``。校验失败抛共享内核
``zgis-data-core`` 的 ``ServiceException``，由 MCP 层转成
``{"error": ...}`` 返回。

包含类：
NotesService:
    20 个工具对应的业务方法。

包含函数:
无

修改记录:
26-12-15    郑朝军          从 stock-quant-mcp 拆分独立商业工程
"""


from __future__ import annotations

import logging
from datetime import datetime

try:
    from zgis_data_core.exceptions import ServiceException
except ImportError:  # pragma: no cover - 内核未装时本地兜底，装法见 pyproject 注释
    class ServiceException(Exception):  # type: ignore[no-redef]
        """共享内核未安装时的本地兜底异常，接口与内核一致。"""

        def __init__(self, data: str | None = None, message: str | None = None) -> None:
            self.data = data
            self.message = message

        def __str__(self) -> str:
            return self.message or self.data or self.__class__.__name__


from business_notes_mcp.dao.notes_dao import NotesDao


logger = logging.getLogger('business_notes_mcp')

# 本工程只连 business 一个库（schema），硬编码白名单
DOMAIN = 'business'
MASK_COLUMNS = {'api_key'}


def _clamp(limit: int, upper: int) -> int:
    """把 limit 钳制到 [1, upper]。"""
    return max(1, min(limit, upper))


def _check_date(value: str | None, name: str) -> str | None:
    """校验日期参数格式（YYYY-MM-DD），空值返回 None。"""
    if not value:
        return None
    try:
        datetime.strptime(value, '%Y-%m-%d')
    except ValueError:
        raise ServiceException(message=f'{name} 格式应为 YYYY-MM-DD，如 2026-01-01')
    return value


class NotesService:
    """商业笔记业务服务（只读，只查 business 库）。"""

    def __init__(self, dao: NotesDao) -> None:
        self.dao = dao

    async def search_business_notes(self, keyword: str, limit: int = 10,
                                    blogger: str = '', deep: bool = False,
                                    date_from: str | None = None,
                                    date_to: str | None = None,
                                    knowledge_base: str = '', speaker: str = '',
                                    content_format: str = '') -> dict:
        """按关键词搜索商业笔记，返回 {total, items}，可多维筛选。"""
        return await self.dao.search_notes(
            DOMAIN, keyword, _clamp(limit, 50), blogger, deep,
            _check_date(date_from, 'date_from'), _check_date(date_to, 'date_to'),
            knowledge_base, speaker, content_format)

    async def get_note(self, note_id: str, max_chars: int = 4000) -> dict:
        """按 id 取一条笔记全文，transcript 超过 max_chars 截断（0=不截断）。"""
        row = await self.dao.get_note(DOMAIN, note_id)
        if row is None:
            raise ServiceException(message=f'{DOMAIN}.notes 里没有 id={note_id}')
        transcript = row.get('transcript') or ''
        if max_chars and len(transcript) > max_chars:
            row['transcript'] = transcript[:max_chars]
            row['transcript_truncated'] = True
            row['transcript_total_chars'] = len(transcript)
        return row

    async def list_bloggers(self) -> list[dict]:
        """列出博主及其笔记数。"""
        return await self.dao.list_bloggers(DOMAIN)

    async def db_stats(self) -> dict:
        """business 库的表和行数概览。"""
        return await self.dao.db_stats((DOMAIN,))

    async def list_tables(self) -> dict:
        """先定位：列出 business 库所有表及行数。"""
        return await self.db_stats()

    async def describe_table(self, table: str) -> dict:
        """看 business 库某张表的字段名和类型。"""
        cols = await self.dao.table_columns(DOMAIN, table)
        if not cols:
            raise ServiceException(
                message=f'{DOMAIN}.{table} 不存在，先用 list_tables 定位')
        return {'schema': DOMAIN, 'table': table, 'columns': cols}

    async def query_table(self, table: str, keyword: str = '',
                          column: str = '', limit: int = 20) -> list[dict]:
        """只读查 business 库任意一张表，敏感字段打码。"""
        cols = [c['column_name'] for c in await self.dao.table_columns(DOMAIN, table)]
        if not cols:
            raise ServiceException(
                message=f'{DOMAIN}.{table} 不存在，先用 list_tables 定位')
        if column and column not in cols:
            raise ServiceException(
                message=f'字段 {column} 不在 {DOMAIN}.{table} 里，'
                        '先用 describe_table 看字段')
        return await self.dao.query_table(
            DOMAIN, table, cols, keyword, column, _clamp(limit, 100), MASK_COLUMNS)

    async def compare_bloggers(self, keyword: str,
                               per_blogger: int = 3) -> dict:
        """博主观点对比：同一关键词按博主分组返回最新观点。"""
        rows = await self.dao.compare_bloggers(DOMAIN, keyword, _clamp(per_blogger, 10))
        bloggers: dict = {}
        for row in rows:
            bloggers.setdefault(row.pop('blogger'), []).append(row)
        return {'keyword': keyword, 'schema': DOMAIN, 'bloggers': bloggers}

    async def tag_hot(self, limit: int = 30) -> list[dict]:
        """标签热度排行。"""
        return await self.dao.tag_hot(DOMAIN, _clamp(limit, 100))

    async def search_by_tag(self, tag: str, limit: int = 10) -> list[dict]:
        """按标签找笔记。"""
        return await self.dao.search_by_tag(DOMAIN, tag, _clamp(limit, 50))

    async def recent_notes(self, days: int = 30, limit: int = 20) -> list[dict]:
        """最新笔记：最近 N 天发布的笔记。"""
        return await self.dao.recent_notes(DOMAIN, days, _clamp(limit, 50))

    async def blogger_timeline(self, blogger: str, keyword: str) -> dict:
        """博主观点时间线：某博主对某主题逐月命中数与代表作。"""
        months = await self.dao.blogger_timeline(DOMAIN, blogger, keyword)
        return {'blogger': blogger, 'keyword': keyword, 'schema': DOMAIN,
                'total': sum(m['hits'] for m in months), 'months': months}

    async def topic_trend(self, keyword: str, months: int = 18) -> dict:
        """主题热度趋势：关键词近 N 个月每月命中数。"""
        rows = await self.dao.topic_trend(DOMAIN, keyword, _clamp(months, 36))
        return {'keyword': keyword, 'schema': DOMAIN, 'months': rows}

    async def random_note(self, blogger: str = '',
                          knowledge_base: str = '') -> dict:
        """随机抽一条笔记学习，可按博主/知识库过滤。"""
        row = await self.dao.random_note(DOMAIN, blogger, knowledge_base)
        if row is None:
            raise ServiceException(message='该过滤条件下没有笔记')
        return row

    async def blogger_activity(self) -> list[dict]:
        """各博主活跃度：笔记数、起止日期、最近一条、月均更新。"""
        return await self.dao.blogger_activity(DOMAIN)

    async def keyword_stats(self, keyword: str) -> dict:
        """关键词命中统计：先看分布再决定取哪几条。"""
        stats = await self.dao.keyword_stats(keyword, DOMAIN)
        return {'keyword': keyword, 'schema': DOMAIN, **stats}

    async def search_qa(self, keyword: str, limit: int = 10,
                        blogger: str = '') -> dict:
        """搜商业问答，返回 {total, items}，可按博主过滤。"""
        return await self.dao.search_qa(keyword, _clamp(limit, 50), blogger)

    async def search_cases(self, keyword: str, limit: int = 10,
                           blogger: str = '') -> dict:
        """搜商业案例，返回 {total, items}，可按博主过滤。"""
        return await self.dao.search_cases(keyword, _clamp(limit, 50), blogger)

    async def search_playbooks(self, keyword: str, limit: int = 10) -> dict:
        """搜变现方法库，返回 {total, items}。"""
        return await self.dao.search_playbooks(keyword, _clamp(limit, 50))

    async def search_action_advice(self, keyword: str, limit: int = 10) -> dict:
        """只搜行动建议（商业笔记+问答），返回 {total, items}。"""
        return await self.dao.search_action_advice(keyword, _clamp(limit, 50))


__all__ = ['DOMAIN', 'MASK_COLUMNS', 'NotesService', 'ServiceException']
