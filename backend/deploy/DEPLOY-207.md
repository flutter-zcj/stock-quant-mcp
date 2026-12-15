# zgis-mcp-backend 部署说明（207）

## 一、概览

| 项 | 值 |
| --- | --- |
| 部署目录 | `/zbcx/docker/compose/app/zgis_mcp_backend/` |
| 容器名 | `zgis-mcp-backend` |
| 镜像 | `zgis-mcp-backend:1.10.0-261208`（679MB） |
| 端口 | 宿主 `19099` → 容器 `9099` |
| 对外地址 | `http://127.0.0.1:19099`（健康检查 `/health`，文档 `/docs`） |
| 数据库 | PostgreSQL 16 @ `127.0.0.1:15432`，库 `gisgxdh`，schema `zgis` |
| Redis | `127.0.0.1:6379`，db 2（与 zgis-seed-mcp 共用） |
| 基础镜像 | `python:3.13-slim`（118MB，经 daocloud 镜像站拉取后打本地 tag） |

## 二、目录结构

```
zgis_mcp_backend/
├── Dockerfile              # 源自 backend/Dockerfile.pg，CMD 改为 --env prod
├── docker-compose.yml      # 单服务编排（不含 mysql/postgres/redis）
├── .dockerignore           # 排除 __pycache__/logs/backend/.env.*
├── deploy.sh               # 同步/上传/构建/自检/归档/清理
├── conf/
│   └── .env.prod           # 生产配置，挂载到 /app/.env.prod（只读）
├── backend/                # 源码（构建上下文）
├── packages/zgis-data-core # 共享内核
└── logs/                   # 运行日志（挂载到 /app/logs）
```

这份结构的来源是 **`backend/deploy/`**（与 `zgis-seed-mcp/deploy/` 完全同构）：
本地 `backend/deploy/` 就是 docker build 上下文，整包上传后成为服务器上的
`/zbcx/docker/compose/app/zgis_mcp_backend/`。两边的目录名差异只在于:
本地叫 `deploy/`，服务器按项目名命名。

`backend/deploy/` 里 `backend/` 与 `packages/` 是**源码快照**，由 `./deploy.sh sync`
从 `backend/` 与 `packages/zgis-data-core` 同步而来，不入库（见 `backend/.gitignore`）。
`conf/.env.prod` 同样不入库，由 `backend/.env.dev` 派生（改 5 处，见第五节）。

**为什么不用仓库自带的 `backend/docker-compose.yml`**：那个是带依赖服务的开发编排
（mysql / postgres / redis + profile 切换）。生产连的是现成基础设施（206 的 PG、201 的 Redis），
只保留单个应用服务，不重复起数据库和缓存。

## 三、部署步骤

在 `backend/deploy/` 下执行：

```bash
cd backend/deploy

./deploy.sh            # 一条命令：同步快照 → 上传 → 构建启动 → 自检（= all）
./deploy.sh sync       # 只同步源码到 deploy/backend 与 deploy/packages
./deploy.sh upload     # 只上传
./deploy.sh up         # 只构建启动（源码已归档时自动跳过 --build）
./deploy.sh verify     # 自检：容器状态 + 健康检查 + 关键配置
./deploy.sh archive    # 导出镜像到 /zbcx/docker/images
./deploy.sh clean      # 归档并删除构建源码
./deploy.sh logs       # 跟日志
```

手工等价命令（脚本不可用时）：

```bash
# 1. 同步快照
rsync -a --delete --exclude 'deploy' --exclude '.env.*' --exclude '__pycache__' \
      --exclude '*.egg-info' --exclude '.pytest_cache' --exclude '.ruff_cache' \
      --exclude 'logs' --exclude '.DS_Store' ../ ./backend/

# 2. 打包上传（COPYFILE_DISABLE=1 必加，否则 macOS 扩展属性副本变成垃圾文件）
COPYFILE_DISABLE=1 tar czf /tmp/backend_deploy.tgz -C . \
    --exclude '.DS_Store' --exclude '__pycache__' --exclude '._*' --exclude 'logs' .
r207 put /tmp/backend_deploy.tgz /tmp/backend_deploy.tgz
r207 exec "cd /zbcx/docker/compose/app/zgis_mcp_backend && tar xzf /tmp/backend_deploy.tgz -C . && rm -f /tmp/backend_deploy.tgz"

# 3. 构建启动 + 验证
r207 exec "cd /zbcx/docker/compose/app/zgis_mcp_backend && docker compose up -d --build"
curl -s http://127.0.0.1:19099/health
```

`r207` 是技能 `docker-deploy-207` 的远程执行脚本（`~/.workbuddy/skills/docker-deploy-207/scripts/r207`）。

> 注意：`./deploy.sh upload` 会整包覆盖服务器同目录，`conf/.env.prod` 也在包内。
> 若远程配置被单独改过，上传前先 `r207 get .../conf/.env.prod /tmp/remote.env` 比对，避免覆盖。

## 四、依赖冲突修正（重要）

首次构建失败：`ResolutionImpossible`。原因：

```
agno[mcp] 2.8.6 depends on fastmcp<4 and >=3.4.3
The user requested fastmcp==2.14.7
```

`requirements-pg.txt` / `requirements.txt` 原先同时固定 `fastmcp==2.14.7` 与 `agno[mcp]==2.8.6`，
两者版本区间无交集，**任何环境都不可能装成功**（本地环境应该是没按这个文件装全）。

修正：移除 `fastmcp==2.14.7` 与 `mcp==1.30.0` 两条硬钉版本，由 `agno[mcp]` 自行解析。
依据：全项目 `grep -rn "import fastmcp\|from fastmcp"` 无任何结果，MCP 客户端能力只经
`agno.tools.mcp.MCPTools` 使用，属于 agno 的 extra 职责。

