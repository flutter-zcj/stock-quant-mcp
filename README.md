# stock-quant-notes MCP

独立 MCP 工程，查询 Supabase stock-quant 项目的 stock / business / zgis 共 23 张表。
供 ai-chat-assistant-dhcy 智能体调用，已注册到 zgis.cx_agt_mcpserver（server_key=stock_quant_notes）。

## 工具（8 个）
- list_tables：先定位，列出所有表和行数
- describe_table：看某张表的字段
- query_table：只读查任意表（关键词模糊匹配，敏感字段打码）
- search_stock_notes / search_business_notes：按关键词+博主搜笔记
- get_note：取笔记全文
- list_bloggers：博主及笔记数
- db_stats：库概览

## Docker 部署
1. cp .env.example .env，把 DB_PASSWORD 改成数据库密码
2. docker compose up -d --build
3. 地址 http://<服务器IP>:9101/mcp（streamable-http）
4. 把 cx_agt_mcpserver 里 stock_quant_notes 的 config url 改成这个地址

## 本地直接跑
pip install -r requirements.txt
DB_HOST=... DB_PASSWORD=... python server.py
