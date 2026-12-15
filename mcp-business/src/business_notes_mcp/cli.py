"""命令行入口。

示例::

    python -m business_notes_mcp --transport http --host 127.0.0.1 --port 9102 --path /mcp
    python -m business_notes_mcp --db-url 'postgresql+asyncpg://user:pwd@host:5432/db'
    python -m business_notes_mcp --transport stdio

启动即初始化 loguru：控制台带颜色，文件落到 ``logs/YYYY/MM/DD/{info,error}.log``。
时区按 ``APP_TIMEZONE`` 切换，保证日志时间戳与业务日期一致。

包含函数:
build_parser:    构造命令行参数解析器
main:            命令行主函数

修改记录:
26-12-15    郑朝军          照 zgis-seed-mcp 结构重构
"""


from __future__ import annotations

import argparse
import os
import sys

from loguru import logger

from business_notes_mcp.config import AppSettings, DataSource, Settings, apply_timezone, load_settings
from business_notes_mcp.server import build_server
from business_notes_mcp.utils.log_util import init_logging


def build_parser() -> argparse.ArgumentParser:
    """构造参数解析器。

    返回:
        argparse.ArgumentParser: 解析器。
    """
    parser = argparse.ArgumentParser(prog='business-notes-mcp', description='stock-quant 笔记查询 MCP 服务')
    parser.add_argument(
        '-V',
        '--version',
        action='version',
        version=f'business-notes-mcp {AppSettings.from_env().version}',
        help='显示版本号后退出',
    )
    parser.add_argument(
        '--transport',
        choices=['http', 'sse', 'stdio'],
        help='传输方式，默认取 MCP_TRANSPORT 或 http',
    )
    parser.add_argument('--host', help='监听地址，默认 127.0.0.1（MCP_HOST）')
    parser.add_argument('--port', type=int, help='监听端口，默认 9102（MCP_PORT）')
    parser.add_argument('--path', help='HTTP 路径，默认 /mcp')
    parser.add_argument('--db-url', help='数据库连接串（覆盖 DB_SOURCES，便于临时切换）')
    parser.add_argument('--no-banner', action='store_true', help='关闭启动横幅')
    return parser


def _bind_core_logger() -> None:
    """把 loguru 注入共享内核 ``zgis-data-core``，让其内部日志也走同一套输出。

    返回:
        None: 无返回值。
    """
    try:
        from zgis_data_core.logging import set_logger
    except ImportError:  # pragma: no cover - 内核缺失时保持默认 logging
        return
    set_logger(logger)


def _log_startup(settings: Settings) -> None:
    """输出启动参数（密码脱敏），便于事后从日志还原运行环境。

    参数:
        settings (Settings): 运行配置。

    返回:
        None: 无返回值。
    """
    transport = settings.transport or 'http'
    logger.info(
        '[启动] 服务={} 环境={} 版本={}',
        settings.app.name,
        settings.app.env,
        settings.app.version,
    )
    logger.info('[启动] transport={} 时区={} pid={}', transport, settings.app.timezone, os.getpid())
    if transport == 'stdio':
        logger.info('[启动] 传输=stdio（不监听端口）')
    else:
        logger.info('[启动] 监听={}:{} 路径={}', settings.host, settings.port, settings.path)
    logger.info(
        '[启动] 数据源={} 类型={} 地址={}',
        settings.source.name,
        settings.source.db_type,
        settings.source.safe_url,
    )


def main(argv: list[str] | None = None) -> int:
    """命令行主函数。

    参数:
        argv (list[str] | None): 参数列表，缺省取 ``sys.argv[1:]``。

    返回:
        int: 退出码，正常启动并退出时为 0。
    """
    args = build_parser().parse_args(argv)
    settings = load_settings(host=args.host, port=args.port, path=args.path,
                             transport=args.transport)
    tz_applied = apply_timezone(settings.app.timezone)
    init_logging()
    _bind_core_logger()
    if not tz_applied:
        logger.warning('[启动] 时区 {} 不可用（系统缺时区数据或名称非法），沿用系统默认',
                       settings.app.timezone)
    if args.db_url:
        settings.source = DataSource.from_url(args.db_url)
    if not settings.source.database:
        message = '未配置数据库：请设置 DB_SOURCES（参考 .env.example）或使用 --db-url'
        logger.error('[启动] {}', message)
        print(message, file=sys.stderr)

    _log_startup(settings)
    server = build_server(settings)
    transport = settings.transport or 'http'
    kwargs = {} if transport == 'stdio' else {
        'host': settings.host, 'port': settings.port, 'path': settings.path}
    try:
        server.run(transport=transport, show_banner=not args.no_banner, **kwargs)
    except KeyboardInterrupt:
        logger.info('[退出] 收到中断信号，服务停止')
    except Exception:
        logger.exception('[退出] 服务异常终止')
        raise
    else:
        logger.info('[退出] 服务正常结束')
    return 0


if __name__ == '__main__':  # pragma: no cover
    raise SystemExit(main())
