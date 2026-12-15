#!/usr/bin/env bash
# 冒烟测试：健康检查 + 数据服务 + 智能体（含真实 AI 调用）
# 用法：BASE=http://127.0.0.1:9099 ./scripts/smoke_test.sh
set -euo pipefail

BASE="${BASE:-http://127.0.0.1:9099}"
MAJOR="${MAJOR:-99}"
MINOR="${MINOR:-4}"
SESSION="smoke-$(date +%s)"

echo "== 1. 健康检查 =="
curl -s "$BASE/health"; echo

echo "== 2. 通用数据服务：query(_major=$MAJOR,_minor=$MINOR) =="
curl -s -X POST "$BASE/zgis/DataSvr/query" -H 'Content-Type: application/json' \
  -d "{\"_major\":$MAJOR,\"_minor\":$MINOR,\"pageno\":1,\"pagesize\":2}" | head -c 400; echo

echo "== 3. 智能体：模型列表 =="
curl -s -X POST "$BASE/agent/api_model/list" -H 'Content-Type: application/json' -d '{}' | head -c 300; echo

echo "== 4. 智能体：MCP 服务器列表 =="
curl -s -X POST "$BASE/agent/api_mcp/list" -H 'Content-Type: application/json' -d '{}' | head -c 300; echo

echo "== 5. 智能体：发起任务（异步） =="
curl -s -X POST "$BASE/agent/api_agent/run_agent_task" -H 'Content-Type: application/json' \
  -d "{\"session_id\":\"$SESSION\",\"message\":[{\"role\":\"user\",\"content\":\"只回复两个字：可用\"}],\"model\":\"deepseek-flash\"}"; echo

echo "== 6. 智能体：事件流（最多等待 30s） =="
curl -s -m 30 -N -X POST "$BASE/agent/api_agent/stream_events" -H 'Content-Type: application/json' \
  -d "{\"session_id\":\"$SESSION\",\"since_seq\":0,\"isstream\":true}" | head -12 || true

echo "== 7. 智能体：会话历史 =="
curl -s -X POST "$BASE/agent/api_session/query_history" -H 'Content-Type: application/json' \
  -d "{\"session_id\":\"$SESSION\"}" | head -c 600; echo
