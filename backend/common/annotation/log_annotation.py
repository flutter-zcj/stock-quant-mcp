"""轻量操作日志装饰器（不落库版本）。

本服务不启用 RuoYi 的操作日志体系（`sys_oper_log` / `sys_logininfor` 与 Redis
日志流均已移除）。为保持既有控制器的装饰器写法不变，这里保留 `Log` 及其字段
根节点的同名 API，但只做函数透传，不采集请求/响应载荷，也不写数据库。
"""

import inspect
from collections.abc import Callable
from enum import Enum
from functools import wraps
from typing import Any, Literal, TypeVar

from common.enums import BusinessType

R = TypeVar('R')


class _LogFieldRoot(str, Enum):
    """
    日志字段路径根节点
    """

    def field(self, *parts: str) -> str:
        """
        生成字段路径

        :param parts: 后续字段路径片段
        :return: 完整字段路径
        """
        return '.'.join((self.value, *parts)) if parts else self.value


class RequestLogFieldRoot(_LogFieldRoot):
    """
    请求日志字段路径支持的根节点（保留以兼容旧调用）
    """

    PATH_PARAMS = 'path_params'
    QUERY_PARAMS = 'query_params'
    JSON_BODY = 'json_body'
    FORM_DATA = 'form_data'
    FILES = 'files'
    RAW_BODY = 'raw_body'


class ResponseLogFieldRoot(_LogFieldRoot):
    """
    响应日志字段路径推荐的根节点（保留以兼容旧调用）
    """

    CODE = 'code'
    MSG = 'msg'
    DATA = 'data'
    ROWS = 'rows'
    SUCCESS = 'success'
    TIME = 'time'


class Log:  # noqa: PLR0903
    """
    操作日志装饰器（透传实现）

    所有参数仅为兼容原有调用点而保留，不会产生任何日志写入行为。
    """

    def __init__(  # noqa: PLR0913
        self,
        title: str = '',
        business_type: BusinessType | None = None,
        log_type: Literal['login', 'operation'] | None = 'operation',
        request_log_mode: Literal['full', 'none', 'summary', 'include', 'exclude'] = 'full',
        response_log_mode: Literal['full', 'none', 'summary', 'include', 'exclude'] = 'full',
        request_include_fields: tuple[str, ...] | None = None,
        response_include_fields: tuple[str, ...] | None = None,
        request_exclude_fields: tuple[str, ...] | None = None,
        response_exclude_fields: tuple[str, ...] | None = None,
    ) -> None:
        """
        初始化装饰器

        :param title: 模块标题
        :param business_type: 业务类型
        :param log_type: 日志类型
        :param request_log_mode: 请求日志模式
        :param response_log_mode: 响应日志模式
        :param request_include_fields: 请求日志白名单字段
        :param response_include_fields: 响应日志白名单字段
        :param request_exclude_fields: 请求日志排除字段
        :param response_exclude_fields: 响应日志排除字段
        """
        self.title = title
        self.business_type = business_type
        self.log_type = log_type
        self.request_log_mode = request_log_mode
        self.response_log_mode = response_log_mode
        self.request_include_fields = request_include_fields
        self.response_include_fields = response_include_fields
        self.request_exclude_fields = request_exclude_fields
        self.response_exclude_fields = response_exclude_fields

    def __call__(self, func: Callable[..., Any]) -> Callable[..., Any]:
        """
        装饰目标函数

        :param func: 被装饰函数
        :return: 透传包装后的函数
        """
        if inspect.iscoroutinefunction(func):

            @wraps(func)
            async def async_wrapper(*args: Any, **kwargs: Any) -> Any:
                """
                异步函数透传

                :param args: 位置参数
                :param kwargs: 关键字参数
                :return: 原函数返回值
                """
                return await func(*args, **kwargs)

            return async_wrapper

        @wraps(func)
        def sync_wrapper(*args: Any, **kwargs: Any) -> Any:
            """
            同步函数透传

            :param args: 位置参数
            :param kwargs: 关键字参数
            :return: 原函数返回值
            """
            return func(*args, **kwargs)

        return sync_wrapper
