"""配置解析测试：对齐 backend/.env.dev 的 DB_SOURCES 写法。

修改记录:
26-12-15    郑朝军          照 zgis-seed-mcp 结构重构时新增
"""


import os

from stock_quant_mcp.config import DataSource, load_settings, parse_sources


SOURCES_JSON = """{
  "primary": {
    "db_type": "postgresql",
    "db_host": "db.example.supabase.co",
    "db_port": 5432,
    "db_username": "postgres",
    "db_password": "p@ss word",
    "db_database": "postgres",
    "db_schema": "zgis"
  }
}"""


def test_parse_sources_plain_json() -> None:
    """标准 JSON 可直接解析。"""
    data = parse_sources(SOURCES_JSON)
    assert 'primary' in data
    assert data['primary']['db_port'] == 5432


def test_parse_sources_single_quoted() -> None:
    """.env 里用单引号包裹整个 JSON 时也能解析。"""
    data = parse_sources("'" + SOURCES_JSON + "'")
    assert data['primary']['db_username'] == 'postgres'


def test_parse_sources_invalid_returns_empty() -> None:
    """非法内容返回空字典而不是抛异常。"""
    assert parse_sources('not-a-json') == {}
    assert parse_sources('') == {}


def test_datasource_from_dict_and_url() -> None:
    """DB_SOURCES 节点 → DataSource，异步连接串与脱敏正确。"""
    source = DataSource.from_dict('primary', parse_sources(SOURCES_JSON)['primary'])
    assert source.is_postgres
    assert source.host == 'db.example.supabase.co'
    assert source.url.startswith('postgresql+asyncpg://postgres:')
    assert 'p%40ss+word' in source.url
    assert 'p@ss' not in source.safe_url
    assert '******' in source.safe_url


def test_load_settings_defaults(monkeypatch) -> None:
    """默认监听 127.0.0.1:9101；跨模式查询不沿用 db_schema。"""
    monkeypatch.setenv('DB_SOURCES', SOURCES_JSON)
    monkeypatch.delenv('MCP_HOST', raising=False)
    monkeypatch.delenv('MCP_PORT', raising=False)
    settings = load_settings()
    assert settings.host == '127.0.0.1'
    assert settings.port == 9101
    assert settings.path == '/mcp'
    assert settings.source.database == 'postgres'
    assert settings.source.effective_search_path == ''
    assert settings.app.mcp_name == 'stock-quant-notes'
