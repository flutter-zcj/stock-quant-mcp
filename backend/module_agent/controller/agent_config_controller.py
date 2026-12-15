"""智能体配置接口（HTTP）。

提供模型、角色、MCP 服务器、知识库的增删改查，MCP 工具探测，技能/工具列表，
以及一次性获取全部启动配置的聚合接口；响应统一由 ``AgentResponseUtil`` 封装。

包含函数:
api_model_list:       获取智能体模型列表
api_model_add:        新增智能体模型
api_model_update:     更新智能体模型
api_model_delete:     删除智能体模型
api_role_list:        获取智能体角色列表
api_role_add:         新增智能体角色
api_role_update:      更新智能体角色
api_role_delete:      删除智能体角色
api_mcp_list:         获取 MCP 服务器列表
api_mcp_get_tools:    连接 MCP 服务器获取工具列表
api_mcp_add:          新增 MCP 服务器
api_mcp_update:       更新 MCP 服务器
api_mcp_delete:       删除 MCP 服务器
api_skill_list:       获取技能列表
api_tool_list:        获取工具列表
api_kb_list:          获取知识库列表
api_kb_add:           新增知识库
api_kb_delete:        删除知识库
api_list_all:         一次性获取模型、角色、MCP、技能、工具、知识库

修改记录:
26-12-08    郑朝军          按编码规范整理注释与格式
"""


from typing import Annotated, Any

from fastapi import Body, Request
from sqlalchemy.ext.asyncio import AsyncSession
from starlette.responses import JSONResponse

from common.aspect.db_session import DBSessionDependency
from common.router import APIRouterPro
from module_agent.entity.vo.agent_vo import IdBody, McpToolsBody, ModelUpsertBody, ServerKeyBody
from module_agent.service.agent_config_service import AgentConfigService
from module_agent.utils.agent_response import AgentResponseUtil
from utils.log_util import logger


agent_config_controller = APIRouterPro(
    prefix='/agent',
    order_num=19,
    tags=['AI智能体-配置'],
)


@agent_config_controller.post('/api_model/list', summary='模型列表', include_in_schema=True)
async def api_model_list(
    request: Request,
    query_db: Annotated[AsyncSession, DBSessionDependency()],
) -> JSONResponse:
    """获取智能体模型列表

    参数:
        request (Request): 请求对象
        query_db (Annotated[AsyncSession, DBSessionDependency()]): orm对象

    返回:
        模型列表
    """
    try:
        return AgentResponseUtil.success(await AgentConfigService.model_list(query_db))
    except Exception as exc:
        logger.exception(f'[Agent] 模型列表查询失败：{exc}')
        return AgentResponseUtil.failed('模型列表查询失败')


@agent_config_controller.post('/api_model/add', summary='新增模型')
async def api_model_add(
    request: Request,
    query_db: Annotated[AsyncSession, DBSessionDependency()],
    payload: Annotated[ModelUpsertBody | None, Body()] = None,
) -> JSONResponse:
    """新增智能体模型

    参数:
        request (Request): 请求对象
        query_db (Annotated[AsyncSession, DBSessionDependency()]): orm对象
        payload (Annotated[ModelUpsertBody | None, Body()]): 模型数据

    返回:
        保存结果
    """
    try:
        data = payload.data if payload else {}
        data.pop('id', None)
        result = await AgentConfigService.model_save(query_db, data)
        return AgentResponseUtil.failed(result['error']) if result.get('error') else AgentResponseUtil.success(result)
    except Exception as exc:
        logger.exception(f'[Agent] 模型新增失败：{exc}')
        return AgentResponseUtil.failed('模型新增失败')


@agent_config_controller.post('/api_model/update', summary='更新模型')
async def api_model_update(
    request: Request,
    query_db: Annotated[AsyncSession, DBSessionDependency()],
    payload: Annotated[ModelUpsertBody | None, Body()] = None,
) -> JSONResponse:
    """更新智能体模型

    参数:
        request (Request): 请求对象
        query_db (Annotated[AsyncSession, DBSessionDependency()]): orm对象
        payload (Annotated[ModelUpsertBody | None, Body()]): 模型数据

    返回:
        保存结果
    """
    try:
        data = payload.data if payload else {}
        result = await AgentConfigService.model_save(query_db, data)
        return AgentResponseUtil.failed(result['error']) if result.get('error') else AgentResponseUtil.success(result)
    except Exception as exc:
        logger.exception(f'[Agent] 模型更新失败：{exc}')
        return AgentResponseUtil.failed('模型更新失败')


