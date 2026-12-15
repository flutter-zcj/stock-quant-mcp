# 养殖（zgis）MCP 服务后端

## 一、项目定位

- 对外提供 **MCP 服务接口**，并作为公司 AI 的接入网关（智能体运行时 + 模型/MCP 注册中心）
- 业务能力：
  - `module_zgis_data`：**通用数据服务**（`cx_entity` / `cx_fld` 元数据驱动的动态查询、增删改、批量、存储过程、分页统计）
    > 实现已抽到共享内核 **`packages/zgis-data-core`**（`import zgis_data_core`），本工程只保留
    > `module_zgis_data/controller/` 这一层 HTTP 接口；`zgis-seed-mcp` 也复用同一个包。
    >
  - `module_agent`：**AI 智能体**（模型、角色、MCP 服务器、知识库、会话、SSE 事件流、HITL）
  - `plugins/core`：**插件运行时**（发现 → 校验 → 安装 → 启用 → 升级 → 停用 → 物理清理，含路由/Hook 注入与 migration）
  - `cli`：**`ruoyi` 命令行**（`app run`、`plugin install|list|enable|disable|purge`、`cache`、`db` 等）
- 支持 **MySQL / PostgreSQL** 双数据库，两套 Dockerfile + compose 编排

> 本工程由参考工程 `../backend`（RuoYi-FastAPI 全量版）裁剪而来：框架层与插件运行时保持一致，
> 去掉了内置账号体系（`module_admin` 目录及菜单/角色/定时任务模型已整体移除）、任务调度器
> （`config/scheduler`）、代码生成与测试套件。

## 二、目录结构

```
backend/
├── app.py                     # 启动入口（python app.py [--env mysql]）
├── server.py                  # 应用装配：中间件/异常/路由/生命周期/插件运行时
├── common/                    # 框架公共层（路由自动注册、DB 会话依赖、上下文、常量）
│   ├── router.py              # APIRouterPro + 扫描 */controller/*.py 自动注册
│   └── aspect/db_session.py   # DBSessionDependency -> DataSourceRegistry 会话
├── config/                    # env / database（多数据源）/ get_redis / lifecycle
├── utils/                     # 日志、响应、时区、文档、加解密等工具
├── exceptions/                # 业务异常与全局异常处理
├── middlewares/               # 上下文/跨域/Gzip/Trace/传输加密/根路径兼容
├── sub_applications/          # 静态文件子应用
├── module_zgis_data/          # 通用数据服务（controller/dao/service/manager/utils/constant）
├── module_agent/              # 智能体（controller/dao/service/utils/entity/sql）
├── plugins/
│   ├── core/                  # 插件运行时（discovery/manifest/validation/lifecycle/runtime/management）
│   └── demo_hello/            # 最小示例插件（安装后暴露 GET /demo_hello/hello）
├── cli/                       # ruoyi 命令行（groups: app/plugin/cache/db/crypto/dev/completion/tui...）
# 共享内核在仓库根：../packages/zgis-data-core（backend 与 zgis-seed-mcp 共用）
├── scripts/smoke_test.sh      # 冒烟测试脚本
├── requirements.txt           # MySQL 版依赖
├── requirements-pg.txt        # PostgreSQL 版依赖
├── Dockerfile                 # MySQL 版镜像
├── Dockerfile.pg              # PostgreSQL 版镜像
├── docker-compose.yml         # my / pg 两套 profile
└── .env.dev / .env.mysql / .env.dockermy / .env.dockerpg
```

## 三、本地开发环境

| 项目            | 路径 / 地址                                                            |
| --------------- | ---------------------------------------------------------------------- |
| 工程代码        | `/Users/zcj/D/work_zbcx/HTML5/code/养殖/backend`                     |
| Python 虚拟环境 | `/Users/zcj/D/work_zbcx/Python/env/env_ruoyi`（Python 3.13）         |
| Redis 安装目录  | `/Users/zcj/D/software/redis-6.2.6`                                  |
| 应用地址        | http://127.0.0.1:9099                                                  |
| Swagger         | http://127.0.0.1:9099/docs                                             |
| 健康检查        | http://127.0.0.1:9099/health                                           |
| CLI             | `env_ruoyi/bin/ruoyi`（已 `pip install -e .`，需在工程根目录执行） |

