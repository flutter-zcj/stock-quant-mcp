"""Vercel 无服务器入口：backend FastAPI app。"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from server import create_app  # noqa: E402

app = create_app()
