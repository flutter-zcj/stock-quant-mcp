# stock-quant-mcp

stock-quant 全栈工程：后端、前端，以及两个独立的 MCP 工程。
两个 MCP 分开部署、分开连接，一个 MCP 只连一个库（schema）：

| 目录 | 说明 | 只连的库 | 工具数 | 本地端口 | 线上地址 |
| --- | --- | --- | --- | --- | --- |
| `backend/` | ai-chat-assistant-dhcy 后端（FastAPI） | zgis + 笔记库 | — | 9099 | 待部署 |
| `frontend/` | UniApp 前端 | — | — | — | 待部署 |
| `mcp-stock/` | 股票笔记 MCP（包名 `stock_notes_mcp`，服务名 `stock-notes`） | stock | 18 | 9101 | https://stock-quant-mcp-api.vercel.app/mcp |
| `mcp-business/` | 商业笔记 MCP（包名 `business_notes_mcp`，服务名 `business-notes`） | business | 20 | 9102 | https://business-notes-mcp.vercel.app/mcp |

两个 MCP 工程结构一致：src 布局 + dao/service/mcp 分层、SQLAlchemy 异步、
`pyproject.toml`、Docker 部署（`deploy/`）、Vercel 无服务器入口
（`api/index.py` + `vercel.json`）、tests。各自的工具清单、运行方式见
`mcp-stock/README.md` 与 `mcp-business/README.md`。

## 客户端 JSON 配置

```json
{
  "mcpServers": {
    "stock-notes": {
      "url": "https://stock-quant-mcp-api.vercel.app/mcp",
      "transport": "streamable-http"
    },
    "business-notes": {
      "url": "https://business-notes-mcp.vercel.app/mcp",
      "transport": "streamable-http"
    }
  }
}
```

本地运行时把地址换成 `http://127.0.0.1:9101/mcp`（股票）与
`http://127.0.0.1:9102/mcp`（商业）。

## 说明

- 数据库为 Supabase stock-quant 项目，连接信息只走环境变量 `DB_SOURCES`，
  不提交到 Git（各工程 `.env.example` 为模板）。
- Vercel 不支持 Docker，MCP 在 Vercel 上以 Python 无服务器函数运行
  （streamable-http 无状态模式）；Docker 部署见各工程 `deploy/`。
