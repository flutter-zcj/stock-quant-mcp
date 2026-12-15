-- PostgreSQL 一次性初始化（开发库 127.0.0.1:15432/gisgxdh）
--
-- 背景：业务表位于 schema `zgis`（属主 zgis），应用账号 `gisgxdh` 对既有
-- `zgis.cx_agt_*`（除 cx_agt_run）没有任何权限。因此本工程在自己的 schema
-- `zgis` 中建智能体/插件等自有表，业务表仍通过 search_path 回落到 zgis。
--
-- 用法（用应用账号执行）：
--   psql "host=127.0.0.1 port=15432 dbname=gisgxdh user=gisgxdh password=<your-password>" \
--        -f scripts/pg_bootstrap.sql
--
-- 表结构由应用启动时 create_all 创建，本脚本只做 schema 与必要的基础数据。
-- 若后续 DBA 把 zgis.cx_agt_* 授权/改属主给 gisgxdh，可去掉 .env.* 中的
-- db_schema / db_search_path，直接复用既有表。

CREATE SCHEMA IF NOT EXISTS zgis;

COMMENT ON SCHEMA zgis IS '养殖 MCP 后端自用 schema（智能体、插件平台表）';

-- 默认模型（DeepSeek）；需先启动一次应用以完成建表
-- 或直接执行：psql ... -c "set search_path to zgis" -f module_agent/sql/postgresql/002_seed_model.sql
