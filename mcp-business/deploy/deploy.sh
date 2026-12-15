#!/usr/bin/env bash
# business-notes-mcp 一键部署：构建并启动容器
set -euo pipefail
cd "$(dirname "$0")"

if [ ! -f .env ]; then
  echo "缺 .env：先 cp ../.env.example .env 并填 DB_SOURCES 的数据库密码" >&2
  exit 1
fi

docker compose up -d --build --force-recreate
docker compose ps
echo "MCP 地址: http://<服务器IP>:9102/mcp"
