"""运行配置。

字段命名与 ``backend/.env.dev`` / ``zgis-seed-mcp`` 完全对齐：

- 数据库：``DB_DEFAULT_SOURCE`` + ``DB_SOURCES``（JSON，节点字段 db_host / db_port /
  db_username / db_password / db_database / db_search_path 等）
- MCP 自身的监听参数用 ``MCP_*``（默认 127.0.0.1:9102，路径 /mcp）
- 应用标识用 ``APP_*`` 精简子集：``APP_ENV`` / ``APP_NAME`` / ``APP_VERSION`` /
  ``APP_TIMEZONE``

本地便利回退：环境变量里没有 ``DB_SOURCES`` 时，尝试读 ``~/.ai-chat-backend-env``
里的 ``DB_SOURCES``（云电脑本地与 backend 共用一份配置，免得重复填密码）。
Docker / 服务器部署请用环境变量或挂载的 ``.env`` 提供 ``DB_SOURCES``，
不要依赖这个回退。

包含类：
AppSettings:
    应用标识，含环境、服务名、版本与业务时区。
DataSource:
    单个数据源配置，负责拼装 SQLAlchemy 异步连接串。
Settings:
    运行配置，含应用标识、数据源与监听参数。

包含函数:
parse_sources:    解析 DB_SOURCES 配置文本
load_settings:    从环境变量组装配置
apply_timezone:   把进程时区切到 APP_TIMEZONE
env_str/env_int/env_bool: 环境变量读取助手

修改记录:
26-12-15    郑朝军          照 zgis-seed-mcp 结构重构，配置与 backend 对齐
"""


from __future__ import annotations

import ast
import json
import os
import re
import time
from dataclasses import dataclass, field
from functools import lru_cache
from pathlib import Path
from typing import Any
from urllib.parse import quote_plus

from sqlalchemy.engine.url import make_url


def _load_dotenv() -> None:
    """加载环境文件。

    查找顺序（命中即止）：当前工作目录 → 工程根目录；每个目录内先 ``.env``
    再 ``.env.{APP_ENV}``。``override=False``：真实环境变量优先，
    容器 environment 段不被文件覆盖。

    返回:
        None: 无返回值。
    """
    try:
        from dotenv import load_dotenv
    except ImportError:  # pragma: no cover - 未安装时忽略
        return
    env = (os.getenv('APP_ENV') or 'dev').strip().lower() or 'dev'
    for root in (Path.cwd(), Path(__file__).resolve().parents[2]):
        for name in ('.env', f'.env.{env}'):
            path = root / name
            if path.is_file():
                load_dotenv(path, override=False)
                return


_load_dotenv()


def env_str(key: str, default: str = '') -> str:
    """读取环境变量并去空白。

    参数:
        key (str): 变量名。
        default (str): 缺省值。

    返回:
        str: 去空白后的变量值。
    """
    return (os.getenv(key) or default).strip()


def env_int(key: str, default: int) -> int:
    """读取整型环境变量。

    参数:
        key (str): 变量名。
        default (int): 缺省值。

    返回:
        int: 解析结果；非法时返回缺省值。
    """
    try:
        return int(env_str(key) or default)
    except ValueError:
        return default


def env_bool(key: str, default: bool) -> bool:
    """读取布尔型环境变量。

    参数:
        key (str): 变量名。
        default (bool): 缺省值。

    返回:
        bool: 解析结果；取值 1/true/yes/on 视为 True。
    """
    raw = env_str(key)
    if not raw:
        return default
    return raw.lower() in ('1', 'true', 'yes', 'on')


def _strip_quotes(raw: str) -> str:
    """去掉 .env 中包裹整个值的单/双引号。

    参数:
        raw (str): 原始值。

    返回:
        str: 去引号后的文本。
    """
    text = (raw or '').strip()
    if len(text) >= 2 and text[0] == text[-1] and text[0] in ('"', "'"):
        return text[1:-1]
    return text


def _mask_url_password(url: str, password: str) -> str:
    """把连接串里的密码替换为 ``******``，用于日志输出。

    参数:
        url (str): 原始连接串。
        password (str): 原始密码。

    返回:
        str: 脱敏后的连接串。
    """
    if not url or not password:
        return url
    return url.replace(f':{quote_plus(password)}@', ':******@')


def parse_sources(raw: str) -> dict[str, dict]:
    """解析 ``DB_SOURCES``。

    先按标准 JSON 解析；失败时退回 Python 字面量解析，
    兼容 .env 里用单引号包裹的写法。

    参数:
        raw (str): 原始配置文本。

    返回:
        dict[str, dict]: 数据源字典；无法解析时返回空字典。
    """
    text = _strip_quotes(raw)
    if not text:
        return {}
    try:
        data = json.loads(text)
    except (TypeError, ValueError):
        try:
            data = ast.literal_eval(text)
        except (SyntaxError, ValueError):
            return {}
    return data if isinstance(data, dict) else {}


