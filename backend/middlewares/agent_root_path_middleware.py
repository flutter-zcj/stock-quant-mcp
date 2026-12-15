from starlette.types import ASGIApp, Message, Receive, Scope, Send


class AgentRootPathMiddleware:
    """
    智能体接口根路径兼容中间件

    应用以 `APP_ROOT_PATH`（默认 `/dev-api`）作为对外上下文路径时，客户端按
    `{host}/dev-api/agent/api_xxx` 调用，而路由实际注册在 `/agent`。不同部署方式
    （直连 uvicorn、反向代理、代理已剥离前缀）下 ASGI 的 `path` 可能带单层或多层
    根路径前缀，本中间件统一剥离后交给路由匹配，保证同一套地址处处可用。
    """

    def __init__(self, app: ASGIApp, root_path: str = '/dev-api') -> None:
        self.app = app
        self.root_path = (root_path or '').rstrip('/')

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope['type'] in ('http', 'websocket') and self.root_path:
            original = scope.get('path', '')
            path = original
            while path == self.root_path or path.startswith(f'{self.root_path}/'):
                path = path[len(self.root_path) :] or '/'
            if path != original and path.startswith('/agent'):
                scope = dict(scope)
                scope['path'] = path
                raw_path = scope.get('raw_path')
                if raw_path and isinstance(raw_path, bytes):
                    scope['raw_path'] = path.encode('utf-8')
        await self.app(scope, receive, send)


__all__ = ['AgentRootPathMiddleware', 'Message']
