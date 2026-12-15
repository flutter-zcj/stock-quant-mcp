# 养殖（zgis）MCP 后端 —— PostgreSQL 生产镜像
#
# 源自 backend/Dockerfile.pg，唯一差异在 CMD：加载 .env.prod（生产配置由 compose 挂载提供），
# 而不是 .env.dockerpg（那套用的是 compose 服务名 postgres / redis，只适合自带依赖服务的编排）。
#
# 构建（在 backend-deploy/ 目录下执行，构建上下文必须包含 backend/ 与 packages/zgis-data-core）：
#   docker compose up -d --build
# 或单独构建：
#   docker build -t zgis-mcp-backend:1.10.0-261208 .
#
# 基础镜像说明：207 上 Docker Hub 不通，python:3.13-slim 已通过 daocloud 镜像站拉取并打本地 tag。
FROM python:3.13-slim

ENV TZ=UTC \
    PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_INDEX_URL=https://pypi.tuna.tsinghua.edu.cn/simple

WORKDIR /app

# healthcheck 用 curl；Debian 源在 207 上实测可访问
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*

COPY backend/requirements-pg.txt ./
RUN pip install -r requirements-pg.txt

# 共享内核 zgis-data-core（与 zgis-seed-mcp 共用，PyPI 无此包，按路径安装）
COPY packages/zgis-data-core /tmp/zgis-data-core
RUN pip install --no-deps /tmp/zgis-data-core && rm -rf /tmp/zgis-data-core

COPY backend/ .

# 安装内置 ruoyi CLI（容器内可用：docker exec -it zgis-mcp-backend ruoyi plugin list --env prod）
RUN pip install --no-deps .

EXPOSE 9099

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
    CMD curl -fsS http://127.0.0.1:9099/health || exit 1

CMD ["python", "app.py", "--env", "prod"]