### 1. 启动 Redis

```bash
cd /Users/zcj/D/software/redis-6.2.6
./start.sh
./src/redis-cli -p 6379 ping   # PONG
```

### 2. 启动后端

```bash
cd /Users/zcj/D/work_zbcx/HTML5/code/养殖/backend

# 默认：PostgreSQL 真实开发库（读取 .env.dev）
/Users/zcj/D/work_zbcx/Python/env/env_ruoyi/bin/python app.py

# 切换到 MySQL 远端库（读取 .env.mysql）
/Users/zcj/D/work_zbcx/Python/env/env_ruoyi/bin/python app.py --env mysql

# 临时改端口（环境变量优先级高于 .env 文件）
APP_PORT=9098 /Users/zcj/D/work_zbcx/Python/env/env_ruoyi/bin/python app.py
```

启动成功日志：`🚀 zgis-mcp-backend启动成功`，其前会输出插件运行时摘要
（`✅ 插件运行时启动完成：role=writer|reader，enabled=demo_hello|none`）。

### 3. 停止 / 依赖安装

```bash
lsof -nP -iTCP:9099 -sTCP:LISTEN     # 查 PID
kill <PID>

PIP=/Users/zcj/D/work_zbcx/Python/env/env_ruoyi/bin/pip
$PIP install -r requirements.txt       # MySQL
$PIP install -r requirements-pg.txt    # PostgreSQL（额外 asyncpg / psycopg2-binary）
$PIP install -e ../packages/zgis-data-core  # 共享内核（必装，PyPI 无此包，在仓库根 packages/）
```

> `zgis-data-core` 是 `module_zgis_data` 去掉 controller 后的实现，位于仓库根
> `packages/zgis-data-core`，backend 与 `zgis-seed-mcp` 共用这一份。改内核代码后无需重装
> （editable 安装）；容器内由 Dockerfile 的 `pip install /tmp/zgis-data-core` 完成，
> 因此 Docker 构建上下文改为仓库根（`context: ..`），由根目录 `.dockerignore` 白名单控制。

## 四、环境文件与数据库切换

| 文件              | 数据库                                                          | 适用场景                                         |
| ----------------- | --------------------------------------------------------------- | ------------------------------------------------ |
| `.env.dev`      | **PostgreSQL 真实开发库** `127.0.0.1:15432/gisgxdh` | 本地开发默认（`python app.py`）                |
| `.env.mysql`    | MySQL `mysql6.sqlpub.com:3311/ruyifastapi`                    | 需要对比/回退时（`python app.py --env mysql`） |
| `.env.dockermy` | MySQL `mysql:3306/zgis`                                       | 容器内（compose profile my）                     |
| `.env.dockerpg` | PostgreSQL `postgres:5432/gisgxdh`                            | 容器内（compose profile pg）                     |

`DB_SOURCES` 支持多数据源（`primary` 为默认）；`db_required=false` 表示该源不可用时降级启动。

### PG 真实开发库的 schema 隔离（重要）

| 事实         | 说明                                                                                                                                                                 |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 业务表位置   | schema `zgis`（269 张表，属主 `zgis`，如 `cx_entity`/`cx_fld`/`env_sensor`）                                                                               |
| 权限边界     | 应用账号 `gisgxdh` 对既有 `zgis.cx_agt_model/role/mcpserver/session/message/kb` **无任何权限**（连 SELECT 都没有）；`zgis.cx_agt_run` 属主是 `gisgxdh` |
| 解决方式     | 本工程自有表建在独立 schema **`zgis`**，通过连接参数 `search_path=zgis` 解析：自有表命中 `zgis`，业务表回落到 `zgis`                           |
| 一次性初始化 | `psql "... user=gisgxdh" -f scripts/pg_bootstrap.sql`（仅建 schema，表由启动时 `create_all` 创建）                                                               |
| 默认模型     | 建表后执行 `set search_path to zgis;` 再跑 `module_agent/sql/postgresql/002_seed_model.sql`                                                                     |

对应配置项（`DB_SOURCES.primary`）：

```jsonc
"db_search_path": "zgis",   // PG 专用：schema 解析顺序
"db_schema": "zgis"              // PG 专用：本工程自有表建在此 schema
```

