"""笔记数据访问层：stock 模式（股票库）的只读 SQL 查询。

只放 SQL 与结果行转换，不做业务校验（schema 白名单、limit 钳制、
敏感字段打码在 ``service/notes_service.py``）。调用方传入的 schema /
table / column 必须先经 service 校验，DAO 里直接拼进 SQL 的只有
已校验过的标识符，值一律走绑定参数。

关键词匹配规则（所有搜索类查询一致）：空格分隔多词 = AND，
每个词在给定字段里 ILIKE 子串匹配，词内的 % / _ / 反斜杠已转义。

包含类：
NotesDao:
    笔记/问答/案例/方法/标签等只读查询。

包含函数:
无

修改记录:
26-12-15    郑朝军          照 zgis-seed-mcp 分层重构，SQL 逻辑与重构前一致
26-12-15    郑朝军          第一档功能：搜索字段补齐（整理/建议/说话人/转写深搜）、
                            多词 AND、总命中数、筛选参数、博主时间线、
                            说话人语录、主题趋势、行动建议、随机一条、博主活跃度、
                            关键词统计、问答/案例按博主过滤
26-12-15    郑朝军          第一档优化：相关度排序+offset 分页、同义词 OR 扩展、
                            tag_hot 过滤泛词、search_by_tag 模糊匹配
"""


from __future__ import annotations

from datetime import date
from typing import Any

from sqlalchemy import text

from stock_notes_mcp.database import Database

# 笔记默认匹配字段：标题/内容/核心观点/得到大脑整理/行动建议/说话人。
# 整理（getnote_summary）填充率近 100%，不搜它会漏掉约四成命中。
NOTE_SEARCH_COLUMNS = (
    'title', 'content', 'core_view', 'getnote_summary', 'action_advice', 'speaker',
)
# 摘要取值顺序：核心观点 → 得到大脑整理 → 内容
NOTE_SUMMARY = "left(coalesce(nullif(core_view, ''), nullif(getnote_summary, ''), content, ''), {n})"

# 同义词组：搜任一词自动 OR 扩展整组（短线交易常用说法互通）
SYNONYM_GROUPS = (
    ('打板', '涨停板', '涨停'),
    ('仓位', '仓位管理'),
    ('龙头', '龙头股'),
    ('情绪周期', '情绪'),
    ('竞价', '集合竞价'),
    ('承接', '承接力'),
    ('题材', '热点'),
    ('指数', '大盘'),
    ('低吸', '逢低吸纳'),
    ('半路', '半路板'),
    ('回封', '回封涨停'),
    ('炸板', '开板'),
    ('封板', '封住涨停'),
    ('连板', '连板股'),
    ('首板', '首板涨停'),
    ('二板', '二板涨停'),
    ('止损', '割肉'),
    ('止盈', '落袋'),
    ('复盘', '盘后复盘'),
    ('选股', '选票'),
)
_SYNONYMS = {word: group for group in SYNONYM_GROUPS for word in group}

# tag_hot 过滤的泛词/噪声标签（头部全是这类词，查了等于没查）
GENERIC_TAGS = (
    '核心观点', '投资建议', '操作建议', '投资策略', '风险提示', '操作策略',
    '投资策略建议', '市场表现', '核心交易理念', '市场分析', '市场观察',
    '交易策略', '市场观点', '市场现状', '交易核心原则', '核心原则',
    '核心投资理念', '内容概述', '核心交易原则', '市场动态', '核心投资逻辑',
    '交易策略建议', '核心逻辑', '交易建议', '核心交易逻辑', '操作策略建议',
    '操作原则', '市场风险提示', '核心策略', '风险警示', '投资理念',
    '交易原则', '补充细节',
)


def _expand_word(word: str) -> tuple[str, ...]:
    """同义词扩展：词在词表里返回整组，否则只返回词本身。"""
    return _SYNONYMS.get(word, (word,))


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


def _escape_like(word: str) -> str:
    """转义 ILIKE 模式里的特殊字符（配合 ESCAPE '\\' 使用）。"""
    return word.replace('\\', '\\\\').replace('%', '\\%').replace('_', '\\_')


