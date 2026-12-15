/**
智能体模块 建表脚本
cx_agt_model/cx_agt_mcpserver/cx_agt_role/cx_agt_message/cx_agt_kb/cx_agt_session
*/

DROP TABLE IF EXISTS cx_agt_session;
DROP TABLE IF EXISTS cx_agt_kb;
DROP TABLE IF EXISTS cx_agt_message;
DROP TABLE IF EXISTS cx_agt_model;
DROP TABLE IF EXISTS cx_agt_role;
DROP TABLE IF EXISTS cx_agt_mcpserver;

CREATE TABLE cx_agt_model                                   /* 智能体模型 */
(
id              SERIAL                            NOT NULL PRIMARY KEY,
model_key       VARCHAR(64)                       NOT NULL, /* 模型标识 */
name            VARCHAR(128)                      NOT NULL, /* 模型名称 */
provider        VARCHAR(64)                       NOT NULL, /* 提供商 */
api_base        VARCHAR(128)                          NULL, /* API基础URL */
api_key         VARCHAR(128)                          NULL, /* API密钥 */
model_name      VARCHAR(64)                       NOT NULL, /* 实际模型名 */
model_type      VARCHAR(64)                       NOT NULL, /* 模型类型 */
max_tokens      INTEGER         DEFAULT 4096      NOT NULL, /* 最大输出Token数 */
context_window  INTEGER         DEFAULT 128000    NOT NULL, /* 上下文窗口大小 */
temperature     NUMERIC(5,2)    DEFAULT 0.70      NOT NULL, /* 温度参数 */
top_p           NUMERIC(5,2)    DEFAULT 1.00      NOT NULL, /* Top-P采样 */
compress_ratio  NUMERIC(5,2)    DEFAULT 0.80      NOT NULL, /* 压缩触发比例 */
enable_thinking SMALLINT        DEFAULT 0         NOT NULL, /* 是否启用思考模式 */
enable_search   SMALLINT        DEFAULT 0         NOT NULL, /* 是否启用搜索增强 */
extra_body      VARCHAR(1024)                        NULL, /* 额外请求体参数 */
timeout         INTEGER         DEFAULT 60000     NOT NULL, /* 请求超时(毫秒) */
retry_times     SMALLINT        DEFAULT 3         NOT NULL, /* 重试次数 */
is_default      SMALLINT        DEFAULT 0         NOT NULL, /* 默认模型 */
icon            VARCHAR(64)                          NULL, /* 图标 */
disabled        SMALLINT        DEFAULT 0         NOT NULL  /* 状态 */
);/**/



CREATE TABLE cx_agt_mcpserver                               /* MCP服务器 */
(
id              SERIAL                            NOT NULL PRIMARY KEY,
server_key      VARCHAR(64)                       NOT NULL, /* 服务器标识 */
name            VARCHAR(128)                      NOT NULL, /* 服务器名称 */
description     VARCHAR(512)                      NOT NULL, /* 功能描述 */
config          VARCHAR(1024)                     NOT NULL, /* 连接配置 */
icon            VARCHAR(64)                          NULL, /* 图标 */
disabled        SMALLINT        DEFAULT 0         NOT NULL  /* 状态 */
);/**/



CREATE TABLE cx_agt_role                                    /* 智能体角色 */
(
id              SERIAL                            NOT NULL PRIMARY KEY,
role_key        VARCHAR(64)                       NOT NULL, /* 角色标识 */
name            VARCHAR(128)                      NOT NULL, /* 角色名称 */
description     VARCHAR(512)                      NOT NULL, /* 职责描述 */
max_iters       SMALLINT        DEFAULT 15        NOT NULL, /* 最大迭代次数 */
system_prompt   TEXT                              NOT NULL, /* 系统提示词 */
prompt_template VARCHAR(128)                          NULL, /* 提示词模板名 */
mcp_servers     VARCHAR(1024)                        NULL, /* MCP服务器列表 */
tools           VARCHAR(1024)                        NULL, /* 工具列表 */
skills          VARCHAR(1024)                        NULL, /* 技能列表 */
kbs             VARCHAR(1024)                        NULL, /* 知识库列表 */
permission_mode VARCHAR(64)  DEFAULT 'bypass'     NOT NULL, /* 权限模式 */
tool_permission TEXT                                  NULL, /* 工具权限 */
icon            VARCHAR(64)                          NULL, /* 图标 */
disabled        SMALLINT        DEFAULT 0         NOT NULL  /* 状态 */
);/**/



