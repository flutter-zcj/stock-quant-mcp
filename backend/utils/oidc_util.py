"""OAuth2/OIDC 协议辅助工具（最小实现）。

身份中心（`module_identity`）已从本项目移除，但异常处理与重定向逻辑仍需要
少量协议辅助能力，这里保留 `OidcUtil` 的同名方法，只实现与协议无关的通用处理：
错误描述兜底、错误文案本地化、URL 查询参数改写。
"""

from collections.abc import Iterable, Sequence
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

# OAuth2 标准错误码的中文文案
_ERROR_MESSAGES: dict[str, str] = {
    'invalid_request': '请求参数缺失或非法',
    'invalid_client': '客户端认证失败',
    'invalid_grant': '授权凭据无效或已过期',
    'unauthorized_client': '客户端无权使用该授权方式',
    'unsupported_grant_type': '不支持的授权类型',
    'unsupported_response_type': '不支持的响应类型',
    'invalid_scope': '请求的授权范围无效',
    'access_denied': '用户或授权服务器拒绝了请求',
    'server_error': '授权服务器内部错误',
    'temporarily_unavailable': '授权服务器暂时不可用',
    'login_required': '需要重新登录',
    'consent_required': '需要用户授权确认',
    'interaction_required': '需要用户交互',
}


class OidcUtil:
    """
    OIDC 协议辅助工具
    """

    @staticmethod
    def protocol_error_description(error: str | None, error_description: str | None = None) -> str:
        """
        生成协议错误描述

        :param error: OAuth2 错误码
        :param error_description: 原始错误描述
        :return: 错误描述文本
        """
        if error_description:
            return error_description
        if error and error in _ERROR_MESSAGES:
            return _ERROR_MESSAGES[error]
        return '授权请求处理失败'

    @staticmethod
    def localized_oauth_message(error: str | None, error_description: str | None = None) -> str:
        """
        生成本地化的错误提示

        :param error: OAuth2 错误码
        :param error_description: 原始错误描述
        :return: 中文提示文本
        """
        message = _ERROR_MESSAGES.get(error or '', '授权失败')
        if error_description:
            return f'{message}：{error_description}'
        return message

    @staticmethod
    def replace_query_parameters(
        uri: str,
        params: Iterable[tuple[str, str]] | None = None,
        remove_names: Sequence[str] | set[str] | frozenset[str] | None = None,
        *,
        fragment: str | None = None,
        doseq: bool = True,
    ) -> str:
        """
        改写 URL 的查询参数

        先移除 `remove_names` 中声明的同名参数，再追加 `params` 中的键值对。

        :param uri: 原始地址
        :param params: 需要追加的查询参数
        :param remove_names: 需要移除的参数名
        :param fragment: 指定时替换 URL 片段（fragment）
        :param doseq: 是否允许同名参数重复出现
        :return: 改写后的地址
        """
        if not uri:
            return ''
        split_result = urlsplit(uri)
        removed = set(remove_names or ())
        query_items = [(key, value) for key, value in parse_qsl(split_result.query, keep_blank_values=True) if key not in removed]
        query_items.extend(params or [])
        new_query = urlencode(query_items, doseq=doseq)
        new_fragment = split_result.fragment if fragment is None else fragment
        return urlunsplit((split_result.scheme, split_result.netloc, split_result.path, new_query, new_fragment))