def _keyword_cond(keyword: str, columns: tuple[str, ...],
                  tag: str = 'kw') -> tuple[str, dict]:
    """把关键词拼成多词 AND 的 ILIKE 条件（每词先做同义词 OR 扩展）。

    参数:
        keyword (str): 空格分隔多词，空串表示不筛。
        columns (tuple[str, ...]): 参与匹配的字段（可带表别名前缀）。
        tag (str): 绑定参数名前缀，同一 SQL 里多组条件时区分。

    返回:
        tuple[str, dict]: (条件 SQL, 绑定参数)；无词时条件为 'true'。
    """
    words = (keyword or '').split()
    if not words:
        return 'true', {}
    conds, params = [], {}
    for i, word in enumerate(words):
        variants = []
        for j, variant in enumerate(_expand_word(word)):
            name = f'{tag}{i}_{j}'
            params[name] = f'%{_escape_like(variant)}%'
            variants.append('(' + ' or '.join(
                f"{col} ilike :{name} escape '\\'" for col in columns) + ')')
        conds.append('(' + ' or '.join(variants) + ')')
    return ' and '.join(conds), params


# 相关度权重：标题最高、摘要（核心观点/整理）次之、行动建议、内容、说话人/转写最低
_RELEVANCE_WEIGHTS = (
    (('title',), 10),
    (('core_view', 'getnote_summary'), 6),
    (('action_advice',), 4),
    (('content',), 2),
    (('speaker', 'transcript'), 1),
)


def _relevance_expr(keyword: str, alias: str = '',
                    tag: str = 'rel') -> tuple[str, dict]:
    """相关度打分表达式：每词按命中字段权重累加（含同义词变体）。

    返回:
        tuple[str, dict]: (打分 SQL, 绑定参数)；无词时打分为 '0'。
    """
    words = (keyword or '').split()
    if not words:
        return '0', {}
    parts, params = [], {}
    for i, word in enumerate(words):
        for columns, weight in _RELEVANCE_WEIGHTS:
            variant_conds = []
            for j, variant in enumerate(_expand_word(word)):
                name = f'{tag}{i}_{j}'
                params[name] = f'%{_escape_like(variant)}%'
                variant_conds.append(' or '.join(
                    f"{alias}{col} ilike :{name} escape '\\'"
                    for col in columns))
            parts.append(
                f"(case when ({' or '.join(variant_conds)}) "
                f'then {weight} else 0 end)')
    return ' + '.join(parts), params


def _like_filter(column: str, value: str, name: str) -> tuple[str, dict]:
    """单个字段的模糊过滤条件，value 为空返回空条件。"""
    if not value:
        return '', {}
    return f"{column} ilike :{name} escape '\\'", {name: f'%{_escape_like(value)}%'}