CREATE TABLE cx_agt_message                                 /* 会话消息 */
(
id              SERIAL                            NOT NULL PRIMARY KEY,
session_id      VARCHAR(128)                      NOT NULL, /* 会话标识 */
rol             VARCHAR(32)                       NOT NULL, /* 消息角色 */
content         TEXT                              NOT NULL, /* 消息文本 */
msg_type        VARCHAR(32)  DEFAULT 'text'       NOT NULL, /* 消息类型 */
metadata        TEXT                                  NULL, /* 元数据 */
token_count     INTEGER         DEFAULT 0         NOT NULL, /* Token数 */
msg_index       INTEGER         DEFAULT 0         NOT NULL, /* 对话摘要 */
created_at      TIMESTAMP       DEFAULT NOW()     NOT NULL  /* 创建时间 */
);/**/



CREATE TABLE cx_agt_kb                                      /* 知识库 */
(
id              SERIAL                            NOT NULL PRIMARY KEY,
name            VARCHAR(256)                      NOT NULL, /* 知识库名称 */
description     VARCHAR(256)                          NULL, /* 知识库描述 */
user_id         VARCHAR(32)  DEFAULT '0'          NOT NULL, /* 用户标识 */
username        VARCHAR(64)                          NULL, /* 创建人姓名 */
isbase          SMALLINT        DEFAULT 0         NOT NULL, /* 基础知识库 */
created_at      TIMESTAMP       DEFAULT NOW()     NOT NULL  /* 创建时间 */
);/**/



CREATE TABLE cx_agt_session                                 /* 智能体会话 */
(
id              SERIAL                            NOT NULL PRIMARY KEY,
session_id      VARCHAR(128)                      NOT NULL, /* 会话标识 */
user_id         INTEGER                           NOT NULL, /* 用户标识 */
title           VARCHAR(512)                          NULL, /* 会话标题 */
model_name      VARCHAR(64)                          NULL, /* 模型名称 */
rols            VARCHAR(256)                          NULL, /* 角色名称 */
prompt_template VARCHAR(128)                          NULL, /* 提示词模板名 */
summary         TEXT                                  NULL, /* 对话摘要 */
summary_msg_idx INTEGER         DEFAULT 0         NOT NULL, /* 摘要消息索引 */
total_messages  INTEGER         DEFAULT 0         NOT NULL, /* 消息计数 */
token_count     INTEGER         DEFAULT 0         NOT NULL, /* Token数 */
created_at      TIMESTAMP       DEFAULT NOW()     NOT NULL, /* 创建时间 */
updated_at      TIMESTAMP       DEFAULT NOW()     NOT NULL, /* 更新时间 */
last_message_at TIMESTAMP       DEFAULT NOW()         NULL  /* 最后消息时间 */
);/**/

