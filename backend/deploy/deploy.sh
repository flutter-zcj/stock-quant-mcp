#!/usr/bin/env bash
# zgis-mcp-backend 部署脚本（207）
#
# 目录：backend/deploy/（本文件所在目录 = docker build 上下文）
# 与 zgis-seed-mcp/deploy/deploy.sh 同一套流程，差异只在配置区：
# 本项目的构建上下文需要 backend/ 与 packages/zgis-data-core 两棵目录树。
#
# 用法:
#   ./deploy.sh            # 同步快照 + 上传 + 构建启动（= all）
#   ./deploy.sh sync       # 只把主源码同步到 deploy 快照（构建前必做）
#   ./deploy.sh upload     # 只上传
#   ./deploy.sh up         # 只构建启动（源码已归档时自动跳过 --build）
#   ./deploy.sh verify     # 自检：容器状态 + 端口 + 健康检查
#   ./deploy.sh archive    # 导出镜像到 /zbcx/docker/images
#   ./deploy.sh clean      # 归档并删除构建源码
#   ./deploy.sh logs | status | down

set -euo pipefail

# ===== 配置区 =====
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"   # backend/
LOCAL_DIR="$(cd "$(dirname "$0")" && pwd)"          # backend/deploy/ = build 上下文
REMOTE_DIR="/zbcx/docker/compose/app/zgis_mcp_backend"
CONTAINER="zgis-mcp-backend"
IMAGE_REPO="zgis-mcp-backend"
IMAGE_ARCHIVE_DIR="/zbcx/docker/images"

# 「源|目标」，源相对 PROJECT_ROOT、目标相对 LOCAL_DIR。
# 注意：源码快照里的 .env.* 会被 do_sync 统一排除，生产配置只来自 conf/.env.prod
SYNC_PAIRS=(
  "./|backend/"
  "../packages/zgis-data-core|packages/zgis-data-core"
)
# ==================

R207="${SKILL_R207:-$HOME/.workbuddy/skills/docker-deploy-207/scripts/r207}"
PKG="/tmp/zgis_mcp_backend_deploy.tgz"

ssh_exec() { "$R207" exec "$1"; }

do_sync() {
  echo "==> 同步主源码到 deploy 快照（漏做会构建出旧代码）"
  local src dst
  for pair in "${SYNC_PAIRS[@]}"; do
    src="$PROJECT_ROOT/${pair%%|*}"
    dst="$LOCAL_DIR/${pair##*|}"
    if [ -d "$src" ]; then
      mkdir -p "$dst"
      # deploy 自身排除，否则递归；.env.* 排除，生产配置只走 conf/.env.prod
      rsync -a --delete \
            --exclude 'deploy' --exclude '.env.*' --exclude '__pycache__' \
            --exclude '*.egg-info' --exclude '.pytest_cache' --exclude '.ruff_cache' \
            --exclude 'logs' --exclude '.DS_Store' --exclude '.workbuddy' \
            "$src" "$dst"
      echo "    ${pair%%|*} → ${pair##*|}"
    else
      echo "    [跳过] 源不存在: $src"
    fi
  done
}

do_upload() {
  echo "==> 打包 $LOCAL_DIR"
  rm -f "$PKG"
  COPYFILE_DISABLE=1 tar czf "$PKG" -C "$LOCAL_DIR" \
      --exclude '.DS_Store' --exclude '__pycache__' --exclude '._*' --exclude 'logs' .
  echo "==> 上传到 $REMOTE_DIR"
  "$R207" put "$PKG" /tmp/deploy.tgz
  ssh_exec "mkdir -p $REMOTE_DIR && tar xzf /tmp/deploy.tgz -C $REMOTE_DIR \
      && find $REMOTE_DIR -name '._*' -delete; find $REMOTE_DIR -name '.DS_Store' -delete; \
      rm -f /tmp/deploy.tgz && ls $REMOTE_DIR"
  rm -f "$PKG"
}

do_up() {
  echo "==> 构建并启动"
  ssh_exec "cd $REMOTE_DIR && \
      if [ -d backend ] && [ -d packages/zgis-data-core ]; then \
          docker compose up -d --build; \
      else \
          echo '[提示] 未发现构建源码（应已归档 build-src-*.tar.gz），跳过 --build，复用现有镜像'; \
          docker compose up -d; \
      fi"
  do_verify
}

do_verify() {
  echo "==> 自检"
  ssh_exec "docker ps -a --filter name=$CONTAINER --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'; \
      echo '--- 健康检查 ---'; \
      curl -s -m 10 -w '\nHTTP %{http_code}\n' http://127.0.0.1:19099/health || true; \
      echo '--- 配置 ---'; cd $REMOTE_DIR && grep -E '^APP_ENV|^APP_RELOAD|^APP_ROOT_PATH|^REDIS_HOST' conf/.env.prod"
}

do_archive() {
  echo "==> 导出镜像到 $IMAGE_ARCHIVE_DIR"
  ssh_exec "mkdir -p $IMAGE_ARCHIVE_DIR && cd $IMAGE_ARCHIVE_DIR && \
      tag=\$(sed -n 's/^    image: $IMAGE_REPO://p' $REMOTE_DIR/docker-compose.yml | head -1 | tr -d ' ') && \
      docker save $IMAGE_REPO:\$tag | gzip -1 > $IMAGE_REPO-\$tag.tar.gz && \
      ls -lh $IMAGE_REPO-\$tag.tar.gz && md5sum $IMAGE_REPO-\$tag.tar.gz && \
      gzip -t $IMAGE_REPO-\$tag.tar.gz && echo GZIP_CRC_OK"
}

do_clean() {
  echo "==> 归档并清理构建源码"
  ssh_exec "cd $REMOTE_DIR && \
      if [ ! -d backend ] && [ ! -d packages ]; then echo '[跳过] 源码目录已清理'; exit 0; fi && \
      tag=\$(sed -n 's/^    image: $IMAGE_REPO://p' docker-compose.yml | head -1 | tr -d ' ') && \
      tar czf build-src-\$tag.tar.gz --exclude='__pycache__' --exclude='*.egg-info' backend packages && \
      rm -rf backend packages && \
      echo \"已归档 build-src-\$tag.tar.gz（恢复：tar xzf build-src-\$tag.tar.gz）\" && ls -lh"
}

case "${1:-all}" in
  sync)    do_sync ;;
  upload)  do_upload ;;
  up)      do_up ;;
  verify)  do_verify ;;
  archive) do_archive ;;
  clean)   do_clean ;;
  all)     do_sync; do_upload; do_up ;;
  logs)    ssh_exec "docker logs -f --tail 200 $CONTAINER" ;;
  status)  ssh_exec "docker ps -a --filter name=$CONTAINER --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'" ;;
  down)    ssh_exec "cd $REMOTE_DIR && docker compose down" ;;
  *)       echo "用法: $0 [sync|upload|up|verify|archive|clean|all|logs|status|down]"; exit 1 ;;
esac
