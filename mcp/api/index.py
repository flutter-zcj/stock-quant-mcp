"""Vercel 无服务器入口：MCP streamable-http（无状态模式）。"""
import os
import sys
from contextlib import asynccontextmanager

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'src'))

from starlette.applications import Starlette  # noqa: E402
from starlette.routing import Mount  # noqa: E402

from stock_quant_mcp.server import build_server  # noqa: E402

_mcp_app = build_server().http_app(path='/', stateless_http=True, json_response=True)


@asynccontextmanager
async def lifespan(app):
    async with _mcp_app.lifespan(app):
        yield


app = Starlette(routes=[Mount('/', app=_mcp_app)], lifespan=lifespan)


# Vercel rewrite 后函数内路径不确定，统一改写为根路径再交给 MCP app
_inner = app


async def app(scope, receive, send):  # noqa: F811
    if scope.get('type') == 'http':
        scope = dict(scope, path='/', raw_path=b'/')
    await _inner(scope, receive, send)
