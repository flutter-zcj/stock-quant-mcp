# stock-quant 笔记查询 MCP 服务镜像
#
# 构建上下文 = 工程根目录（business-notes-mcp/），compose 里已配好：
#   docker compose up -d --build
# 单独构建：
#   docker build -f deploy/Dockerfile -t business-notes-mcp:0.1.0 .
ARG BASE_IMAGE=python:3.12-slim
FROM ${BASE_IMAGE}

ENV TZ=Asia/Shanghai \
    PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1 \
    MCP_HOST=0.0.0.0 \
    MCP_PORT=9102 \
    MCP_PATH=/mcp \
    LOG_FILE_ENABLED=true \
    LOG_FILE_BASE_DIR=/app/logs

WORKDIR /app

# 1) 共享内核 zgis-data-core（PyPI 无此包，从 GitHub 仓库子目录装）
RUN pip install --no-cache-dir --no-deps \
    "zgis-data-core @ git+https://github.com/flutter-zcj/ai-chat-assistant-dhcy.git@dev#subdirectory=packages/zgis-data-core"

# 2) 本工程（fastmcp / sqlalchemy[asyncio] / asyncpg / python-dotenv / loguru）
COPY pyproject.toml README.md ./
COPY src ./src
RUN pip install --no-cache-dir . && rm -rf /root/.cache/pip

RUN mkdir -p /app/logs
VOLUME ["/app/logs"]

EXPOSE 9102

# 探活：MCP 走 POST + JSON-RPC，GET /mcp 返回 406 属正常，用 TCP 连通性判断
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD python -c "import socket,sys; s=socket.socket(); sys.exit(s.connect_ex(('127.0.0.1', 9102)) != 0)"

ENTRYPOINT ["python", "-m", "business_notes_mcp"]
CMD ["--host", "0.0.0.0", "--port", "9102", "--path", "/mcp"]
