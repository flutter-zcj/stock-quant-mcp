-- 智能体默认模型（MySQL）
-- DeepSeek 平台：https://platform.deepseek.com

INSERT INTO cx_agt_model (
    model_key, name, provider, api_base, api_key, model_name, model_type,
    max_tokens, context_window, temperature, top_p, compress_ratio,
    enable_thinking, enable_search, extra_body, timeout, retry_times, is_default, icon, disabled
) VALUES (
    'deepseek-flash', 'DeepSeek-V4.1-Flash', '深度求索', 'https://api.deepseek.com',
    '<your-deepseek-api-key>', 'deepseek-flash', '文生文',
    8192, 1048576, 0.70, 1.00, 0.80, 0, 0, NULL, 120000, 3, 1, NULL, 0
) ON DUPLICATE KEY UPDATE
    name = VALUES(name),
    provider = VALUES(provider),
    api_base = VALUES(api_base),
    api_key = VALUES(api_key),
    model_name = VALUES(model_name),
    context_window = VALUES(context_window),
    max_tokens = VALUES(max_tokens),
    timeout = VALUES(timeout),
    is_default = VALUES(is_default),
    disabled = VALUES(disabled);