实测解析结果：`fastmcp 3.4.13` + `mcp 1.30.0`（版本号巧合相同，但由 pip 决定而非硬钉）。

## 五、生产配置与开发配置的差异

`conf/.env.prod` 由 `backend/.env.dev` 复制后改 5 处：

| 配置项 | 开发值 | 生产值 | 原因 |
| --- | --- | --- | --- |
| `APP_ENV` | `dev` | `prod` | 环境标识，影响日志与插件策略 |
| `APP_RELOAD` | `true` | `false` | 生产禁止热重载 |
| `APP_ROOT_PATH` | `/dev-api` | `''` | 直连 19099，无反向代理前缀 |
| `REDIS_HOST` | `127.0.0.1` | `127.0.0.1` | 容器内 127.0.0.1 指向自己 |
| `LOG_INSTANCE_ID` | `dev` | `prod` | 日志实例标识 |

其余（`DB_SOURCES` 指向 206 的 PG、日志策略、OIDC 关闭、传输加密关闭）保持开发配置不变。
同步确认 `conf/.env.prod` 中已配置 `AGENT_FILE_STREAM_BASE` 与 `AGENT_FILE_STREAM_ORIGIN`（指向 ZGIS 文件服务，如 `http://127.0.0.1:18020/zgis/file/api/stream` 与 `http://127.0.0.1:18020/zgis`），确保容器内可直接拉取前端上传的 `file://temp:/...` 附件。

> 若将来走 Nginx 统一入口，把 `APP_ROOT_PATH` 改回 `/dev-api`（或对应前缀）并重启容器。

## 六、排查

| 现象 | 处理 |
| --- | --- |
| `ResolutionImpossible` | 见第四节，别再把 fastmcp 钉回 2.x |
| 容器 `unhealthy` | `curl -v http://127.0.0.1:19099/health`；`docker logs zgis-mcp-backend` |
| 日志出现 `数据源 primary 连接检查失败` | 确认 206 的 PG 可达、`conf/.env.prod` 里账号密码正确 |
| 启动即退出，日志无 `.env.prod` 相关内容 | 挂载丢失：`ls -l conf/.env.prod`，重新 `up -d` |
| `返回 {errNoEntity}` | `cx_entity` 无对应主副号，查 `_major=99&_minor=4` |
| 端口冲突 | 改 `docker-compose.yml` 的 `"19099:9099"` 后 `up -d` |

## 七、回滚

```bash
cd /zbcx/docker/compose/app/zgis_mcp_backend
# 方式一：改回上一个镜像 tag 后
docker compose up -d
# 方式二：从归档恢复
docker load -i /zbcx/docker/images/zgis-mcp-backend-1.10.0-261208.tar.gz
```

## 八、镜像归档

| 项 | 值 |
| --- | --- |
| 路径 | `/zbcx/docker/images/zgis-mcp-backend-1.10.0-261208.tar.gz` |
| 大小 | 232MB（镜像 679MB） |
| md5 | `5ae5b920d8276a8b720adc7873eeb329` |
| 校验 | `gzip -t` CRC 通过 |

恢复：`docker load -i /zbcx/docker/images/zgis-mcp-backend-1.10.0-261208.tar.gz`

## 九、变更记录

### 2026-12-08 首次部署

- 镜像 `zgis-mcp-backend:1.10.0-261208` 构建完成，容器 `Up (healthy)`，端口 `19099:9099`
- 修正 `requirements.txt` / `requirements-pg.txt` 的 fastmcp 与 agno 版本冲突（见第四节）
- 生产配置 `conf/.env.prod` 落地（见第五节）
- 镜像已归档并校验
- 启动日志确认：`cx_*` 7 张表预热成功（364ms），`zgis-mcp-backend启动成功`
- 与 `zgis-seed-mcp`（19110）共用同一套 PG 与 Redis，互不影响

### 2026-12-08 构建源码归档清理

镜像构建完成后归档删除构建原料，部署目录只留「镜像 + 运行时配置」：

```
build-src-1.10.0-261208.tar.gz     628K，521 个文件（backend/ + packages/）
conf/.env.prod                     运行时挂载
logs/                              运行时挂载
Dockerfile / docker-compose.yml / .dockerignore / deploy.sh / DEPLOY-207.md
```

**为什么可以删**：代码经 `COPY backend/ .` 固化在镜像的 `/app/`（如 `/app/config/env.py`，
属主 root、带构建时间戳），`pip install --no-deps .` 另把 `cli` 装进 site-packages；
容器运行只读镜像层，宿主源码只是 `docker build` 的上下文。
删除后容器未重启（`RestartCount=0`），`/health` 仍返回 200。

**注意必须整目录删**：Dockerfile 还要 `COPY backend/requirements-pg.txt`、`COPY backend/ .`，
以及 `pip install --no-deps .`（需要 `backend/pyproject.toml`）。只删 `config/` 之类的子目录
会留下一个"看起来干净、实际无法构建"的残骸。

**要重建镜像时**：

```bash
cd backend/deploy
./deploy.sh all          # 会自动重新 sync 源码 → 上传 → 构建，源码目录随即恢复
```

或服务器端解包后重建：

```bash
cd /zbcx/docker/compose/app/zgis_mcp_backend
tar xzf build-src-1.10.0-261208.tar.gz
docker compose up -d --build
```

`./deploy.sh up` 检测到源码缺失会自动跳过 `--build`、复用现有镜像，不会报错。