/**
智能体模块 字段配置脚本
*/
DELETE FROM cx_fld WHERE tabname='cx_agt_model';
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_model',    'model_key',       '模型标识',        1, 0, 1, 1, 1, 0, NULL,         1, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_model',    'name',            '模型名称',        1, 0, 2, 1, 1, 0, NULL,         1, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_model',    'provider',        '提供商',          6, 0, 3, 1, 1, 0, NULL,         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_model',    'api_base',        'API基础URL',      1, 0, 4, 1, 1, 1, NULL,         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_model',    'api_key',         'API密钥',         1, 0, 5, 1, 1, 1, NULL,         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_model',    'model_name',      '实际模型名',      1, 0, 6, 1, 1, 0, NULL,         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_model',    'model_type',      '模型类型',        6, 0, 7, 1, 1, 0, NULL,         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_model',    'max_tokens',      '最大输出Token数', 1, 1, 8, 1, 1, 0, '4096',       0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_model',    'context_window',  '上下文窗口大小',  1, 1, 9, 1, 1, 0, '128000',     0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_model',    'temperature',     '温度参数',        1, 1, 10, 1, 1, 0, '0.7',        0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_model',    'top_p',           'Top-P采样',       1, 1, 11, 1, 1, 0, '1.0',        0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_model',    'compress_ratio',  '压缩触发比例',    1, 1, 12, 1, 1, 0, '0.8',        0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_model',    'enable_thinking', '是否启用思考模式',2, 1, 13, 1, 1, 0, '0',          0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_model',    'enable_search',   '是否启用搜索增强',2, 1, 14, 1, 1, 0, '0',          0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_model',    'extra_body',      '额外请求体参数',  1, 0, 15, 1, 1, 1, NULL,         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_model',    'timeout',         '请求超时(毫秒)',  1, 1, 16, 1, 1, 0, '60000',      0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_model',    'retry_times',     '重试次数',        1, 1, 17, 1, 1, 0, '3',          0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_model',    'is_default',      '默认模型?',       2, 1, 18, 1, 1, 0, '0',          0, 0, '{"visual":"1Success"}');
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_model',    'icon',            '图标',            1, 0, 19, 1, 1, 1, NULL,         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_model',    'disabled',        '状态',            2, 1, 0,  0, 0, 0, '0',          0, 0, '{"visual":"0Success"}');

DELETE FROM cx_fld WHERE tabname='cx_agt_mcpserver';
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_mcpserver','server_key',      '服务器标识',      1, 0, 1, 1, 1, 0, NULL,         1, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_mcpserver','name',            '服务器名称',      1, 0, 2, 1, 1, 0, NULL,         1, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_mcpserver','description',     '功能描述',        1, 0, 3, 1, 1, 0, NULL,         0, 0, '{"rows":4}');
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_mcpserver','config',          '连接配置',        1, 0, 4, 1, 1, 0, NULL,         0, 0, '{"rows":10}');
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_mcpserver','icon',            '图标',            1, 0, 5, 1, 1, 1, NULL,         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_mcpserver','disabled',        '状态',            2, 1, 0, 0, 0, 0, '0',          0, 0, '{"visual":"0Success"}');

DELETE FROM cx_fld WHERE tabname='cx_agt_role';
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_role',     'role_key',        '角色标识',        1, 0, 1, 1, 1, 0, NULL,         1, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_role',     'name',            '角色名称',        1, 0, 2, 1, 1, 0, NULL,         1, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_role',     'description',     '职责描述',        1, 0, 3, 1, 1, 0, NULL,         0, 0, '{"rows":4}');
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_role',     'system_prompt',   '系统提示词',      1, 0, 4, 1, 1, 0, NULL,         0, 0, '{"rows":8}');
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_role',     'prompt_template', '提示词模板名',    1, 0, 5, 1, 1, 1, NULL,         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_role',     'max_iters',       '最大迭代次数',    1, 1, 6, 1, 1, 0, '15',         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_role',     'mcp_servers',     'MCP服务器列表',   1, 0, 7, 1, 1, 1, NULL,         0, 0, '{"rows":4}');
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_role',     'tools',           '工具列表',        1, 0, 8, 1, 1, 1, NULL,         0, 0, '{"rows":4}');
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_role',     'skills',          '技能列表',        1, 0, 9, 1, 1, 1, NULL,         0, 0, '{"rows":4}');
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_role',     'kbs',             '知识库列表',      1, 0, 10, 1, 1, 1, NULL,         0, 0, '{"rows":4}');
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_role',     'tool_permission', '工具权限',        1, 0, 11, 1, 1, 1, NULL,         0, 0, '{"rows":4}');
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_role',     'permission_mode', '权限模式',        6, 0, 12, 1, 1, 1, NULL,         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_role',     'icon',            '图标',            1, 0, 13, 1, 1, 1, NULL,         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('0', 'cx_agt_role',     'disabled',        '状态',            2, 1, 0, 0, 0, 0, '0',          0, 0, '{"visual":"0Success"}');

