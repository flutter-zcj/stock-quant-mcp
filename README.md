# stock-quant-mcp

独立 MCP 工程，查询 Supabase stock-quant 项目的 stock / business / zgis 共 23 张表，
供 ai-chat-assistant-dhcy 智能体调用，已注册到 `zgis.cx_agt_mcpserver`
（server_key=`stock_quant_notes`）。

结构与数据库连接方式照 `zgis-seed-mcp`：src 布局 + dao/service/mcp 分层，
SQLAlchemy 异步（`sqlalchemy[asyncio]` + `asyncpg`），配置用
`DB_DEFAULT_SOURCE` + `DB_SOURCES`（JSON）那套字段，共享内核依赖
`zgis-data-core`（装法见 `pyproject.toml` 注释）。

## 目录结构

```
src/stock_quant_mcp/
├── __init__.py / __main__.py / cli.py   # 入口（--transport http --port 9101）
├── config.py                           # DB_SOURCES / MCP_* / APP_* 配置
├── database.py                         # SQLAlchemy 异步连接池与会话
├── server.py                           # build_server() 装配
├── dao/notes_dao.py                    # SQL 查询
├── service/notes_service.py            # 校验（schema 白名单、limit 钳制、打码）
├── mcp/notes_mcp.py                    # 注册 16 个工具
└── utils/log_util.py                   # loguru 日志（logs/YYYY/MM/DD/）
deploy/                                 # Dockerfile / docker-compose / deploy.sh
tests/                                  # 配置解析与工具注册冒烟测试
```

## 工具（16 个）

定位与通用查询：
- `list_tables`：先定位，列出所有表和行数
- `describe_table`：看某张表的字段
- `query_table`：只读查任意表（关键词模糊匹配，长文本截断，api_key 打码）
- `db_stats`：库概览

笔记与业务：
- `search_stock_notes` / `search_business_notes`：按关键词+博主搜笔记
- `get_note`：取笔记全文
- `list_bloggers` / `blogger_profile`：博主名单与画像
- `compare_bloggers`：同一关键词的博主观点对比
- `tag_hot` / `search_by_tag`：标签热度与按标签找笔记
- `search_qa` / `search_cases` / `search_playbooks`：商业问答 / 案例 / 方法库
- `recent_notes`：最新笔记

## 本地直接跑

```bash
pip install "zgis-data-core @ git+https://github.com/flutter-zcj/ai-chat-assistant-dhcy.git@dev#subdirectory=packages/zgis-data-core"
pip install -e .
cp .env.example .env   # 填 DB_SOURCES 里的数据库密码
python -m stock_quant_mcp --transport http --port 9101
```

本地便利：环境变量里没有 `DB_SOURCES` 时，会回退读 `~/.ai-chat-backend-env`
里的 `DB_SOURCES`（云电脑上与 backend 共用一份配置）。Docker / 服务器部署
请用环境变量或挂载的 `.env` 提供，不要依赖这个回退。

## Docker 部署

```bash
cd deploy
cp ../.env.example .env   # 填数据库密码；compose 会把 MCP_HOST 设为 0.0.0.0
docker compose up -d --build
```

地址 `http://<服务器IP>:9101/mcp`（streamable-http）。
部署后把 `cx_agt_mcpserver` 里 `stock_quant_notes` 的 config url 改成这个地址。

## backend/ 与 frontend/

仓库按三部分组织：`mcp/`（本工程，股票商业笔记 MCP）、`backend/`（智能体后端，
FastAPI，含 module_agent / module_zgis_data）、`frontend/`（UniApp 前端）。

`backend/` 与 `frontend/` 均为脱敏副本：真实密钥、数据库密码、内网服务器地址
已换成占位符。后端环境变量模板在 `backend/.env.example`（由原
`.env.dev` / `.env.dockermy` / `.env.dockerpg` / `.env.mysql` 合并脱敏生成，
120 个变量，值均为占位符或空）：复制为 `backend/.env.dev`（或对应环境文件）
后填入自己的数据库、Redis、模型 API key 等真实值再启动；`.env*` 已被
`backend/.gitignore` 忽略（模板除外），不要把填了真实值的文件提交入库。
种子 SQL 里的模型 api_key 也是占位符 `<your-deepseek-api-key>`，执行前替换。
前端的服务器地址已换成 `your-server.example.com`，部署时改回实际地址。
