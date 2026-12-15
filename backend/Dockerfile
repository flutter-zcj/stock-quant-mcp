# 养殖（zgis）MCP 后端 —— MySQL 版镜像
# 构建（在仓库根 prjtmpl/ 下执行，上下文需包含 packages/zgis-data-core）：
#   docker build -f backend/Dockerfile -t zgis-mcp-backend:my .
# 运行：docker run -d -p 9099:9099 --name zgis-backend-my zgis-mcp-backend:my
# 说明：容器内加载 .env.dockermy（DB_HOST=mysql / REDIS_HOST=redis），
#      独立运行时请用 --env-file 或 -e 覆盖 DB_SOURCES / REDIS_HOST。
FROM python:3.13-slim

ENV TZ=UTC \
    PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_INDEX_URL=https://pypi.tuna.tsinghua.edu.cn/simple

WORKDIR /app

# asyncmy 需要编译环境；安装依赖后立即清理，减小镜像体积
RUN sed -i 's|deb.debian.org|mirrors.tuna.tsinghua.edu.cn|g; s|security.debian.org|mirrors.tuna.tsinghua.edu.cn|g' \
        /etc/apt/sources.list.d/debian.sources \
    && apt-get update \
    && apt-get install -y --no-install-recommends gcc libc-dev curl \
    && rm -rf /var/lib/apt/lists/*

COPY backend/requirements.txt ./
RUN pip install -r requirements.txt \
    && apt-get purge -y --auto-remove gcc libc-dev \
    && rm -rf /var/lib/apt/lists/*

# 共享内核 zgis-data-core（与 zgis-seed-mcp 共用，PyPI 无此包，按路径安装）
COPY packages/zgis-data-core /tmp/zgis-data-core
RUN pip install --no-deps /tmp/zgis-data-core && rm -rf /tmp/zgis-data-core

COPY backend/ .

# 安装内置 ruoyi CLI（容器内可用：docker exec -it <容器> ruoyi plugin list --env dockermy）
RUN pip install --no-deps .

EXPOSE 9099

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD curl -fsS http://127.0.0.1:9099/health || exit 1

CMD ["python", "app.py", "--env", "dockermy"]