DELETE FROM cx_fld WHERE tabname='cx_agt_message';
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('99', 'cx_agt_message', 'session_id',      '会话标识',        1, 0, 1, 0, 0, 1, NULL,         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('99', 'cx_agt_message', 'rol',             '消息角色',        6, 0, 2, 0, 0, 1, NULL,         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('99', 'cx_agt_message', 'content',         '消息文本',        1, 0, 3, 0, 0, 1, NULL,         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('99', 'cx_agt_message', 'msg_type',        '消息类型',        6, 0, 4, 0, 0, 1, NULL,         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('99', 'cx_agt_message', 'metadata',        '元数据',          1, 0, 5, 0, 0, 1, NULL,         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('99', 'cx_agt_message', 'token_count',     'Token数',         1, 1, 6, 0, 0, 1, NULL,         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('99', 'cx_agt_message', 'msg_index',       '对话摘要',        1, 1, 7, 0, 0, 1, NULL,         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('99', 'cx_agt_message', 'created_at',      '创建时间',        5, 0, 10, 0, 0, 1, NULL,         0, 0, NULL);

DELETE FROM cx_fld WHERE tabname='cx_agt_kb';
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('99', 'cx_agt_kb',       'name',            '知识库名称',      1, 0, 1, 1, 1, 0, NULL,         1, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('99', 'cx_agt_kb',       'description',     '知识库描述',      1, 0, 3, 1, 1, 0, NULL,         0, 0, '{"rows":8}');
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('99', 'cx_agt_kb',       'user_id',         '用户标识',        1, 1, 0, 1, 1, 1, '{_userId}',  0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('99', 'cx_agt_kb',       'username',        '创建人姓名',      1, 0, 2, 1, 1, 1, '{_userName}',1, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('99', 'cx_agt_kb',       'isbase',          '基础知识库?',     2, 1, 5, 1, 1, 1, '0',          0, 0, '{"visual":"1Success"}');
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('99', 'cx_agt_kb',       'created_at',      '创建时间',        5, 0, 6, 0, 0, 1, '{now}',      0, 0, '{"format":"Datetime"}');

DELETE FROM cx_fld WHERE tabname='cx_agt_session';
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('99', 'cx_agt_session',  'session_id',      '会话标识',        1, 0, 1, 0, 0, 1, NULL,         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('99', 'cx_agt_session',  'title',           '会话标题',        1, 0, 3, 0, 0, 1, NULL,         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('99', 'cx_agt_session',  'model_name',      '模型名称',        1, 0, 4, 0, 0, 1, NULL,         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('99', 'cx_agt_session',  'rols',            '角色名称',        1, 0, 5, 0, 0, 1, NULL,         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('99', 'cx_agt_session',  'prompt_template', '提示词模板名',    1, 0, 6, 0, 0, 1, NULL,         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('99', 'cx_agt_session',  'summary',         '对话摘要',        1, 0, 7, 0, 0, 1, NULL,         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('99', 'cx_agt_session',  'summary_msg_idx', '摘要消息索引',    1, 1, 8, 0, 0, 1, NULL,         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('99', 'cx_agt_session',  'total_messages',  '消息计数',        1, 1, 9, 0, 0, 1, NULL,         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('99', 'cx_agt_session',  'token_count',     'Token数',         1, 1, 10, 0, 0, 1, NULL,         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('99', 'cx_agt_session',  'created_at',      '创建时间',        5, 0, 11, 0, 0, 1, NULL,         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('99', 'cx_agt_session',  'updated_at',      '更新时间',        5, 0, 12, 0, 0, 1, NULL,         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('99', 'cx_agt_session',  'last_message_at', '最后消息时间',    5, 0, 13, 0, 0, 1, NULL,         0, 0, NULL);
INSERT INTO cx_fld(sys,tabname,colname,namec,disptype,isnum,disporder,newedit,editable,nullable,defval,qrylevel,ismcard,params) VALUES('99', 'cx_agt_session',  'user_id',         '用户标识',        1, 1, 2, 0, 0, 1, NULL,         0, 0, NULL);

/**
智能体模块 字段枚举值脚本
*/
DELETE FROM cx_fldvalue WHERE tabname='cx_agt_model';
INSERT INTO cx_fldvalue(sys,tabname,colname,disporder,dbvalue,disp,dispc) VALUES('0', 'cx_agt_model',    'is_default', 1, '0',    NULL,  '否');
INSERT INTO cx_fldvalue(sys,tabname,colname,disporder,dbvalue,disp,dispc) VALUES('0', 'cx_agt_model',    'is_default', 2, '1',    NULL,  '是');
INSERT INTO cx_fldvalue(sys,tabname,colname,disporder,dbvalue,disp,dispc) VALUES('0', 'cx_agt_model',    'model_type', 1, '文生文',     NULL, NULL);
INSERT INTO cx_fldvalue(sys,tabname,colname,disporder,dbvalue,disp,dispc) VALUES('0', 'cx_agt_model',    'model_type', 2, '视觉多模态', NULL, NULL);
INSERT INTO cx_fldvalue(sys,tabname,colname,disporder,dbvalue,disp,dispc) VALUES('0', 'cx_agt_model',    'model_type', 3, '文生图',     NULL, NULL);
INSERT INTO cx_fldvalue(sys,tabname,colname,disporder,dbvalue,disp,dispc) VALUES('0', 'cx_agt_model',    'model_type', 4, '文生视频',   NULL, NULL);
INSERT INTO cx_fldvalue(sys,tabname,colname,disporder,dbvalue,disp,dispc) VALUES('0', 'cx_agt_model',    'model_type', 5, '词嵌入',     NULL, NULL);
INSERT INTO cx_fldvalue(sys,tabname,colname,disporder,dbvalue,disp,dispc) VALUES('0', 'cx_agt_model',    'model_type', 6, '重排',       NULL, NULL);
INSERT INTO cx_fldvalue(sys,tabname,colname,disporder,dbvalue,disp,dispc) VALUES('0', 'cx_agt_model',    'model_type', 7, '语音识别',   NULL, NULL);
INSERT INTO cx_fldvalue(sys,tabname,colname,disporder,dbvalue,disp,dispc) VALUES('0', 'cx_agt_model',    'model_type', 8, '语音合成',   NULL, NULL);

DELETE FROM cx_fldvalue WHERE tabname='cx_agt_role';
INSERT INTO cx_fldvalue(sys,tabname,colname,disporder,dbvalue,disp,dispc) VALUES('0', 'cx_agt_role',     'permission_mode', 1, 'bypass',   NULL, 'bypass');
INSERT INTO cx_fldvalue(sys,tabname,colname,disporder,dbvalue,disp,dispc) VALUES('0', 'cx_agt_role',     'permission_mode', 2, 'default',  NULL, 'default');
INSERT INTO cx_fldvalue(sys,tabname,colname,disporder,dbvalue,disp,dispc) VALUES('0', 'cx_agt_role',     'permission_mode', 3, 'dont_ask', NULL, 'dont_ask');

DELETE FROM cx_fldvalue WHERE tabname='cx_agt_message';
INSERT INTO cx_fldvalue(sys,tabname,colname,disporder,dbvalue,disp,dispc) VALUES('0', 'cx_agt_message',  'rol',      1, 'user',      NULL, NULL);
INSERT INTO cx_fldvalue(sys,tabname,colname,disporder,dbvalue,disp,dispc) VALUES('0', 'cx_agt_message',  'rol',      2, 'assistant', NULL, NULL);
INSERT INTO cx_fldvalue(sys,tabname,colname,disporder,dbvalue,disp,dispc) VALUES('0', 'cx_agt_message',  'rol',      3, 'system',    NULL, NULL);
INSERT INTO cx_fldvalue(sys,tabname,colname,disporder,dbvalue,disp,dispc) VALUES('0', 'cx_agt_message',  'rol',      4, 'tool',      NULL, NULL);
INSERT INTO cx_fldvalue(sys,tabname,colname,disporder,dbvalue,disp,dispc) VALUES('0', 'cx_agt_message',  'msg_type', 1, 'text',       NULL, NULL);
INSERT INTO cx_fldvalue(sys,tabname,colname,disporder,dbvalue,disp,dispc) VALUES('0', 'cx_agt_message',  'msg_type', 2, 'tool_call',  NULL, NULL);
INSERT INTO cx_fldvalue(sys,tabname,colname,disporder,dbvalue,disp,dispc) VALUES('0', 'cx_agt_message',  'msg_type', 3, 'tool_result',NULL, NULL);
INSERT INTO cx_fldvalue(sys,tabname,colname,disporder,dbvalue,disp,dispc) VALUES('0', 'cx_agt_message',  'msg_type', 4, 'thinking',   NULL, NULL);

DELETE FROM cx_fldvalue WHERE tabname='cx_agt_kb';
INSERT INTO cx_fldvalue(sys,tabname,colname,disporder,dbvalue,disp,dispc) VALUES('0', 'cx_agt_kb',       'isbase',   1, '0',    NULL,  '否');
INSERT INTO cx_fldvalue(sys,tabname,colname,disporder,dbvalue,disp,dispc) VALUES('0', 'cx_agt_kb',       'isbase',   2, '1',    NULL,  '是');


/**
智能体模块 索引脚本
*/

DROP INDEX IF EXISTS cx_agt_model_key;
DROP INDEX IF EXISTS cx_agt_model_disabled;
DROP INDEX IF EXISTS cx_agt_mcpserver_key;
DROP INDEX IF EXISTS cx_agt_mcpserver_disabled;
DROP INDEX IF EXISTS cx_agt_role_key;
DROP INDEX IF EXISTS cx_agt_role_disabled;
DROP INDEX IF EXISTS cx_agt_message_session_id;
DROP INDEX IF EXISTS cx_agt_kb_name;



CREATE UNIQUE INDEX cx_agt_model_key           ON cx_agt_model(model_key);/**/
CREATE        INDEX cx_agt_model_disabled      ON cx_agt_model(disabled);/**/

CREATE UNIQUE INDEX cx_agt_mcpserver_key       ON cx_agt_mcpserver(server_key);/**/
CREATE        INDEX cx_agt_mcpserver_disabled  ON cx_agt_mcpserver(disabled);/**/

CREATE UNIQUE INDEX cx_agt_role_key            ON cx_agt_role(role_key);/**/
CREATE        INDEX cx_agt_role_disabled       ON cx_agt_role(disabled);/**/

CREATE        INDEX cx_agt_message_session_id  ON cx_agt_message(session_id);/**/

CREATE UNIQUE INDEX cx_agt_kb_name             ON cx_agt_kb(name);/**/


/**
智能体模块 实体配置脚本
*/
DELETE FROM cx_entity WHERE name IN ('cx_agt_model','cx_agt_mcpserver','cx_agt_role','cx_agt_session','cx_agt_message','cx_agt_kb');
INSERT INTO cx_entity(name,namec,type,major,minor,domains,tabgrp,glmaj,glmin,log,params) VALUES('cx_agt_model',    '模型',          1, 99, 80, 99, NULL, 0, 0, 1, '{"defval":"{name}"}');
INSERT INTO cx_entity(name,namec,type,major,minor,domains,tabgrp,glmaj,glmin,log,params) VALUES('cx_agt_mcpserver','MCP服务器',     1, 99, 81, 99, NULL, 0, 0, 1, '{"defval":"{name}"}');
INSERT INTO cx_entity(name,namec,type,major,minor,domains,tabgrp,glmaj,glmin,log,params) VALUES('cx_agt_role',     '智能体角色',     1, 99, 82, 99, NULL, 0, 0, 1, '{"defval":"{name}"}');
INSERT INTO cx_entity(name,namec,type,major,minor,domains,tabgrp,glmaj,glmin,log,params) VALUES('cx_agt_session',  '智能体会话',     1, 99, 83, 99, NULL, 0, 0, 1, NULL);
INSERT INTO cx_entity(name,namec,type,major,minor,domains,tabgrp,glmaj,glmin,log,params) VALUES('cx_agt_message',  '会话消息',       1, 99, 84, 99, NULL, 0, 0, 1, NULL);
INSERT INTO cx_entity(name,namec,type,major,minor,domains,tabgrp,glmaj,glmin,log,params) VALUES('cx_agt_kb',       '知识库',         1, 99, 85, 99, NULL, 0, 0, 1, NULL);