> 若后续 DBA 把 `zgis.cx_agt_*` 授权或改属主给 `gisgxdh`，删掉这两个配置项即可直接复用既有表。
> MySQL 环境不需要这两个配置（留空按默认库处理）。

## 五、接口清单

### 1. 通用数据服务（前缀 `/zgis/DataSvr`）

| 接口                                                      | 说明                                          |
| --------------------------------------------------------- | --------------------------------------------- |
| `POST /query`                                           | 单表/联合/内置 SQL 查询（条件、分页、部分列） |
| `POST /queryAll`、`/queryId`、`/queryId0`           | 查询全部、按主键查询                          |
| `POST /querySql`、`/querySeq`、`/stat`              | 自定义 SQL、序列、统计                        |
| `POST /insertWithId`、`/insertNoId`、`/insertsNoId` | 单条/批量新增                                 |
| `POST /update`、`/updates`、`/del`、`/dels`       | 修改与删除                                    |
| `POST /batch`、`/callProc`                            | 事务批处理、存储过程                          |
| `GET/POST /init`                                        | 加载/刷新 `cx_*` 表缓存                     |

参数约定：`_major` / `_minor` 定位实体（对应 `cx_entity.major/minor`），`pageno` / `pagesize`
分页，`cols` 指定列，`orderby` 排序。

```bash
curl -s -X POST http://127.0.0.1:9099/zgis/DataSvr/query \
  -H 'Content-Type: application/json' \
  -d '{"_major":99,"_minor":4,"pageno":1,"pagesize":2}'
```

> 实体不存在时返回 `{"code":500,"msg":"{errNoEntity}"}`（与 Java 侧国际化占位符一致）。

### 2. 智能体（前缀 `/agent`）

| 接口                                                                                     | 说明                          |
| ---------------------------------------------------------------------------------------- | ----------------------------- |
| `POST /agent/api_model/{list,add,update,delete}`                                       | 模型管理（DeepSeek 等）       |
| `POST /agent/api_role/{...}`                                                           | 角色（系统提示词 + 绑定 MCP） |
| `POST /agent/api_mcp/{list,get_tools,add,update,delete}`                               | MCP 服务器登记与工具发现      |
| `POST /agent/api_kb/{...}`、`/api_skill/list`、`/api_tool/list`、`/api/list_all` | 知识库/技能/工具/引导聚合     |
| `POST /agent/api_session/{list,query_history,delete,get_status}`                       | 会话管理                      |
| `POST /agent/api_agent/{run_agent_task,stop_task,stream_events,stream_status}`         | 任务与 SSE 事件流             |
| `POST /agent/api_agent_multi/run_multi_agent`                                          | 多智能体协作                  |
| `POST /agent/api_hitl/submit_user_decision`                                            | 人工介入决策                  |

```bash
B=http://127.0.0.1:9099/agent
curl -s -X POST $B/api_agent/run_agent_task -H 'Content-Type: application/json' \
  -d '{"session_id":"t1","message":[{"role":"user","content":"你好"}],"model":"deepseek-flash"}'
curl -sN -X POST $B/api_agent/stream_events -H 'Content-Type: application/json' \
  -d '{"session_id":"t1","since_seq":0,"isstream":true}'
```

### 3. MCP 服务器接入

`cx_agt_mcpserver.config` 存 JSON，三种写法：

```jsonc
{"url":"http://127.0.0.1:38007/mcp","transport":"streamable-http"}   // 远程 HTTP（推荐）
{"url":"http://x.x.x.x:9100/sse","transport":"sse"}                      // SSE
{"command":"npx","args":["-y","@modelcontextprotocol/server-filesystem","/tmp"]}  // 本地进程
```

运行时用 agno `MCPTools` 连接，工具名注入为 `mcp__<server_key>__<tool>`；
`run_agent_task` 传 `mcp_servers:["server_key"]`，或在角色的 `mcp_servers` 字段预置（逗号分隔）。

## 六、插件运行时与 CLI

### 1. 运行时机制