def _fallback_sources_text() -> str:
    """本地便利回退：从 ``~/.ai-chat-backend-env`` 里取 ``DB_SOURCES`` 文本。

    云电脑本地与 backend 共用一份数据源配置时免得重复填；文件不存在或
    没有该变量时返回空串。Docker 部署请用环境变量，不要依赖此回退。

    返回:
        str: DB_SOURCES 原始文本，取不到时为空串。
    """
    path = Path.home() / '.ai-chat-backend-env'
    try:
        text = path.read_text(encoding='utf-8')
    except OSError:
        return ''
    match = re.search(r"DB_SOURCES='?(\{.*\})'?", text, re.S)
    return match.group(1) if match else ''


@dataclass
class DataSource:
    """单个数据源配置（对应 DB_SOURCES 里的一个节点）。"""

    name: str = 'primary'
    db_type: str = 'postgresql'
    host: str = '127.0.0.1'
    port: int = 5432
    username: str = ''
    password: str = ''
    database: str = ''
    echo: bool = False
    pool_size: int = 5
    max_overflow: int = 10
    pool_recycle: int = 3600
    pool_timeout: int = 30
    connect_timeout: int = 10
    search_path: str = ''
    schema: str = ''
    ssl: bool = True

    @classmethod
    def from_dict(cls, name: str, data: dict) -> 'DataSource':
        """从 DB_SOURCES 的节点构造。

        参数:
            name (str): 数据源名称。
            data (dict): 节点配置，键名与 backend 的 db_* 对齐。

        返回:
            DataSource: 数据源对象。
        """
        return cls(
            name=name,
            db_type=str(data.get('db_type') or 'postgresql').lower(),
            host=str(data.get('db_host') or '127.0.0.1'),
            port=int(data.get('db_port') or 5432),
            username=str(data.get('db_username') or ''),
            password=str(data.get('db_password') or ''),
            database=str(data.get('db_database') or ''),
            echo=bool(data.get('db_echo') or False),
            pool_size=int(data.get('db_pool_size') or 5),
            max_overflow=int(data.get('db_max_overflow') or 10),
            pool_recycle=int(data.get('db_pool_recycle') or 3600),
            pool_timeout=int(data.get('db_pool_timeout') or 30),
            connect_timeout=int(data.get('db_connect_timeout') or 10),
            search_path=str(data.get('db_search_path') or ''),
            schema=str(data.get('db_schema') or ''),
            ssl=bool(data.get('db_ssl', True)),
        )

    @classmethod
    def from_url(cls, url: str) -> 'DataSource':
        """从连接串构造（``--db-url`` 临时切换用）。

        参数:
            url (str): SQLAlchemy 连接串。

        返回:
            DataSource: 数据源对象。
        """
        if not url:
            return cls()
        parsed = make_url(url)
        is_pg = parsed.drivername.startswith(('postgresql', 'postgres'))
        return cls(
            name='url',
            db_type='postgresql' if is_pg else 'mysql',
            host=parsed.host or '127.0.0.1',
            port=parsed.port or (5432 if is_pg else 3306),
            username=parsed.username or '',
            password=parsed.password or '',
            database=parsed.database or '',
            schema=parsed.query.get('schema', '') if parsed.query else '',
        )

    @property
    def is_postgres(self) -> bool:
        """是否 PostgreSQL。

        返回:
            bool: 是否 PostgreSQL。
        """
        return self.db_type.startswith('postgres')

    @property
    def url(self) -> str:
        """SQLAlchemy 异步连接串。

        返回:
            str: 形如 ``postgresql+asyncpg://user:pwd@host:5432/db`` 的连接串。
        """
        driver = 'postgresql+asyncpg' if self.is_postgres else 'mysql+asyncmy'
        auth = quote_plus(self.username)
        if self.password:
            auth += ':' + quote_plus(self.password)
        if auth:
            auth += '@'
        return f'{driver}://{auth}{self.host}:{self.port}/{self.database}'

    @property
    def safe_url(self) -> str:
        """脱敏后的连接串（密码替换为 ``******``），用于日志输出。

        返回:
            str: 脱敏连接串。
        """
        return _mask_url_password(self.url, self.password)

    @property
    def effective_search_path(self) -> str:
        """PostgreSQL search_path：优先 db_schema，其次 db_search_path。

        本工程跨 stock/business/zgis 三个模式查询，SQL 里都写全限定名，
        search_path 可不设（留空即不下发）。

        返回:
            str: search_path 文本，空串表示不设置。
        """
        return (self.schema or self.search_path or '').strip()


