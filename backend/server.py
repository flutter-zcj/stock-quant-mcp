"""应用装配入口。

本工程为「养殖（zgis）MCP 服务」后端，业务能力：
- ``module_zgis_data``：通用数据服务（cx_* 元数据驱动的动态查询/增删改）
- ``module_agent``：AI 智能体（模型/角色/MCP/会话/事件流）
- ``plugins/core``：插件运行时（发现/安装/启用/升级/卸载、路由与 Hook 注入）
- ``cli``：``ruoyi`` 命令行（app run / plugin install|list|enable / cache / db ...）

框架层（common/config/utils/exceptions/middlewares/sub_applications）与参考工程
``backend`` 保持一致；未引入内置账号体系，``module_admin`` 目录及菜单/角色/定时任务模型已整体移除。
"""

import asyncio
from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from common.router import auto_register_routers
from config.database import DataSourceRegistry
from config.env import AppConfig, DataBaseConfig
from config.get_redis import RedisUtil
from config.lifecycle import init_create_table
from exceptions.handle import handle_exception
from middlewares.handle import handle_middleware
from module_agent.entity.do import agent_do  # noqa: F401  # 导入以注册 ORM 模型元数据
from plugins.core.runtime.application import get_plugin_application_runtime
from utils.log_util import logger
from utils.server_util import APIDocsUtil, IPUtil
from zgis_data_core.logging import set_logger
from zgis_data_core.utils.db_type_util import DbTypeUtil


def _show_startup_addresses() -> None:
    """输出应用与接口文档访问地址。"""
    host = AppConfig.app_host
    port = AppConfig.app_port
    hosts = [IPUtil.get_local_ip(), *IPUtil.get_network_ips()] if host == '0.0.0.0' else [host]
    links = [f'🏠 应用: http://{item}:{port}' for item in hosts]
    if not AppConfig.app_disable_swagger:
        links.extend(f'📄 文档: http://{item}:{port}{APIDocsUtil.docs_url()}' for item in hosts)
    logger.opt(colors=True).info('启动地址:\n' + '\n'.join(f'  <cyan>{line}</cyan>' for line in links))


def _bind_shared_core() -> None:
    """把宿主的 logger 与数据源类型注入共享内核 zgis-data-core。

    内核包不依赖任何全局配置单例，这两项由宿主在启动时提供：
    - logger：让内核日志走本工程的 loguru（含 trace_id 等上下文）
    - db_type provider：让 ``DbTypeUtil.get_db_id()`` 无参调用时仍能取到默认数据源类型
    """
    set_logger(logger)
    DbTypeUtil.set_provider(lambda: DataBaseConfig.get_source(None).db_type)


async def _initialize_runtime(app: FastAPI) -> None:
    """初始化 Redis、数据源、平台表、插件运行时与 zgis 表缓存。"""
    _bind_shared_core()
    await RedisUtil.check_redis_connection(app.state.redis, log_enabled=True)
    await DataSourceRegistry.initialize(log_enabled=True)

    plugin_runtime = get_plugin_application_runtime()
    plugin_runtime.prepare_metadata(app)

    await init_create_table(stage='platform', log_success_enabled=True)

    async def create_plugin_entity_tables() -> None:
        """在插件实体导入后同步插件表。"""
        await init_create_table(stage='plugin_entities', log_success_enabled=True)

    await plugin_runtime.startup(app, create_tables=create_plugin_entity_tables)
    app.state.plugin_application_runtime_started = True

    await RedisUtil.init_zgis_table_cache(app.state.redis)


async def _shutdown_runtime(app: FastAPI) -> None:
    """先关闭插件运行时，再释放数据源与 Redis 连接。"""
    try:
        if getattr(app.state, 'plugin_application_runtime_started', False):
            await get_plugin_application_runtime().shutdown(app)
    finally:
        try:
            redis = getattr(app.state, 'redis', None)
            if redis is not None:
                await RedisUtil.close_redis_pool(app)
        finally:
            await DataSourceRegistry.dispose_all()
            await logger.complete()


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None]:
    """应用生命周期管理。"""
    logger.info(f'⏰️ {AppConfig.app_name}开始启动')
    app.state.redis = await RedisUtil.create_redis_pool(log_enabled=False)
    app.state.plugin_application_runtime_started = False
    try:
        await _initialize_runtime(app)
        await asyncio.sleep(0.2)
        logger.info(f'🚀 {AppConfig.app_name}启动成功')
        _show_startup_addresses()
        await logger.complete()
        yield
    finally:
        await _shutdown_runtime(app)


def create_app() -> FastAPI:
    """创建 FastAPI 应用。"""
    APIDocsUtil.setup_docs_static_resources()
    app = FastAPI(
        title=AppConfig.app_name,
        description=f'{AppConfig.app_name}接口文档（MCP 服务 + 数据服务 + 智能体 + 插件）',
        version=AppConfig.app_version,
        lifespan=lifespan,
        openapi_url=APIDocsUtil.proxy_openapi_url(),
        docs_url=APIDocsUtil.proxy_docs_url(),
        redoc_url=APIDocsUtil.proxy_redoc_url(),
        swagger_ui_oauth2_redirect_url=APIDocsUtil.proxy_oauth2_redirect_url(),
    )
    APIDocsUtil.custom_api_docs_router(app)
    handle_middleware(app)
    handle_exception(app)
    auto_register_routers(app)
    get_plugin_application_runtime().bind_app(app)

    @app.get('/health', tags=['运维'], summary='健康检查')
    async def health() -> dict[str, str]:
        """容器/网关探活接口。"""
        return {'status': 'ok', 'app': AppConfig.app_name, 'version': AppConfig.app_version}

    return app
