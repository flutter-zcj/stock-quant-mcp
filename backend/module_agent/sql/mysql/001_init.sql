-- 智能体模块建表脚本（MySQL）
-- 对应 zpub_chat doc/30-table-cx_agt.sql，补充运行实例表 cx_agt_run

CREATE TABLE IF NOT EXISTS cx_agt_model (
    id INT NOT NULL AUTO_INCREMENT,
    model_key VARCHAR(64) NOT NULL COMMENT '模型标识',
    name VARCHAR(128) NOT NULL COMMENT '模型名称',
    provider VARCHAR(64) NOT NULL COMMENT '提供商',
    api_base VARCHAR(255) NULL COMMENT 'API基础URL',
    api_key VARCHAR(255) NULL COMMENT 'API密钥',
    model_name VARCHAR(64) NOT NULL COMMENT '实际模型名',
    model_type VARCHAR(64) NOT NULL DEFAULT '文生文' COMMENT '模型类型',
    max_tokens INT NOT NULL DEFAULT 4096 COMMENT '最大输出Token数',
    context_window INT NOT NULL DEFAULT 128000 COMMENT '上下文窗口大小',
    temperature DECIMAL(5, 2) NOT NULL DEFAULT 0.70 COMMENT '温度参数',
    top_p DECIMAL(5, 2) NOT NULL DEFAULT 1.00 COMMENT 'Top-P采样',
    compress_ratio DECIMAL(5, 2) NOT NULL DEFAULT 0.80 COMMENT '压缩触发比例',
    enable_thinking TINYINT NOT NULL DEFAULT 0 COMMENT '是否启用思考模式',
    enable_search TINYINT NOT NULL DEFAULT 0 COMMENT '是否启用搜索增强',
    extra_body VARCHAR(1024) NULL COMMENT '额外请求体参数',
    timeout INT NOT NULL DEFAULT 60000 COMMENT '请求超时(毫秒)',
    retry_times SMALLINT NOT NULL DEFAULT 3 COMMENT '重试次数',
    is_default TINYINT NOT NULL DEFAULT 0 COMMENT '默认模型',
    icon VARCHAR(64) NULL COMMENT '图标',
    disabled TINYINT NOT NULL DEFAULT 0 COMMENT '状态',
    PRIMARY KEY (id),
    UNIQUE KEY uk_cx_agt_model_key (model_key)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '智能体模型';

CREATE TABLE IF NOT EXISTS cx_agt_mcpserver (
    id INT NOT NULL AUTO_INCREMENT,
    server_key VARCHAR(64) NOT NULL COMMENT '服务器标识',
    name VARCHAR(128) NOT NULL COMMENT '服务器名称',
    description VARCHAR(512) NOT NULL DEFAULT '' COMMENT '功能描述',
    config VARCHAR(1024) NOT NULL DEFAULT '' COMMENT '连接配置',
    icon VARCHAR(64) NULL COMMENT '图标',
    disabled TINYINT NOT NULL DEFAULT 0 COMMENT '状态',
    PRIMARY KEY (id),
    UNIQUE KEY uk_cx_agt_mcpserver_key (server_key)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = 'MCP服务器';

CREATE TABLE IF NOT EXISTS cx_agt_role (
    id INT NOT NULL AUTO_INCREMENT,
    role_key VARCHAR(64) NOT NULL COMMENT '角色标识',
    name VARCHAR(128) NOT NULL COMMENT '角色名称',
    description VARCHAR(512) NOT NULL DEFAULT '' COMMENT '职责描述',
    max_iters SMALLINT NOT NULL DEFAULT 15 COMMENT '最大迭代次数',
    system_prompt TEXT NOT NULL COMMENT '系统提示词',
    prompt_template VARCHAR(128) NULL COMMENT '提示词模板名',
    mcp_servers VARCHAR(1024) NULL COMMENT 'MCP服务器列表',
    tools VARCHAR(1024) NULL COMMENT '工具列表',
    skills VARCHAR(1024) NULL COMMENT '技能列表',
    kbs VARCHAR(1024) NULL COMMENT '知识库列表',
    permission_mode VARCHAR(64) NOT NULL DEFAULT 'bypass' COMMENT '权限模式',
    tool_permission TEXT NULL COMMENT '工具权限',
    icon VARCHAR(64) NULL COMMENT '图标',
    disabled TINYINT NOT NULL DEFAULT 0 COMMENT '状态',
    PRIMARY KEY (id),
    UNIQUE KEY uk_cx_agt_role_key (role_key)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '智能体角色';

CREATE TABLE IF NOT EXISTS cx_agt_message (
    id BIGINT NOT NULL AUTO_INCREMENT,
    session_id VARCHAR(128) NOT NULL COMMENT '会话标识',
    rol VARCHAR(32) NOT NULL COMMENT '消息角色',
    content MEDIUMTEXT NOT NULL COMMENT '消息文本',
    msg_type VARCHAR(32) NOT NULL DEFAULT 'text' COMMENT '消息类型',
    metadata TEXT NULL COMMENT '元数据',
    token_count INT NOT NULL DEFAULT 0 COMMENT 'Token数',
    msg_index INT NOT NULL DEFAULT 0 COMMENT '消息序号',
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
    PRIMARY KEY (id),
    KEY idx_cx_agt_message_session (session_id, msg_index)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '会话消息';

CREATE TABLE IF NOT EXISTS cx_agt_kb (
    id INT NOT NULL AUTO_INCREMENT,
    name VARCHAR(256) NOT NULL COMMENT '知识库名称',
    description VARCHAR(256) NULL COMMENT '知识库描述',
    user_id VARCHAR(32) NOT NULL DEFAULT '0' COMMENT '用户标识',
    username VARCHAR(64) NULL COMMENT '创建人姓名',
    isbase TINYINT NOT NULL DEFAULT 0 COMMENT '基础知识库',
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
    PRIMARY KEY (id),
    UNIQUE KEY uk_cx_agt_kb_name (name)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '知识库';

CREATE TABLE IF NOT EXISTS cx_agt_session (
    id BIGINT NOT NULL AUTO_INCREMENT,
    session_id VARCHAR(128) NOT NULL COMMENT '会话标识',
    user_id INT NOT NULL DEFAULT 1 COMMENT '用户标识',
    title VARCHAR(512) NULL COMMENT '会话标题',
    model_name VARCHAR(64) NULL COMMENT '模型名称',
    rols VARCHAR(256) NULL COMMENT '角色标识',
    prompt_template VARCHAR(128) NULL COMMENT '提示词模板名',
    summary TEXT NULL COMMENT '对话摘要',
    summary_msg_idx INT NOT NULL DEFAULT 0 COMMENT '摘要消息索引',
    total_messages INT NOT NULL DEFAULT 0 COMMENT '消息计数',
    token_count INT NOT NULL DEFAULT 0 COMMENT 'Token数',
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '更新时间',
    last_message_at DATETIME(3) NULL COMMENT '最后消息时间',
    PRIMARY KEY (id),
    UNIQUE KEY uk_cx_agt_session_id (session_id),
    KEY idx_cx_agt_session_user (user_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '智能体会话';

CREATE TABLE IF NOT EXISTS cx_agt_run (
    id BIGINT NOT NULL AUTO_INCREMENT,
    session_id VARCHAR(128) NOT NULL COMMENT '会话标识',
    run_id VARCHAR(64) NOT NULL COMMENT '运行标识',
    engine VARCHAR(32) NOT NULL DEFAULT 'single' COMMENT '执行引擎',
    status VARCHAR(32) NOT NULL DEFAULT 'pending' COMMENT '运行状态',
    reason VARCHAR(64) NULL COMMENT '结束原因',
    error VARCHAR(1024) NULL COMMENT '错误信息',
    last_seq INT NOT NULL DEFAULT 0 COMMENT '最后事件序号',
    started_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '开始时间',
    finished_at DATETIME(3) NULL COMMENT '结束时间',
    PRIMARY KEY (id),
    KEY idx_cx_agt_run_session (session_id, id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = '智能体运行实例';
