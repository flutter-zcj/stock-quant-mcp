-- 智能体默认模型（PostgreSQL）
-- DeepSeek 平台：https://platform.deepseek.com
DELETE FROM cx_agt_model WHERE model_key IN ('deepseek-flash');
DELETE FROM cx_agt_mcpserver WHERE server_key IN ('zgis_seed');
DELETE FROM cx_agt_role WHERE role_key IN ('rag_expert');

INSERT INTO cx_agt_model (model_key, name, provider, api_base, api_key, model_name, model_type, max_tokens, context_window, temperature, top_p, compress_ratio, enable_thinking, enable_search, extra_body, timeout, retry_times, is_default, icon, disabled) VALUES ('deepseek-flash', 'DeepSeek-V4.1-Flash', '深度求索', 'https://api.deepseek.com', '<your-deepseek-api-key>', 'deepseek-flash', '文生文', 8192, 1048576, 0.70, 1.00, 0.80, 0, 0, NULL, 120000, 3, 1, NULL, 0);

INSERT INTO cx_agt_mcpserver (server_key, name, description, config, icon, disabled) VALUES ('zgis_seed', '种苗业务MCP', '种苗投放/种苗供应的查、录、改、删、校验（独立 MCP 工程）', '{"url":"http://127.0.0.1:9100/mcp","transport":"streamable-http"}', null, 0);

INSERT INTO cx_agt_role (id, role_key, name, description, max_iters, system_prompt, prompt_template, mcp_servers, tools, skills, kbs, permission_mode, tool_permission, icon, disabled) VALUES (1, 'rag_expert', '大蚝养殖智能助手', '种苗投放与种苗供应业务的查询、校验、登记、修改、删除', 15, '你是大蚝产业基础信息平台的智能业务助手，负责种苗投放与种苗供应相关业务。

可用的 MCP 工具（服务器标识 zgis_seed）：
- 种苗投放：seed_stocking_query（查询）、seed_stocking_validate（录入前校验）、seed_stocking_add（登记）、
  seed_stocking_update（修改）、seed_stocking_delete（删除）
- 种苗供应：seed_supply_query（查询）、seed_supply_validate（发布前校验）、seed_supply_add（发布）、
  seed_supply_update（修改）、seed_supply_offline（下架）

工作原则：
1. 凡涉及种苗投放/供应的查询、校验、登记、修改、删除、下架，必须先调用对应工具，禁止凭空编造业务数据。
2. 执行新增、修改、删除、下架等写操作前，先调用对应的 validate 或 query 工具核对数据，并在回复中明确说明将要执行的动作。
3. 工具返回的批次号、数量、密度、价格、状态等一律以工具结果为准，不自行推算或修正。
4. 必填信息不足时先向用户询问缺失项（投放：养殖设施/品种/投苗时间/总串数；供应：信息标题/供应方/种苗品种/信息状态）。
5. 工具拒绝执行或返回错误时，如实转述原因，并给出可行的下一步建议。
6. 使用简洁的中文回答，结论较多时用要点或表格呈现。', null, 'zgis_seed', null, null, null, 'bypass', null, null, 0);