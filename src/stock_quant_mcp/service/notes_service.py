"""笔记业务服务：参数校验与结果组装。

schema 白名单、limit 钳制、敏感字段打码都在这一层；
SQL 查询交给 ``dao/notes_dao.py``。校验失败抛共享内核
``zgis-data-core`` 的 ``ServiceException``（与 backend / zgis-seed-mcp 同一个类），
由 MCP 层转成 ``{"error": ...}`` 返回，行为与重构前一致。

包含类：
NotesService:
    16 个工具对应的业务方法。

包含函数:
无

修改记录:
26-12-15    郑朝军          照 zgis-seed-mcp 分层重构
"""


from __future__ import annotations

import logging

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


from stock_quant_mcp.dao.notes_dao import NotesDao


logger = logging.getLogger('stock_quant_mcp')

# 笔记类工具只允许 stock / business；通用定位工具多一个 zgis
NOTE_SCHEMAS = ('stock', 'business')
ALLOWED_SCHEMAS = ('stock', 'business', 'zgis')
MASK_COLUMNS = {'api_key'}


def _clamp(limit: int, upper: int) -> int:
    """把 limit 钳制到 [1, upper]。"""
    return max(1, min(limit, upper))


def _check_note_schema(schema: str) -> None:
    """校验笔记类 schema，非法抛 ServiceException。"""
    if schema not in NOTE_SCHEMAS:
        raise ServiceException(message='schema 只能是 stock 或 business')


def _check_schema(schema: str) -> None:
    """校验通用查询 schema，非法抛 ServiceException。"""
    if schema not in ALLOWED_SCHEMAS:
        raise ServiceException(message='schema 只能是 stock/business/zgis')


class NotesService:
    """笔记业务服务（只读）。"""

    def __init__(self, dao: NotesDao) -> None:
        self.dao = dao

    async def search_stock_notes(self, keyword: str, limit: int = 10,
                                 blogger: str = '') -> list[dict]:
        """按关键词搜索股票笔记，可按博主过滤。"""
        return await self.dao.search_notes('stock', keyword, _clamp(limit, 50), blogger)

    async def search_business_notes(self, keyword: str, limit: int = 10,
                                    blogger: str = '') -> list[dict]:
        """按关键词搜索商业笔记，可按博主过滤。"""
        return await self.dao.search_notes('business', keyword, _clamp(limit, 50), blogger)

    async def get_note(self, schema: str, note_id: int) -> dict:
        """按 id 取一条笔记全文。"""
        _check_note_schema(schema)
        row = await self.dao.get_note(schema, note_id)
        if row is None:
            raise ServiceException(message=f'{schema}.notes 里没有 id={note_id}')
        return row

    async def list_bloggers(self, schema: str = 'stock') -> list[dict]:
        """列出博主及其笔记数。"""
        _check_note_schema(schema)
        return await self.dao.list_bloggers(schema)

    async def db_stats(self) -> dict:
        """stock / business / zgis 三个模式的表和行数概览。"""
        return await self.dao.db_stats(ALLOWED_SCHEMAS)

    async def list_tables(self) -> dict:
        """先定位：列出三个模式下所有表及行数。"""
        return await self.db_stats()

    async def describe_table(self, schema: str, table: str) -> dict:
        """看某张表的字段名和类型。"""
        _check_schema(schema)
        cols = await self.dao.table_columns(schema, table)
        if not cols:
            raise ServiceException(message=f'{schema}.{table} 不存在，先用 list_tables 定位')
        return {'schema': schema, 'table': table, 'columns': cols}

    async def query_table(self, schema: str, table: str, keyword: str = '',
                          column: str = '', limit: int = 20) -> list[dict]:
        """只读查任意一张表，敏感字段打码。"""
        _check_schema(schema)
        cols = [c['column_name'] for c in await self.dao.table_columns(schema, table)]
        if not cols:
            raise ServiceException(message=f'{schema}.{table} 不存在，先用 list_tables 定位')
        if column and column not in cols:
            raise ServiceException(
                message=f'字段 {column} 不在 {schema}.{table} 里，先用 describe_table 看字段')
        return await self.dao.query_table(
            schema, table, cols, keyword, column, _clamp(limit, 100), MASK_COLUMNS)

    async def compare_bloggers(self, keyword: str, schema: str = 'stock',
                               per_blogger: int = 3) -> dict:
        """博主观点对比：同一关键词按博主分组返回最新观点。"""
        _check_note_schema(schema)
        rows = await self.dao.compare_bloggers(schema, keyword, _clamp(per_blogger, 10))
        bloggers: dict = {}
        for row in rows:
            bloggers.setdefault(row.pop('blogger'), []).append(row)
        return {'keyword': keyword, 'schema': schema, 'bloggers': bloggers}

    async def tag_hot(self, schema: str = 'stock', limit: int = 30) -> list[dict]:
        """标签热度排行。"""
        _check_note_schema(schema)
        return await self.dao.tag_hot(schema, _clamp(limit, 100))

    async def search_by_tag(self, tag: str, schema: str = 'stock',
                            limit: int = 10) -> list[dict]:
        """按标签找笔记。"""
        _check_note_schema(schema)
        return await self.dao.search_by_tag(schema, tag, _clamp(limit, 50))

    async def search_qa(self, keyword: str, limit: int = 10) -> list[dict]:
        """搜商业问答。"""
        return await self.dao.search_qa(keyword, _clamp(limit, 50))

    async def search_cases(self, keyword: str, limit: int = 10) -> list[dict]:
        """搜商业案例。"""
        return await self.dao.search_cases(keyword, _clamp(limit, 50))

    async def search_playbooks(self, keyword: str, limit: int = 10) -> list[dict]:
        """搜变现方法库。"""
        return await self.dao.search_playbooks(keyword, _clamp(limit, 50))

    async def blogger_profile(self, blogger: str) -> dict:
        """博主画像：股票与商业两个库都查。"""
        out: dict = {}
        for sch in NOTE_SCHEMAS:
            rows = await self.dao.blogger_profile(sch, blogger)
            if rows:
                out[sch] = rows
        if not out:
            raise ServiceException(message=f'没找到博主「{blogger}」，先用 list_bloggers 看名单')
        return out

    async def recent_notes(self, schema: str = 'stock', days: int = 30,
                           limit: int = 20) -> list[dict]:
        """最新笔记：最近 N 天发布的笔记。"""
        _check_note_schema(schema)
        return await self.dao.recent_notes(schema, days, _clamp(limit, 50))


__all__ = ['ALLOWED_SCHEMAS', 'MASK_COLUMNS', 'NOTE_SCHEMAS', 'NotesService', 'ServiceException']