| 环节     | 说明                                                                                              |
| -------- | ------------------------------------------------------------------------------------------------- |
| 发现     | 扫描 `plugins/<id>/plugin.yaml`，校验清单（`backend.module` 必须为 `plugins.<id>`）         |
| 结构校验 | controller 路由前缀必须落在 `/<id>` 或 `/plugin/<id>` 命名空间内                              |
| 安装     | 写 `sys_plugin`，执行 `migrations/`、`seeds/`、安装钩子与依赖检查                           |
| 启用     | 置 `enabled=0`，注入 controller 路由（带 `PluginEnabledDependency` 守卫）与生命周期 Hook      |
| 启动协调 | 同一发布代际（源码指纹）只有一个 worker 做启动期写库（writer），其余 reader 复用 Redis ready 标记 |
| 清理     | `purge` 删除菜单关联/配置/migration 历史/插件状态记录（保留源码目录）                           |

平台表：`sys_plugin`、`sys_plugin_menu`、`sys_plugin_migration`、`sys_plugin_config`、
`sys_plugin_operation_log`。

### 2. 常用 CLI 命令

```bash
cd /Users/zcj/D/work_zbcx/HTML5/code/养殖/backend
R=/Users/zcj/D/work_zbcx/Python/env/env_ruoyi/bin/ruoyi

$R plugin list                    # 本地插件列表（含 DB 安装状态）
$R plugin check demo_hello        # 依赖/结构/菜单冲突检查
$R plugin install demo_hello --yes
$R plugin enable demo_hello --yes
$R plugin disable demo_hello --yes
$R plugin purge demo_hello --yes  # 物理清理平台元数据（保留源码目录）
$R plugin migration-list demo_hello
$R cache keys                     # Redis 缓存查看
```

### 3. 示例插件（`plugins/demo_hello`）

最小可用模板，装好后暴露 `GET /demo_hello/hello`：

```bash
$R plugin install demo_hello --yes && $R plugin enable demo_hello --yes
# 重启应用后（路由在启动期注入）
curl -s http://127.0.0.1:9099/demo_hello/hello
# {"ret":0,"data":{"message":"hello from demo_hello plugin"}}
```

自建插件可参考它的 `plugin.yaml` + `controller/` 结构，或用 `ruoyi plugin create` 生成模板。

### 4. 已裁剪能力（使用限制）

- **`plugins/ai`（旧 AI 管理插件）未引入**：它依赖 `common.aspect.interface_auth` / `pre_auth` /
  `module_admin.entity.vo.user_vo` 整套账号与鉴权栈，能力已由 `module_agent` 承接。远端库中
  `ai` / `agent` 两条历史插件记录仍在，源码目录缺失时运行时会自动跳过（启动日志 `enabled=none`）。
- **CLI 部分子命令不可用**：`config`、`gen`、`job`、`ops` 依赖已移除的 `module_admin` 与
  `config/scheduler`，执行会提示 `ModuleNotFoundError`；`app`、`plugin`、`cache`、`db`、
  `crypto`、`dev`、`tui` 正常。
- **`module_admin/` 已整体删除**：`sys_menu` / `sys_role` / `sys_role_dept` / `sys_role_menu` /
  `sys_job` / `sys_job_log` 六张表不再定义、不再建表；插件 manifest 中的 `frontend.menus` 与
  `backend.jobs` 声明仍会解析与校验，但不再写入数据库（无对应落库实现）。

## 七、数据依赖

| 依赖                                                                                                          | 说明                                                                                      |
| ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `cx_entity` / `cx_fld` / `cx_sqlexp` / `cx_sqlpro` / `cx_fldvalue` / `cx_syscfg` / `cx_usersql` | 数据服务元数据，启动时加载进 Redis（PG 实测 7 张表）                                      |
| `cx_agt_*`（model/role/mcpserver/session/message/run/kb）                                                   | 智能体运行数据，启动时 `create_all` 兜底建表（PG 下建于 `zgis`，MySQL 下建于默认库） |
| `sys_plugin` / `sys_plugin_config` / `sys_plugin_migration` / `sys_plugin_operation_log`              | 插件平台表，启动时 `create_all` 兜底建表                                                |

> 智能体表的唯一键/索引已与 `module_agent/sql/*/001_init.sql` 对齐（`model_key`、`server_key`、
> `role_key`、`kb.name`、`session_id` 唯一；消息/会话/运行实例带查询索引），因此 ORM 建表与
> 手写 DDL 两条路径结构一致，`002_seed_model.sql` 的 `ON CONFLICT (model_key)` 可直接使用。

