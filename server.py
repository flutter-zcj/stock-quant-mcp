"""stock-quant 笔记查询 MCP 服务（独立工程）。

通过 streamable-http 暴露工具，查询 Supabase stock-quant 项目中
stock / business 两个模式的笔记数据，供 ai-chat-assistant-dhcy 智能体调用。
数据库连接信息复用 ~/.ai-chat-backend-env 中的 DB_SOURCES，不在代码里写密码。
"""
import json
import os
import re

import psycopg2
from psycopg2.extras import RealDictCursor
from mcp.server.fastmcp import FastMCP

mcp = FastMCP("stock-quant-notes", host=os.environ.get("MCP_HOST", "127.0.0.1"),
              port=int(os.environ.get("MCP_PORT", "9101")))


def _conn():
    # 优先环境变量（Docker 部署用），没有再读云电脑本地配置文件
    if os.environ.get("DB_HOST"):
        return psycopg2.connect(
            host=os.environ["DB_HOST"], port=int(os.environ.get("DB_PORT", "5432")),
            user=os.environ.get("DB_USER", "postgres"),
            password=os.environ.get("DB_PASSWORD", ""),
            dbname=os.environ.get("DB_NAME", "postgres"), sslmode="require",
        )
    s = open("/home/hatch/.ai-chat-backend-env").read()
    c = json.loads(re.search(r"DB_SOURCES='?(\{.*\})'?", s, re.S).group(1))["primary"]
    return psycopg2.connect(
        host=c["db_host"], port=c["db_port"], user=c["db_username"],
        password=c["db_password"], dbname=c["db_database"], sslmode="require",
    )


def _search(schema: str, keyword: str, limit: int, blogger: str = "") -> list[dict]:
    limit = max(1, min(limit, 50))
    sql = f"""
        select id, title, blogger, category, published_at,
               left(coalesce(core_view, content, ''), 500) as summary
        from {schema}.notes
        where (title ilike %s or content ilike %s or core_view ilike %s)
          and (%s = '' or blogger ilike %s)
        order by published_at desc nulls last
        limit %s
    """
    pat = f"%{keyword}%"
    with _conn() as conn, conn.cursor(cursor_factory=RealDictCursor) as cur:
        cur.execute(sql, (pat, pat, pat, blogger, f"%{blogger}%", limit))
        rows = cur.fetchall()
    for r in rows:
        if r.get("published_at"):
            r["published_at"] = str(r["published_at"])
    return rows


@mcp.tool()
def search_stock_notes(keyword: str, limit: int = 10, blogger: str = "") -> list[dict]:
    """按关键词搜索股票笔记（stock.notes，3578 条），返回标题、博主、分类和核心观点摘要。blogger 可选，填博主名如「野人」「启航」只搜该博主。"""
    return _search("stock", keyword, limit, blogger)


@mcp.tool()
def search_business_notes(keyword: str, limit: int = 10, blogger: str = "") -> list[dict]:
    """按关键词搜索商业笔记（business.notes，4890 条），返回标题、博主、分类和核心观点摘要。blogger 可选，填博主名只搜该博主。"""
    return _search("business", keyword, limit, blogger)


@mcp.tool()
def get_note(schema: str, note_id: int) -> dict:
    """按 id 取一条笔记全文。schema 只能是 stock 或 business。"""
    if schema not in ("stock", "business"):
        return {"error": "schema 只能是 stock 或 business"}
    with _conn() as conn, conn.cursor(cursor_factory=RealDictCursor) as cur:
        cur.execute(f"select * from {schema}.notes where id=%s", (note_id,))
        row = cur.fetchone()
    if not row:
        return {"error": f"{schema}.notes 里没有 id={note_id}"}
    for k, v in row.items():
        if v is not None and not isinstance(v, (str, int, float, bool)):
            row[k] = str(v)
    return row