@agent_config_controller.post('/api_model/delete', summary='删除模型')
async def api_model_delete(
    request: Request,
    query_db: Annotated[AsyncSession, DBSessionDependency()],
    payload: Annotated[IdBody | None, Body()] = None,
) -> JSONResponse:
    """删除智能体模型

    参数:
        request (Request): 请求对象
        query_db (Annotated[AsyncSession, DBSessionDependency()]): orm对象
        payload (Annotated[IdBody | None, Body()]): 主键

    返回:
        删除结果
    """
    try:
        model_id = payload.id if payload else None
        if model_id in (None, ''):
            return AgentResponseUtil.failed('id 不能为空')
        return AgentResponseUtil.success(await AgentConfigService.model_delete(query_db, model_id))
    except Exception as exc:
        logger.exception(f'[Agent] 模型删除失败：{exc}')
        return AgentResponseUtil.failed('模型删除失败')


@agent_config_controller.post('/api_role/list', summary='角色列表')
async def api_role_list(
    request: Request,
    query_db: Annotated[AsyncSession, DBSessionDependency()],
) -> JSONResponse:
    """获取智能体角色列表

    参数:
        request (Request): 请求对象
        query_db (Annotated[AsyncSession, DBSessionDependency()]): orm对象

    返回:
        角色列表
    """
    try:
        return AgentResponseUtil.success(await AgentConfigService.role_list(query_db))
    except Exception as exc:
        logger.exception(f'[Agent] 角色列表查询失败：{exc}')
        return AgentResponseUtil.failed('角色列表查询失败')


@agent_config_controller.post('/api_role/add', summary='新增角色')
async def api_role_add(
    request: Request,
    query_db: Annotated[AsyncSession, DBSessionDependency()],
    payload: Annotated[ModelUpsertBody | None, Body()] = None,
) -> JSONResponse:
    """新增智能体角色

    参数:
        request (Request): 请求对象
        query_db (Annotated[AsyncSession, DBSessionDependency()]): orm对象
        payload (Annotated[ModelUpsertBody | None, Body()]): 角色数据

    返回:
        保存结果
    """
    try:
        data = payload.data if payload else {}
        data.pop('id', None)
        result = await AgentConfigService.role_save(query_db, data)
        return AgentResponseUtil.failed(result['error']) if result.get('error') else AgentResponseUtil.success(result)
    except Exception as exc:
        logger.exception(f'[Agent] 角色新增失败：{exc}')
        return AgentResponseUtil.failed('角色新增失败')


@agent_config_controller.post('/api_role/update', summary='更新角色')
async def api_role_update(
    request: Request,
    query_db: Annotated[AsyncSession, DBSessionDependency()],
    payload: Annotated[ModelUpsertBody | None, Body()] = None,
) -> JSONResponse:
    """更新智能体角色

    参数:
        request (Request): 请求对象
        query_db (Annotated[AsyncSession, DBSessionDependency()]): orm对象
        payload (Annotated[ModelUpsertBody | None, Body()]): 角色数据

    返回:
        保存结果
    """
    try:
        data = payload.data if payload else {}
        result = await AgentConfigService.role_save(query_db, data)
        return AgentResponseUtil.failed(result['error']) if result.get('error') else AgentResponseUtil.success(result)
    except Exception as exc:
        logger.exception(f'[Agent] 角色更新失败：{exc}')
        return AgentResponseUtil.failed('角色更新失败')


@agent_config_controller.post('/api_role/delete', summary='删除角色')
async def api_role_delete(
    request: Request,
    query_db: Annotated[AsyncSession, DBSessionDependency()],
    payload: Annotated[IdBody | None, Body()] = None,
) -> JSONResponse:
    """删除智能体角色

    参数:
        request (Request): 请求对象
        query_db (Annotated[AsyncSession, DBSessionDependency()]): orm对象
        payload (Annotated[IdBody | None, Body()]): 主键

    返回:
        删除结果
    """
    try:
        role_id = payload.id if payload else None
        if role_id in (None, ''):
            return AgentResponseUtil.failed('id 不能为空')
        return AgentResponseUtil.success(await AgentConfigService.role_delete(query_db, role_id))
    except Exception as exc:
        logger.exception(f'[Agent] 角色删除失败：{exc}')
        return AgentResponseUtil.failed('角色删除失败')