Redis 用途：`cx_*` 表缓存、智能体会话状态与事件流（Stream）、插件启动 ready 标记与生命周期锁、接口日志缓冲。

## 八、Docker 部署

```bash
# ① compose（在 backend/ 下执行，compose 已把构建上下文指向仓库根）
cd /Users/zcj/D/work_zbcx/HTML5/code/养殖/prjtmpl/backend
docker compose --profile my up -d --build      # redis + mysql + app-my
docker compose --profile pg up -d --build      # redis + postgres + app-pg

# ② 单独构建镜像（必须在仓库根 prjtmpl/ 执行，上下文要包含 packages/zgis-data-core）
cd /Users/zcj/D/work_zbcx/HTML5/code/养殖/prjtmpl
docker build -f backend/Dockerfile    -t zgis-mcp-backend:my .
docker build -f backend/Dockerfile.pg -t zgis-mcp-backend:pg .
```

> 构建上下文从 `backend/` 改成了仓库根，由根目录 `.dockerignore` 用白名单
> （`*` + `!backend` + `!packages`）控制，前端 `node_modules` 不会进入上下文。

- 镜像基于 `python:3.13-slim`，内置 `HEALTHCHECK` → `/health`，并安装 `ruoyi` CLI：
  `docker exec -it zgis-backend-my ruoyi plugin list --env dockermy`
- 容器内数据库/Redis 用**服务名**寻址（`mysql` / `postgres` / `redis`），见 `.env.dockermy`、`.env.dockerpg`
- MySQL 首次建卷执行 `module_agent/sql/mysql/*.sql`；`cx_*` 业务元数据表需另行导入

## 九、冒烟测试

```bash
chmod +x scripts/smoke_test.sh
BASE=http://127.0.0.1:9099 ./scripts/smoke_test.sh
```

覆盖：健康检查 → 数据服务查询 → 模型/MCP 列表 → 真实 AI 任务 → SSE 事件流 → 会话历史。

## 十、常见问题

1. **返回 `{errNoEntity}`**：`cx_entity` 无对应 `major/minor`。用 `queryAll` 查 `_major=99&_minor=4`
   （`cx_entity` 本身）确认真实主副号。
2. **PG 上报 `对表 cx_agt_model 权限不够`**：说明连接 `search_path` 命中了 `zgis` 下无权限的旧表。
   确认 `DB_SOURCES.primary` 已配 `db_search_path=zgis` 与 `db_schema=zgis`，且已执行
   `scripts/pg_bootstrap.sql` 建好 schema；手动跑建表/种子脚本时先 `set search_path to zgis;`。
3. **`数据源 xxx 连接检查失败`**：检查 `DB_SOURCES` 主机/端口/账号；非必需源设 `db_required=false`。
4. **session timezone 报错**：要求数据库会话时区为 UTC（MySQL `init_command`、PG `server_settings` 强制）。
5. **插件装好了但路由 404**：路由在**启动期**注入，启用后需重启应用；另外源码变化会更换启动代际
   （generation），旧 ready 标记不再命中，会重新执行启动写入。
6. **`ruoyi` 提示"需在 ruoyi-fastapi-backend 目录下执行"**：CLI 用 `app.py` + `config/env.py` + `cli/`
   三者判定项目根，必须在 `backend` 根目录执行。
7. **Redis 缓存陈旧**：`redis-cli -p 6379 -n 2 FLUSHDB`，或 `POST /zgis/DataSvr/init`。

## 十一、环境变量速查

| 变量                                   | 说明                                               |
| -------------------------------------- | -------------------------------------------------- |
| `APP_ENV` / `--env`                | 选择 `.env.{env}` 文件                           |
| `APP_ROOT_PATH`                      | 反向代理前缀，默认 `/dev-api`                    |
| `APP_PORT` / `APP_RELOAD`          | 端口 9099；热重载（生产置 false）                  |
| `APP_DEFAULT_ENABLED_PLUGINS`        | 首次启动默认安装并启用的插件（逗号分隔，当前为空） |
| `DB_SOURCES` / `DB_DEFAULT_SOURCE` | 数据源 JSON 与默认源名（`primary`）              |
| `REDIS_HOST/PORT/PASSWORD/DATABASE`  | Redis 连接，默认库 `2`                           |
| `LOG_MASK_ENABLED`                   | 日志脱敏开关                                       |