@mcp.tool()
def list_bloggers(schema: str = "stock") -> list[dict]:
    """列出博主及其笔记数。schema 只能是 stock 或 business。"""
    if schema not in ("stock", "business"):
        return [{"error": "schema 只能是 stock 或 business"}]
    with _conn() as conn, conn.cursor(cursor_factory=RealDictCursor) as cur:
        cur.execute(
            f"select blogger, count(*) as notes from {schema}.notes group by blogger order by notes desc"
        )
        return cur.fetchall()


@mcp.tool()
def db_stats() -> dict:
    """返回 stock / business / zgis 三个模式的表和行数概览。"""
    out = {}
    with _conn() as conn, conn.cursor() as cur:
        for sch in ("stock", "business", "zgis"):
            cur.execute(
                "select table_name from information_schema.tables where table_schema=%s order by 1",
                (sch,),
            )
            tables = {}
            for (t,) in cur.fetchall():
                cur.execute(f'select count(*) from {sch}."{t}"')
                tables[t] = cur.fetchone()[0]
            out[sch] = tables
    return out



# ---- 通用定位与只读查询（23 张表都能查）----
ALLOWED_SCHEMAS = ("stock", "business", "zgis")
MASK_COLUMNS = {"api_key"}


def _check_table(schema: str, table: str) -> list[str] | None:
    """校验表存在，返回字段名列表；不存在返回 None。"""
    if schema not in ALLOWED_SCHEMAS:
        return None
    with _conn() as conn, conn.cursor() as cur:
        cur.execute(
            "select column_name from information_schema.columns "
            "where table_schema=%s and table_name=%s order by ordinal_position",
            (schema, table),
        )
        cols = [r[0] for r in cur.fetchall()]
    return cols or None


@mcp.tool()
def list_tables() -> dict:
    """先定位：列出 stock/business/zgis 三个模式下所有表及行数。查数据前先用它确认查哪张表。"""
    return db_stats()


@mcp.tool()
def describe_table(schema: str, table: str) -> dict:
    """看某张表的字段名和类型。schema 只能是 stock/business/zgis。"""
    if schema not in ALLOWED_SCHEMAS:
        return {"error": "schema 只能是 stock/business/zgis"}
    with _conn() as conn, conn.cursor(cursor_factory=RealDictCursor) as cur:
        cur.execute(
            "select column_name, data_type from information_schema.columns "
            "where table_schema=%s and table_name=%s order by ordinal_position",
            (schema, table),
        )
        cols = cur.fetchall()
    if not cols:
        return {"error": f"{schema}.{table} 不存在，先用 list_tables 定位"}
    return {"schema": schema, "table": table, "columns": cols}


@mcp.tool()
def query_table(schema: str, table: str, keyword: str = "", column: str = "",
                limit: int = 20) -> list[dict]:
    """只读查任意一张表。keyword 在文本字段里模糊匹配；column 指定只匹配该字段（先用 describe_table 看字段）。长文本截断到 500 字，api_key 等敏感字段打码。"""
    cols = _check_table(schema, table)
    if not cols:
        return [{"error": f"{schema}.{table} 不存在，先用 list_tables 定位"}]
    limit = max(1, min(limit, 100))
    sel = ", ".join(
        f"'***' as \"{c}\"" if c in MASK_COLUMNS else f'left("{c}"::text, 500) as "{c}"'
        for c in cols
    )
    where, params = "", []
    if keyword:
        if column:
            if column not in cols:
                return [{"error": f"字段 {column} 不在 {schema}.{table} 里，先用 describe_table 看字段"}]
            where = f'where "{column}"::text ilike %s'
            params = [f"%{keyword}%"]
        else:
            where = "where " + " or ".join(f'"{c}"::text ilike %s' for c in cols)
            params = [f"%{keyword}%"] * len(cols)
    sql = f'select {sel} from {schema}."{table}" {where} limit %s'
    with _conn() as conn, conn.cursor(cursor_factory=RealDictCursor) as cur:
        cur.execute(sql, params + [limit])
        return cur.fetchall()

if __name__ == "__main__":
    mcp.run(transport="streamable-http")
