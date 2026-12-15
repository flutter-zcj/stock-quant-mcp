"""Vercel 无服务器入口：MCP streamable-http（无状态模式）。"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'src'))

from stock_quant_mcp.server import build_server  # noqa: E402

app = build_server().http_app(path='/mcp', stateless_http=True, json_response=True)