@agent_config_controller.post('/api_mcp/list', summary='MCP服务器列表')
async def api_mcp_list(
    request: Request,
    query_db: Annotated[AsyncSession, DBSessionDependency()],
) -> JSONResponse:
    """获取 MCP 服务器列表

    参数:
        request (Request): 请求对象
        query_db (Annotated[AsyncSession, DBSessionDependency()]): orm对象

    返回:
        MCP 列表
    """
    try:
        return AgentResponseUtil.success(await AgentConfigService.mcp_list(query_db))
    except Exception as exc:
        logger.exception(f'[Agent] MCP 列表查询失败：{exc}')
        return AgentResponseUtil.failed('MCP 列表查询失败')


@agent_config_controller.post('/api_mcp/get_tools', summary='MCP工具列表')
async def api_mcp_get_tools(
    request: Request,
    query_db: Annotated[AsyncSession, DBSessionDependency()],
    payload: Annotated[McpToolsBody | None, Body()] = None,
) -> JSONResponse:
    """连接 MCP 服务器获取工具列表

    参数:
        request (Request): 请求对象
        query_db (Annotated[AsyncSession, DBSessionDependency()]): orm对象
        payload (Annotated[McpToolsBody | None, Body()]): 服务器标识

    返回:
        工具列表
    """
    try:
        name = payload.name if payload else None
        server_key = payload.server_key if payload else None
        result = await AgentConfigService.mcp_tools(query_db, name, server_key)
        return AgentResponseUtil.success(result)
    except Exception as exc:
        logger.exception(f'[Agent] MCP 工具查询失败：{exc}')
        return AgentResponseUtil.failed('MCP 工具查询失败')


@agent_config_controller.post('/api_mcp/add', summary='新增MCP')
async def api_mcp_add(
    request: Request,
    query_db: Annotated[AsyncSession, DBSessionDependency()],
    payload: Annotated[ModelUpsertBody | None, Body()] = None,
) -> JSONResponse:
    """新增 MCP 服务器

    参数:
        request (Request): 请求对象
        query_db (Annotated[AsyncSession, DBSessionDependency()]): orm对象
        payload (Annotated[ModelUpsertBody | None, Body()]): MCP 数据

    返回:
        保存结果
    """
    try:
        data = payload.data if payload else {}
        data.pop('id', None)
        result = await AgentConfigService.mcp_save(query_db, data)
        return AgentResponseUtil.failed(result['error']) if result.get('error') else AgentResponseUtil.success(result)
    except Exception as exc:
        logger.exception(f'[Agent] MCP 新增失败：{exc}')
        return AgentResponseUtil.failed('MCP 新增失败')


@agent_config_controller.post('/api_mcp/update', summary='更新MCP')
async def api_mcp_update(
    request: Request,
    query_db: Annotated[AsyncSession, DBSessionDependency()],
    payload: Annotated[ModelUpsertBody | None, Body()] = None,
) -> JSONResponse:
    """更新 MCP 服务器

    参数:
        request (Request): 请求对象
        query_db (Annotated[AsyncSession, DBSessionDependency()]): orm对象
        payload (Annotated[ModelUpsertBody | None, Body()]): MCP 数据

    返回:
        保存结果
    """
    try:
        data = payload.data if payload else {}
        result = await AgentConfigService.mcp_save(query_db, data)
        return AgentResponseUtil.failed(result['error']) if result.get('error') else AgentResponseUtil.success(result)
    except Exception as exc:
        logger.exception(f'[Agent] MCP 更新失败：{exc}')
        return AgentResponseUtil.failed('MCP 更新失败')


@agent_config_controller.post('/api_mcp/delete', summary='删除MCP')
async def api_mcp_delete(
    request: Request,
    query_db: Annotated[AsyncSession, DBSessionDependency()],
    payload: Annotated[ServerKeyBody | None, Body()] = None,
) -> JSONResponse:
    """删除 MCP 服务器

    参数:
        request (Request): 请求对象
        query_db (Annotated[AsyncSession, DBSessionDependency()]): orm对象
        payload (Annotated[ServerKeyBody | None, Body()]): 服务器标识

    返回:
        删除结果
    """
    try:
        server_key = payload.server_key if payload else None
        mcp_id = payload.id if payload else None
        if not server_key and mcp_id in (None, ''):
            return AgentResponseUtil.failed('server_key 不能为空')
        return AgentResponseUtil.success(await AgentConfigService.mcp_delete(query_db, server_key, mcp_id))
    except Exception as exc:
        logger.exception(f'[Agent] MCP 删除失败：{exc}')
        return AgentResponseUtil.failed('MCP 删除失败')