@lru_cache(maxsize=1)
def _package_version() -> str:
    """取安装包版本，``pyproject.toml`` 为唯一来源。

    返回:
        str: 版本号；未安装（源码直接跑）时返回 ``0.0.0``。
    """
    try:
        from importlib.metadata import PackageNotFoundError, version
    except ImportError:  # pragma: no cover - 仅兼容极老解释器
        return '0.0.0'
    try:
        return version('business-notes-mcp')
    except PackageNotFoundError:
        return '0.0.0'


@dataclass
class AppSettings:
    """应用标识（对应 ``APP_*`` 环境变量）。

    ``mcp_name`` 是 MCP 协议里的服务名，客户端据此给工具加前缀，
    默认固定 ``business-notes``，与重构前一致，避免已接入的客户端找不到工具。
    """

    env: str = 'dev'
    name: str = 'business-notes-mcp'
    version: str = ''
    timezone: str = 'Asia/Shanghai'
    mcp_name: str = 'business-notes'

    @classmethod
    def from_env(cls) -> 'AppSettings':
        """从环境变量装配应用标识。

        返回:
            AppSettings: 应用标识对象。
        """
        return cls(
            env=env_str('APP_ENV', 'dev').lower(),
            name=env_str('APP_NAME', 'business-notes-mcp'),
            version=env_str('APP_VERSION') or _package_version(),
            timezone=env_str('APP_TIMEZONE', 'Asia/Shanghai'),
            mcp_name=env_str('MCP_SERVER_NAME', 'business-notes'),
        )


def apply_timezone(tz: str) -> bool:
    """把进程时区切到指定 IANA 时区。

    参数:
        tz (str): IANA 时区名，如 ``Asia/Shanghai``。

    返回:
        bool: 是否生效；名称为空、非法或系统缺时区数据时返回 False。
    """
    name = (tz or '').strip()
    if not name:
        return False
    try:
        from zoneinfo import ZoneInfo

        ZoneInfo(name)
    except Exception:  # noqa: BLE001 - 时区数据缺失/名称非法都退回系统默认
        return False
    os.environ['TZ'] = name
    if hasattr(time, 'tzset'):
        time.tzset()
    return True


@dataclass
class Settings:
    """运行配置。"""

    app: AppSettings = field(default_factory=AppSettings)
    source: DataSource = field(default_factory=DataSource)
    host: str = '127.0.0.1'
    port: int = 9102
    # 业务域：stock 只查股票库，business 只查商业库，一个 MCP 只连一个库
    domain: str = 'business'
    path: str = '/mcp'
    transport: str = 'http'


def load_settings(**overrides: Any) -> Settings:
    """从环境变量组装配置（入参优先）。

    数据源取 ``DB_SOURCES`` 中 ``DB_DEFAULT_SOURCE`` 指定的节点；
    环境变量里没有 ``DB_SOURCES`` 时回退读 ``~/.ai-chat-backend-env``
    （本地便利，见模块头说明）。

    参数:
        overrides (Any): 显式覆盖项，键为 Settings 字段名；None 与空串视为不覆盖。

    返回:
        Settings: 配置对象。
    """
    sources = parse_sources(env_str('DB_SOURCES')) or parse_sources(_fallback_sources_text())
    default_name = env_str('DB_DEFAULT_SOURCE', 'primary') or 'primary'
    if sources:
        raw = sources.get(default_name) or next(iter(sources.values()))
        source = DataSource.from_dict(default_name, raw)
        # 本工程跨 stock/business/zgis 查询且 SQL 写全限定名，不沿用
        # backend 配置里的 db_schema/search_path（如 zgis），避免误导排查
        source.schema = ''
        source.search_path = ''
    else:
        source = DataSource()

    settings = Settings(
        app=AppSettings.from_env(),
        source=source,
        host=env_str('MCP_HOST', '127.0.0.1'),
        port=env_int('MCP_PORT', 9102),
        path=env_str('MCP_PATH', '/mcp'),
        transport=env_str('MCP_TRANSPORT', 'http'),
        domain='business',
    )
    if not env_str('MCP_SERVER_NAME'):
        settings.app.mcp_name = f'{settings.domain}-notes'
    for key, value in overrides.items():
        if value not in (None, ''):
            setattr(settings, key, value)
    if not env_str('MCP_SERVER_NAME'):
        settings.app.mcp_name = f'{settings.domain}-notes'
    return settings


__all__ = [
    'AppSettings',
    'DataSource',
    'Settings',
    'apply_timezone',
    'env_bool',
    'env_int',
    'env_str',
    'load_settings',
    'parse_sources',
]
