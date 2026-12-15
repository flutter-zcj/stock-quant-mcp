"""笔记数据访问层：stock / business / zgis 三个模式的只读 SQL 查询。

只放 SQL 与结果行转换，不做业务校验（schema 白名单、limit 钳制、
敏感字段打码在 ``service/notes_service.py``）。调用方传入的 schema /
table / column 必须先经 service 校验，DAO 里直接拼进 SQL 的只有
已校验过的标识符，值一律走绑定参数。

包含类：
NotesDao:
    笔记/问答/案例/方法/标签等只读查询。

包含函数:
无

修改记录:
26-12-15    郑朝军          照 zgis-seed-mcp 分层重构，SQL 逻辑与重构前一致
"""


from __future__ import annotations

from typing import Any

from sqlalchemy import text

from stock_quant_mcp.database import Database


def _rows(result: Any) -> list[dict]:
    """把查询结果转成 dict 列表，日期等非标量转字符串。

    参数:
        result (Any): SQLAlchemy Result。

    返回:
        list[dict]: 行字典列表。
    """
    rows = [dict(r) for r in result.mappings().all()]
    for row in rows:
        for key, value in row.items():
            if value is not None and not isinstance(value, (str, int, float, bool)):
                row[key] = str(value)
    return rows


class NotesDao:
    """笔记数据访问对象（只读）。"""

    def __init__(self, database: Database) -> None:
        self.db = database

    async def _query(self, sql: str, params: dict | None = None) -> list[dict]:
        """执行一条只读查询并返回 dict 行。

        参数:
            sql (str): SQL 文本，值用 :name 绑定参数。
            params (dict | None): 绑定参数。

        返回:
            list[dict]: 行字典列表。
        """
        async with self.db.session() as session:
            result = await session.execute(text(sql), params or {})
            return _rows(result)

    async def search_notes(self, schema: str, keyword: str, limit: int,
                           blogger: str = '') -> list[dict]:
        """按关键词搜笔记（标题/内容/核心观点），可按博主过滤。"""
        pat = f'%{keyword}%'
        return await self._query(
            f"""
            select id, title, blogger, category, published_at,
                   left(coalesce(core_view, content, ''), 500) as summary
            from {schema}.notes
            where (title ilike :pat or content ilike :pat or core_view ilike :pat)
              and (:blogger = '' or blogger ilike :blogger_pat)
            order by published_at desc nulls last
            limit :limit
            """,
            {'pat': pat, 'blogger': blogger, 'blogger_pat': f'%{blogger}%', 'limit': limit},
        )

    async def get_note(self, schema: str, note_id: int) -> dict | None:
        """按 id 取一条笔记全文，取不到返回 None。"""
        rows = await self._query(
            f'select * from {schema}.notes where id = :note_id', {'note_id': note_id})
        return rows[0] if rows else None

    async def list_bloggers(self, schema: str) -> list[dict]:
        """列出博主及其笔记数。"""
        return await self._query(
            f'select blogger, count(*) as notes from {schema}.notes '
            'group by blogger order by notes desc')

    async def db_stats(self, schemas: tuple[str, ...]) -> dict:
        """各模式的表与行数概览。"""
        out: dict = {}
        async with self.db.session() as session:
            for sch in schemas:
                result = await session.execute(
                    text('select table_name from information_schema.tables '
                         'where table_schema = :sch order by 1'),
                    {'sch': sch},
                )
                tables: dict = {}
                for (table,) in result.all():
                    count = await session.execute(
                        text(f'select count(*) from {sch}."{table}"'))
                    tables[table] = count.scalar_one()
                out[sch] = tables
        return out

    async def table_columns(self, schema: str, table: str) -> list[dict]:
        """某张表的字段名与类型（表不存在返回空列表）。"""
        return await self._query(
            'select column_name, data_type from information_schema.columns '
            'where table_schema = :sch and table_name = :tbl order by ordinal_position',
            {'sch': schema, 'tbl': table},
        )

    async def query_table(self, schema: str, table: str, columns: list[str],
                          keyword: str, column: str, limit: int,
                          mask_columns: set[str]) -> list[dict]:
        """只读查任意一张表：长文本截断 500 字，敏感字段打码。

        参数:
            schema/table/columns: 已由 service 校验存在的标识符。
            keyword (str): 模糊匹配关键词，空串表示不筛。
            column (str): 只匹配该字段，空串表示全部文本字段。
            limit (int): 返回行数上限（已钳制）。
            mask_columns (set[str]): 打码字段名集合。
        """
        sel = ', '.join(
            f"'***' as \"{c}\"" if c in mask_columns else f'left("{c}"::text, 500) as "{c}"'
            for c in columns
        )
        where, params = '', {'limit': limit}
        if keyword:
            params['pat'] = f'%{keyword}%'
            if column:
                where = f'where "{column}"::text ilike :pat'
            else:
                where = 'where ' + ' or '.join(f'"{c}"::text ilike :pat' for c in columns)
        return await self._query(
            f'select {sel} from {schema}."{table}" {where} limit :limit', params)

    async def compare_bloggers(self, schema: str, keyword: str,
                               per_blogger: int) -> list[dict]:
        """同一关键词下每个博主最新几条相关笔记。"""
        return await self._query(
            f"""
            select blogger, title, published_at,
                   left(coalesce(core_view, content, ''), 400) as view
            from (
                select *, row_number() over (partition by blogger
                       order by published_at desc nulls last) as rn
                from {schema}.notes
                where title ilike :pat or content ilike :pat or core_view ilike :pat
            ) t where rn <= :per_blogger
            order by blogger, published_at desc nulls last
            """,
            {'pat': f'%{keyword}%', 'per_blogger': per_blogger},
        )

    async def tag_hot(self, schema: str, limit: int) -> list[dict]:
        """标签热度排行。"""
        return await self._query(
            f'select tag, count(*) as notes from {schema}.tags '
            'group by tag order by notes desc limit :limit',
            {'limit': limit},
        )

    async def search_by_tag(self, schema: str, tag: str, limit: int) -> list[dict]:
        """按标签找笔记。"""
        return await self._query(
            f"""
            select n.id, n.title, n.blogger, n.published_at,
                   left(coalesce(n.core_view, n.content, ''), 400) as summary
            from {schema}.notes n join {schema}.tags t on t.note_id = n.id
            where t.tag ilike :pat
            order by n.published_at desc nulls last limit :limit
            """,
            {'pat': f'%{tag}%', 'limit': limit},
        )

    async def search_qa(self, keyword: str, limit: int) -> list[dict]:
        """搜商业问答（business.qa）。"""
        return await self._query(
            """
            select id, note_id, questioner,
                   left(core_question, 300) as question,
                   left(core_view, 500) as view,
                   left(action_advice, 500) as advice
            from business.qa
            where core_question ilike :pat or core_view ilike :pat
               or action_advice ilike :pat
            limit :limit
            """,
            {'pat': f'%{keyword}%', 'limit': limit},
        )

    async def search_cases(self, keyword: str, limit: int) -> list[dict]:
        """搜商业案例（business.cases）。"""
        return await self._query(
            """
            select id, note_id, person_name, left(case_text, 600) as case_text
            from business.cases
            where person_name ilike :pat or case_text ilike :pat
            limit :limit
            """,
            {'pat': f'%{keyword}%', 'limit': limit},
        )

    async def search_playbooks(self, keyword: str, limit: int) -> list[dict]:
        """搜变现方法库（business.playbooks）。"""
        return await self._query(
            """
            select id, name, blogger,
                   left(core_view, 400) as view,
                   left(method_steps, 600) as steps,
                   left(monetization, 300) as monetization,
                   evidence_count
            from business.playbooks
            where name ilike :pat or core_view ilike :pat or method_steps ilike :pat
            order by evidence_count desc nulls last limit :limit
            """,
            {'pat': f'%{keyword}%', 'limit': limit},
        )

    async def blogger_profile(self, schema: str, blogger: str) -> list[dict]:
        """某模式下博主画像行。"""
        return await self._query(
            f'select * from {schema}.bloggers where blogger ilike :pat',
            {'pat': f'%{blogger}%'},
        )

    async def recent_notes(self, schema: str, days: int, limit: int) -> list[dict]:
        """最近 N 天发布的笔记。"""
        return await self._query(
            f"""
            select id, title, blogger, category, published_at,
                   left(coalesce(core_view, content, ''), 400) as summary
            from {schema}.notes
            where published_at >= now() - (:days || ' days')::interval
            order by published_at desc limit :limit
            """,
            {'days': days, 'limit': limit},
        )


__all__ = ['NotesDao']
