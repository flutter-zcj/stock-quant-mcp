"""日志初始化（loguru）。

落地约定与 backend / zgis-seed-mcp 一致：控制台带颜色，文件落到
``logs/YYYY/MM/DD/{info,error}.log``；标准库 ``logging`` 由
``InterceptHandler`` 全量转发到 loguru，业务代码里的
``logging.getLogger('business_notes_mcp')`` 不用改。
可用 ``LOG_FILE_ENABLED=false`` 关文件日志，``LOG_LEVEL`` 调级别。

包含类：
InterceptHandler: 标准库 logging 记录转 loguru 的处理器

包含函数:
init_logging:     初始化 loguru 输出并接管标准库 logging

修改记录:
26-12-15    郑朝军          照 zgis-seed-mcp 日志约定精简接入
"""


from __future__ import annotations

import logging
import sys
from pathlib import Path

from loguru import logger

from business_notes_mcp.config import env_bool, env_str


_LOG_FORMAT = (
    '<green>{time:YYYY-MM-DD HH:mm:ss.SSS}</green> | '
    '<level>{level: <8}</level> | '
    '<cyan>{name}</cyan>:<cyan>{function}</cyan>:<cyan>{line}</cyan> - '
    '<level>{message}</level>\n'
)
_PROJECT_ROOT = Path(__file__).resolve().parents[3]


class InterceptHandler(logging.Handler):
    """标准库 logging 记录转 loguru。"""

    def emit(self, record: logging.LogRecord) -> None:
        """转发一条日志记录。

        参数:
            record (logging.LogRecord): 标准库日志记录。

        返回:
            None: 无返回值。
        """
        try:
            level = logger.level(record.levelname).name
        except ValueError:
            level = record.levelno
        frame, depth = logging.currentframe(), 2
        while frame and frame.f_code.co_filename == logging.__file__:
            frame = frame.f_back
            depth += 1
        logger.opt(depth=depth, exception=record.exc_info).log(level, record.getMessage())


def init_logging() -> None:
    """初始化 loguru 输出并接管标准库 logging。

    返回:
        None: 无返回值。
    """
    level = env_str('LOG_LEVEL', 'INFO').upper()
    logger.remove()
    logger.add(sys.stderr, level=level, format=_LOG_FORMAT)
    if env_bool('LOG_FILE_ENABLED', True):
        root = _PROJECT_ROOT if (_PROJECT_ROOT / 'pyproject.toml').is_file() else Path.cwd()
        base = root / env_str('LOG_FILE_BASE_DIR', 'logs')
        file_format = '{time:YYYY-MM-DD HH:mm:ss.SSS} | {level: <8} | {name}:{function}:{line} - {message}\n'
        logger.add(
            base / '{time:YYYY}' / '{time:MM}' / '{time:DD}' / 'info.log',
            level='INFO', format=file_format, encoding='utf-8',
            filter=lambda record: record['level'].no < 30,
        )
        logger.add(
            base / '{time:YYYY}' / '{time:MM}' / '{time:DD}' / 'error.log',
            level='WARNING', format=file_format, encoding='utf-8',
        )
    logging.basicConfig(handlers=[InterceptHandler()], level=0, force=True)


__all__ = ['InterceptHandler', 'init_logging']