@agent_config_controller.post('/api_skill/list', summary='技能列表')
async def api_skill_list(request: Request) -> JSONResponse:
    """获取技能列表

    参数:
        request (Request): 请求对象

    返回:
        技能列表
    """
    return AgentResponseUtil.success(AgentConfigService.skill_list())


@agent_config_controller.post('/api_tool/list', summary='工具列表')
async def api_tool_list(request: Request) -> JSONResponse:
    """获取工具列表

    参数:
        request (Request): 请求对象

    返回:
        工具列表
    """
    return AgentResponseUtil.success(AgentConfigService.tool_list())


@agent_config_controller.post('/api_kb/list', summary='知识库列表')
async def api_kb_list(
    request: Request,
    query_db: Annotated[AsyncSession, DBSessionDependency()],
) -> JSONResponse:
    """获取知识库列表

    参数:
        request (Request): 请求对象
        query_db (Annotated[AsyncSession, DBSessionDependency()]): orm对象

    返回:
        知识库列表
    """
    try:
        return AgentResponseUtil.success(await AgentConfigService.kb_list(query_db))
    except Exception as exc:
        logger.exception(f'[Agent] 知识库列表查询失败：{exc}')
        return AgentResponseUtil.failed('知识库列表查询失败')


@agent_config_controller.post('/api_kb/add', summary='新增知识库')
async def api_kb_add(
    request: Request,
    query_db: Annotated[AsyncSession, DBSessionDependency()],
    payload: Annotated[ModelUpsertBody | None, Body()] = None,
) -> JSONResponse:
    """新增知识库

    参数:
        request (Request): 请求对象
        query_db (Annotated[AsyncSession, DBSessionDependency()]): orm对象
        payload (Annotated[ModelUpsertBody | None, Body()]): 知识库数据

    返回:
        保存结果
    """
    try:
        data = payload.data if payload else {}
        data.pop('id', None)
        result = await AgentConfigService.kb_save(query_db, data)
        return AgentResponseUtil.failed(result['error']) if result.get('error') else AgentResponseUtil.success(result)
    except Exception as exc:
        logger.exception(f'[Agent] 知识库新增失败：{exc}')
        return AgentResponseUtil.failed('知识库新增失败')


@agent_config_controller.post('/api_kb/delete', summary='删除知识库')
async def api_kb_delete(
    request: Request,
    query_db: Annotated[AsyncSession, DBSessionDependency()],
    payload: Annotated[IdBody | None, Body()] = None,
) -> JSONResponse:
    """删除知识库

    参数:
        request (Request): 请求对象
        query_db (Annotated[AsyncSession, DBSessionDependency()]): orm对象
        payload (Annotated[IdBody | None, Body()]): 主键

    返回:
        删除结果
    """
    try:
        kb_id = payload.id if payload else None
        if kb_id in (None, ''):
            return AgentResponseUtil.failed('id 不能为空')
        return AgentResponseUtil.success(await AgentConfigService.kb_delete(query_db, kb_id))
    except Exception as exc:
        logger.exception(f'[Agent] 知识库删除失败：{exc}')
        return AgentResponseUtil.failed('知识库删除失败')


@agent_config_controller.post('/api/list_all', summary='启动引导聚合数据')
async def api_list_all(
    request: Request,
    query_db: Annotated[AsyncSession, DBSessionDependency()],
) -> JSONResponse:
    """一次性获取模型、角色、MCP、技能、工具、知识库

    参数:
        request (Request): 请求对象
        query_db (Annotated[AsyncSession, DBSessionDependency()]): orm对象

    返回:
        聚合配置
    """
    try:
        return AgentResponseUtil.success(await AgentConfigService.list_all(query_db))
    except Exception as exc:
        logger.exception(f'[Agent] 启动配置查询失败：{exc}')
        return AgentResponseUtil.failed('启动配置查询失败')


__all__ = ['agent_config_controller', 'Any']