def _notes_filters(alias: str, blogger: str = '', date_from: str | None = None,
                   date_to: str | None = None, knowledge_base: str = '',
                   speaker: str = '', content_format: str = '') -> tuple[list[str], dict]:
    """笔记筛选条件组装（博主/日期范围/知识库/说话人/内容形式）。

    参数:
        alias (str): 表别名前缀，如 'n.'，无别名传 ''。
        date_from/date_to (str | None): 'YYYY-MM-DD'，含起止日。

    返回:
        tuple[list[str], dict]: (条件列表, 绑定参数)。
    """
    conds, params = [], {}
    for column, value, name in (
            ('blogger', blogger, 'f_blogger'),
            ('knowledge_base', knowledge_base, 'f_kb'),
            ('speaker', speaker, 'f_speaker'),
            ('content_format', content_format, 'f_format')):
        cond, param = _like_filter(f'{alias}{column}', value, name)
        if cond:
            conds.append(cond)
            params.update(param)
    if date_from:
        conds.append(f'{alias}published_at >= cast(:f_date_from as date)')
        params['f_date_from'] = date.fromisoformat(date_from)
    if date_to:
        # 含截止日当天：小于截止日次日零点
        conds.append(f"{alias}published_at < cast(:f_date_to as date) + interval '1 day'")
        params['f_date_to'] = date.fromisoformat(date_to)
    return conds, params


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

    async def _count(self, sql: str, params: dict | None = None) -> int:
        """执行一条 count 查询并返回整数。"""
        async with self.db.session() as session:
            result = await session.execute(text(sql), params or {})
            return int(result.scalar_one() or 0)

    async def search_notes(self, schema: str, keyword: str, limit: int,
                           blogger: str = '', deep: bool = False,
                           date_from: str | None = None, date_to: str | None = None,
                           knowledge_base: str = '', speaker: str = '',
                           content_format: str = '', offset: int = 0) -> dict:
        """按关键词搜笔记，返回总命中数与本页结果。

        匹配字段：标题/内容/核心观点/得到大脑整理/行动建议/说话人，
        deep=True 时再加全文转写（transcript）。同义词自动 OR 扩展。
        排序：相关度（标题>摘要>行动建议>内容）降序，同分按时间倒序；
        offset 分页。
        """
        columns = NOTE_SEARCH_COLUMNS + (('transcript',) if deep else ())
        kw_cond, params = _keyword_cond(keyword, columns)
        filters, filter_params = _notes_filters(
            '', blogger, date_from, date_to, knowledge_base, speaker, content_format)
        where = ' and '.join([kw_cond, *filters])
        params.update(filter_params)
        total = await self._count(
            f'select count(*) from {schema}.notes where {where}', params)
        relevance, rel_params = _relevance_expr(keyword)
        items = await self._query(
            f"""
            select id, title, blogger, speaker, knowledge_base, category,
                   published_at, {NOTE_SUMMARY.format(n=500)} as summary,
                   ({relevance}) as relevance
            from {schema}.notes
            where {where}
            order by relevance desc, published_at desc nulls last
            limit :limit offset :offset
            """,
            {**params, **rel_params, 'limit': limit, 'offset': offset},
        )
        return {'total': total, 'offset': offset, 'limit': limit, 'items': items}

    async def get_note(self, schema: str, note_id: str) -> dict | None:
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
            params['pat'] = f'%{_escape_like(keyword)}%'
            if column:
                where = f'where "{column}"::text ilike :pat escape \'\\\''
            else:
                where = 'where ' + ' or '.join(
                    f'"{c}"::text ilike :pat escape \'\\\'' for c in columns)
        return await self._query(
            f'select {sel} from {schema}."{table}" {where} limit :limit', params)

    async def compare_bloggers(self, schema: str, keyword: str,
                               per_blogger: int) -> list[dict]:
        """同一关键词下每个博主最新几条相关笔记。"""
        kw_cond, params = _keyword_cond(keyword, NOTE_SEARCH_COLUMNS)
        return await self._query(
            f"""
            select blogger, title, published_at,
                   {NOTE_SUMMARY.format(n=400)} as view
            from (
                select *, row_number() over (partition by blogger
                       order by published_at desc nulls last) as rn
                from {schema}.notes
                where {kw_cond}
            ) t where rn <= :per_blogger
            order by blogger, published_at desc nulls last
            """,
            {**params, 'per_blogger': per_blogger},
        )

    async def tag_hot(self, schema: str, limit: int) -> list[dict]:
        """标签热度排行（过滤泛词与 emoji 开头的噪声标签）。"""
        return await self._query(
            f"""
            select tag, count(*) as notes from {schema}.tags
            where tag <> all(:generic)
              and tag ~ '^[0-9A-Za-z\u4e00-\u9fff]'
            group by tag order by notes desc limit :limit
            """,
            {'limit': limit, 'generic': list(GENERIC_TAGS)},
        )

    async def search_by_tag(self, schema: str, tag: str, limit: int,
                            offset: int = 0) -> dict:
        """按标签找笔记（标签名 ILIKE 模糊包含匹配），返回 {total, items}。"""
        items = await self._query(
            f"""
            select n.id, n.title, n.blogger, n.published_at,
                   left(coalesce(nullif(n.core_view, ''), nullif(n.getnote_summary, ''),
                                 n.content, ''), 400) as summary
            from {schema}.notes n join {schema}.tags t on t.note_id = n.id
            where t.tag ilike :pat escape '\\'
            order by n.published_at desc nulls last limit :limit offset :offset
            """,
            {'pat': f'%{_escape_like(tag)}%', 'limit': limit, 'offset': offset},
        )
        total = await self._count(
            f'select count(distinct n.id) from {schema}.notes n '
            f'join {schema}.tags t on t.note_id = n.id '
            "where t.tag ilike :pat escape '\\'",
            {'pat': f'%{_escape_like(tag)}%'})
        return {'total': total, 'offset': offset, 'limit': limit, 'items': items}





    async def recent_notes(self, schema: str, days: int, limit: int) -> list[dict]:
        """最近 N 天发布的笔记。"""
        return await self._query(
            f"""
            select id, title, blogger, category, published_at,
                   {NOTE_SUMMARY.format(n=400)} as summary
            from {schema}.notes
            where published_at >= now() - make_interval(days => :days)
            order by published_at desc limit :limit
            """,
            {'days': days, 'limit': limit},
        )

    async def blogger_timeline(self, schema: str, blogger: str,
                               keyword: str) -> list[dict]:
        """某博主对某主题的月度命中数与每月代表作（最多 2 条）。

        返回按月升序的列表：month / hits / representatives。
        """
        kw_cond, params = _keyword_cond(keyword, NOTE_SEARCH_COLUMNS)
        filters, filter_params = _notes_filters('', blogger=blogger)
        where = ' and '.join([kw_cond, *filters, 'published_at is not null'])
        params.update(filter_params)
        counts = await self._query(
            f"""
            select to_char(published_at, 'YYYY-MM') as month, count(*) as hits
            from {schema}.notes where {where}
            group by month order by month
            """, params)
        reps = await self._query(
            f"""
            select month, id, title, published_at, summary from (
                select to_char(published_at, 'YYYY-MM') as month,
                       id, title, published_at,
                       {NOTE_SUMMARY.format(n=300)} as summary,
                       row_number() over (
                           partition by to_char(published_at, 'YYYY-MM')
                           order by published_at desc) as rn
                from {schema}.notes where {where}
            ) t where rn <= 2
            order by month, published_at desc
            """, params)
        by_month: dict[str, list[dict]] = {}
        for rep in reps:
            by_month.setdefault(rep.pop('month'), []).append(rep)
        return [{'month': row['month'], 'hits': row['hits'],
                 'representatives': by_month.get(row['month'], [])}
                for row in counts]

    async def list_speakers(self, schema: str, limit: int) -> list[dict]:
        """说话人名单及笔记数（游资/嘉宾维度）。"""
        return await self._query(
            f"""
            select speaker, count(*) as notes,
                   min(published_at) as first_at, max(published_at) as last_at
            from {schema}.notes
            where speaker is not null and speaker <> ''
            group by speaker order by notes desc limit :limit
            """,
            {'limit': limit},
        )

    async def search_by_speaker(self, schema: str, speaker: str,
                                keyword: str, limit: int,
                                offset: int = 0) -> dict:
        """按说话人找笔记，可再叠加关键词（相关度排序，offset 分页）。"""
        kw_cond, params = _keyword_cond(keyword, NOTE_SEARCH_COLUMNS)
        filters, filter_params = _notes_filters('', speaker=speaker)
        where = ' and '.join([kw_cond, *filters])
        params.update(filter_params)
        total = await self._count(
            f'select count(*) from {schema}.notes where {where}', params)
        relevance, rel_params = _relevance_expr(keyword)
        items = await self._query(
            f"""
            select id, title, blogger, speaker, published_at,
                   {NOTE_SUMMARY.format(n=500)} as summary,
                   ({relevance}) as relevance
            from {schema}.notes where {where}
            order by relevance desc, published_at desc nulls last
            limit :limit offset :offset
            """,
            {**params, **rel_params, 'limit': limit, 'offset': offset},
        )
        return {'total': total, 'offset': offset, 'limit': limit, 'items': items}

    async def topic_trend(self, schema: str, keyword: str, months: int) -> list[dict]:
        """关键词近 N 个月每月命中数（含零命中月份）。

        匹配标题/内容/得到大脑整理；不用 tags（九成标签只出现一次）。
        """
        kw_cond, params = _keyword_cond(
            keyword, ('title', 'content', 'getnote_summary'))
        return await self._query(
            f"""
            select to_char(m.month, 'YYYY-MM') as month,
                   count(n.id) as hits
            from generate_series(
                     date_trunc('month', now()) - (:months - 1) * interval '1 month',
                     date_trunc('month', now()),
                     interval '1 month') as m(month)
            left join {schema}.notes n
              on date_trunc('month', n.published_at) = m.month
             and ({kw_cond})
            group by m.month order by m.month
            """,
            {**params, 'months': months},
        )


    async def random_note(self, schema: str, blogger: str = '',
                          knowledge_base: str = '') -> dict | None:
        """随机抽一条笔记（摘要形态，不含转写全文）。"""
        filters, params = _notes_filters(
            '', blogger=blogger, knowledge_base=knowledge_base)
        where = ' and '.join(filters) if filters else 'true'
        rows = await self._query(
            f"""
            select id, title, blogger, speaker, knowledge_base, category,
                   published_at, {NOTE_SUMMARY.format(n=800)} as summary
            from {schema}.notes where {where}
            order by random() limit 1
            """, params)
        return rows[0] if rows else None

    async def blogger_activity(self, schema: str) -> list[dict]:
        """各博主活跃度：笔记数、起止日期、最近一条、月均更新。"""
        return await self._query(
            f"""
            select blogger, count(*) as notes,
                   min(published_at) as first_at,
                   max(published_at) as last_at,
                   round(count(*)::numeric / greatest(1,
                       (extract(year from max(published_at))
                        - extract(year from min(published_at))) * 12
                       + extract(month from max(published_at))
                       - extract(month from min(published_at)) + 1), 1)
                       as monthly_avg
            from {schema}.notes
            group by blogger order by notes desc
            """)

    async def blogger_latest(self, schema: str, blogger: str,
                             limit: int) -> list[dict]:
        """某博主最近 N 条笔记（日期/标题/观点/内容摘录原料）。"""
        filters, params = _notes_filters('', blogger=blogger)
        where = ' and '.join(filters) if filters else 'true'
        return await self._query(
            f"""
            select id, title, blogger, speaker, published_at,
                   nullif(core_view, '') as core_view,
                   {NOTE_SUMMARY.format(n=800)} as summary,
                   left(coalesce(content, ''), 2000) as content_excerpt_src
            from {schema}.notes where {where}
            order by published_at desc nulls last limit :limit
            """,
            {**params, 'limit': limit},
        )

    async def keyword_stats(self, keyword: str, schema: str) -> dict:
        """关键词命中统计（单域）：笔记按博主分布，商业域再加问答/案例/方法库总数。"""
        kw_cond, params = _keyword_cond(keyword, NOTE_SEARCH_COLUMNS)
        bloggers = await self._query(
            f"""
            select blogger, count(*) as hits from {schema}.notes
            where {kw_cond} group by blogger order by hits desc
            """, params)
        out: dict = {
            'notes': {
                'total': sum(row['hits'] for row in bloggers),
                'bloggers': bloggers,
            },
        }
        if schema == 'business':
            for name, table, columns in (
                    ('qa', 'business.qa',
                     ('core_question', 'core_view', 'action_advice')),
                    ('cases', 'business.cases', ('person_name', 'case_text')),
                    ('playbooks', 'business.playbooks',
                     ('name', 'core_view', 'method_steps', 'monetization'))):
                kw_cond, params = _keyword_cond(keyword, columns)
                out[name] = {'total': await self._count(
                    f'select count(*) from {table} where {kw_cond}', params)}
        return out


__all__ = ['NOTE_SEARCH_COLUMNS', 'NotesDao']
