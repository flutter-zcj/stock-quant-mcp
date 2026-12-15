# business-notes-mcp（商业 MCP）

独立 MCP 工程，只查询 Supabase stock-quant 项目的 **business** 库
（商业笔记），不查股票库。股票笔记由同仓库
`mcp-stock/` 工程负责，两个 MCP 分开部署、分开连接。

结构与数据库连接方式照 `zgis-seed-mcp`：src 布局 + dao/service/mcp 分层，
SQLAlchemy 异步（`sqlalchemy[asyncio]` + `asyncpg`），配置用
`DB_DEFAULT_SOURCE` + `DB_SOURCES`（JSON），共享内核依赖 `zgis-data-core`
（装法见 `pyproject.toml` 注释）。域白名单硬编码为 `business`，
通用查询工具也只能看 business 库的表。

## 目录结构

```
src/business_notes_mcp/
├── __init__.py / __main__.py / cli.py   # 入口（--transport http --port 9102）
├── config.py                           # DB_SOURCES / MCP_* / APP_* 配置
├── database.py                         # SQLAlchemy 异步连接池与会话
├── server.py                           # build_server() 装配
├── dao/notes_dao.py                    # SQL 查询（只查 business 库）
├── service/notes_service.py            # 校验（域白名单、limit 钳制、打码）
├── mcp/notes_mcp.py                    # 注册 20 个工具
└── utils/log_util.py                   # loguru 日志（logs/YYYY/MM/DD/）
api/index.py                            # Vercel 无服务器入口（无状态模式）
vercel.json                             # Vercel 路由与函数配置
deploy/                                 # Dockerfile / docker-compose / deploy.sh
tests/                                  # 配置解析与工具注册冒烟测试
```

## 工具（20 个）

搜索与阅读：
- `search_business_notes`：关键词搜索（标题/内容/核心观点/得到大脑整理/行动建议/说话人，
  `deep=true` 连全文转写一起搜；多词空格分隔=AND；可按博主/日期/知识库/
  说话人/内容形式筛选；返回 `{total, items}`）
- `get_note`：按 id 取全文（transcript 默认截断 4000 字，`max_chars=0` 不截断）
- `recent_notes` / `random_note`：最新笔记 / 随机抽一条学习

分析：
- `compare_bloggers`：同一关键词各博主最新观点对比
- `blogger_timeline`：某博主对某主题逐月命中与代表作
- `topic_trend`：关键词近 N 个月热度趋势
- `keyword_stats`：关键词命中分布，先看统计再取内容
- `list_bloggers` / `blogger_activity`：博主名单与活跃度
- `tag_hot` / `search_by_tag`：标签热度与按标签找笔记
- `search_qa` / `search_cases`：商业问答与案例（可按博主过滤）
- `search_playbooks`：变现方法库
- `search_action_advice`：只搜行动建议字段

定位与通用查询（只限 business 库）：
- `list_tables` / `db_stats`：表与行数概览
- `describe_table` / `query_table`：看字段 / 只读查表（敏感字段打码）

## 本地运行

```bash
pip install "zgis-data-core @ git+https://github.com/flutter-zcj/ai-chat-assistant-dhcy.git@dev#subdirectory=packages/zgis-data-core"
pip install -e .
cp .env.example .env   # 填 DB_SOURCES 的数据库密码
python -m business_notes_mcp --transport http --port 9102
```

MCP 地址：`http://127.0.0.1:9102/mcp`

## Docker 部署

```bash
cp .env.example deploy/.env   # 填数据库密码
cd deploy && ./deploy.sh
```

## Vercel 部署

Vercel 不支持 Docker，本工程用 Python 无服务器函数入口 `api/index.py`
（streamable-http 无状态模式）。在 Vercel 建项目时 Root Directory 选
`mcp-business`，环境变量设置 `DB_SOURCES`（值同 .env，不要提交到 Git）。
线上地址：https://business-notes-mcp.vercel.app/mcp

## 客户端 JSON 配置

```json
{
  "mcpServers": {
    "business-notes": {
      "url": "https://business-notes-mcp.vercel.app/mcp",
      "transport": "streamable-http"
    }
  }
}
```
