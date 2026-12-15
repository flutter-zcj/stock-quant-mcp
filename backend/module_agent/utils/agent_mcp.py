"""MCP 服务器连接工具。

解析 cx_agt_mcpserver.config 的 JSON 配置，转换为 agno MCPTools 可用参数，
并支持连接服务器探测工具列表。

包含类:
AgentMcpUtil:        MCP 服务器连接工具
    parse_config:    解析 MCP 连接配置
    build_kwargs:    构造 MCPTools 初始化参数
    list_tools:      连接 MCP 服务器并列出工具

修改记录:
26-12-08    郑朝军          按编码规范整理注释与格式
"""


import json
from collections.abc import Callable
from typing import Any

from utils.log_util import logger


class AgentMcpUtil:
    '''MCP 服务器连接工具

    解析 `cx_agt_mcpserver.config` 的 JSON 配置，转换为 agno MCPTools 可用的参数：
    * HTTP 类：`{"url": "...", "transport": "streamable-http" | "sse", "headers": {...}}`
    * 本地进程：`{"command": "npx", "args": [...], "env": {...}}`
    '''

    DEFAULT_TIMEOUT_SECONDS: int = 20

    @classmethod
    def parse_config(cls, config: str | dict[str, Any] | None) -> dict[str, Any]:
        """解析 MCP 连接配置

        参数:
            config (str | dict[str, Any] | None): 配置 JSON 字符串或字典

        返回:
            配置字典
        """
        if not config:
            return {}
        if isinstance(config, dict):
            return dict(config)
        try:
            parsed = json.loads(config)
        except (json.JSONDecodeError, TypeError):
            logger.warning(f'[AgentMcp] 配置解析失败，已忽略：{config!r}')
            return {}
        return parsed if isinstance(parsed, dict) else {}

    @classmethod
    def build_kwargs(cls, config: str | dict[str, Any] | None, *, prefix: str | None = None) -> dict[str, Any]:
        """构造 MCPTools 初始化参数

        参数:
            config (str | dict[str, Any] | None): 连接配置
            prefix (str | None): 工具名前缀（形如 mcp__server__）

        返回:
            MCPTools 关键字参数
        """
        data = cls.parse_config(config)
        kwargs: dict[str, Any] = {'timeout_seconds': int(data.get('timeout_seconds') or cls.DEFAULT_TIMEOUT_SECONDS)}
        if prefix:
            kwargs['tool_name_prefix'] = prefix

        url = data.get('url')
        if url:
            transport = data.get('transport') or ('sse' if str(url).endswith('/sse') else 'streamable-http')
            kwargs['url'] = url
            kwargs['transport'] = transport
            headers = data.get('headers')
            if isinstance(headers, dict) and headers:
                kwargs['header_provider'] = cls._build_header_provider(headers)
            return kwargs

        command = data.get('command')
        if command:
            kwargs['command'] = command
            env = data.get('env')
            if isinstance(env, dict) and env:
                kwargs['env'] = {str(key): str(value) for key, value in env.items()}
            args = data.get('args')
            if isinstance(args, list) and args:
                # agno 的 command 参数支持带参数的命令行，直接拼接可避免额外 server_params 依赖
                kwargs['command'] = ' '.join([str(command), *[str(item) for item in args]])
            return kwargs

        return {}

    @classmethod
    def _build_header_provider(cls, headers: dict[str, Any]) -> Callable[..., dict[str, str]]:
        """构造静态请求头提供器

        参数:
            headers (dict[str, Any]): 请求头

        返回:
            header_provider 回调
        """

        def _provider(*_args: Any, **_kwargs: Any) -> dict[str, str]:
            """返回固定的请求头字典。"""
            return {str(key): str(value) for key, value in headers.items()}

        return _provider

    @classmethod
    async def list_tools(cls, config: str | dict[str, Any] | None) -> list[dict[str, Any]]:
        """连接 MCP 服务器并列出工具

        参数:
            config (str | dict[str, Any] | None): 连接配置

        返回:
            工具描述列表
        """
        from agno.tools.mcp import MCPTools

        kwargs = cls.build_kwargs(config)
        if not kwargs.get('url') and not kwargs.get('command'):
            return []

        tools: list[dict[str, Any]] = []
        async with MCPTools(**kwargs) as toolkit:
            functions = getattr(toolkit, 'functions', {}) or {}
            for name, function in functions.items():
                tools.append(
                    {
                        'name': getattr(function, 'name', name) or name,
                        'description': getattr(function, 'description', '') or '',
                        'input_schema': cls._schema_of(function),
                    }
                )
        return tools

    @staticmethod
    def _schema_of(function: Any) -> dict[str, Any]:
        """提取工具入参 schema

        参数:
            function (Any): agno 工具函数对象

        返回:
            JSON Schema 字典
        """
        parameters = getattr(function, 'parameters', None)
        if parameters is None:
            return {}
        if isinstance(parameters, dict):
            return parameters
        if hasattr(parameters, 'model_json_schema'):
            try:
                return parameters.model_json_schema()
            except Exception:
                return {}
        return {}
