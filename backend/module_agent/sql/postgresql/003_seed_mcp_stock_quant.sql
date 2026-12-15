-- 股票商业笔记 MCP 注册（PostgreSQL）
-- 独立工程：https://github.com/flutter-zcj/stock-quant-mcp
-- 查询 Supabase stock-quant 的 stock/business/zgis 共 23 张表
-- Docker 部署后把 config 里的 url 改成实际地址
DELETE FROM cx_agt_mcpserver WHERE server_key IN ('stock_quant_notes');

INSERT INTO cx_agt_mcpserver (server_key, name, description, config, icon, disabled) VALUES
('stock_quant_notes', '股票商业笔记MCP', '查询 stock-quant 里 stock/business 笔记：关键词搜索、取全文、博主列表、库概览（独立 MCP 工程）', '{"url":"http://127.0.0.1:9101/mcp","transport":"streamable-http"}', null, 0);
