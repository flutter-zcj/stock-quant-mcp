"""
通用数据服务控制器

以 HTTP 接口对外提供通用数据服务，覆盖按 ID 查询、通用查询、SQL 模板查询、序列查询、统计、
增、删、改、存储过程调用、批量操作与缓存初始化，具体业务实现由 SvrDataService 承担。

说明:
- 每个端点的 ``@RequestParam("_auth") String token`` 为登录态查询参数，本移植按要求
  不声明（FastAPI 自动忽略未声明的 query 参数），参数只从请求体读取。
- 返回普通 ``dict``（CxRet 结构），不使用 ResponseUtil。

包含函数:
_read_params:    读取并校验请求体参数
query_id:        根据 ID 查询单条数据
query_id0:       根据 ID0 查询数据
query_all:       查询所有数据（支持排除字段）
query:           通用查询（单表/联合/内置 SQL/条件/分页/部分列）
query_sql:       按 cx_sqlexp 模板执行 SQL 查询
query_seq:       查询表的序列值
stat:            统计（单表/多表/内置 SQL/条件/统计函数）
insert_no_id:    添加一条数据（自增 ID）
insert_with_id:  添加一条数据（指定 ID）
inserts_no_id:   批量添加数据（自增 ID）
del_data:        根据 ID 删除一条数据
dels:            根据 ID 删除多条数据
update:          根据 ID 修改一条数据
updates:         根据 ID 修改多条数据
call_proc:       调用 cx_sqlpro 配置的存储过程
batch:           批量增删改查（按 type 分派）
init:            读取各配置表的格式化缓存数据

修改记录:
26-12-07    郑朝军            首次提交
26-12-08    郑朝军            按编码规范整理模块注释、文档字符串、换行与行宽
"""


from typing import Annotated

from fastapi import Request
from sqlalchemy.ext.asyncio import AsyncSession

from common.aspect.db_session import DBSessionDependency
from common.router import APIRouterPro
from zgis_data_core.service.data_svr_service import SvrDataService


data_svr_controller = APIRouterPro(prefix='/zgis/DataSvr', order_num=100, tags=['管理后台 - data模块'])


async def _read_params(request: Request) -> dict:
    """
    读取请求体参数。

    参数:
        request (Request): 请求对象。

    返回:
        dict: 请求体解析出的 dict；请求体为空、非 JSON 或非 JSON 对象时返回空 dict。
    """
    # 请求体来自外部输入，格式不可控，故在这一处边界统一收敛为 dict，避免各端点重复判空
    try:
        params = await request.json()
    except ValueError:
        return {}
    return params if isinstance(params, dict) else {}


@data_svr_controller.post('/queryId', summary='根据ID查询', description='通用服务-根据ID查询单条数据')
async def query_id(request: Request, query_db: Annotated[AsyncSession, DBSessionDependency()]) -> dict:
    """
    根据 ID 查询单条数据。

    端点: POST /queryId。

    参数:
        request (Request): 请求对象，请求体携带表名、主键等查询参数。
        query_db (AsyncSession): 数据库会话。

    返回:
        dict: 查询结果，CxRet 结构。

    异常:
        ServiceException: 参数校验不通过或数据访问失败时抛出。
    """
    params = await _read_params(request)
    return await SvrDataService.query_id(query_db, params, request.app.state.redis)


@data_svr_controller.post('/queryId0', summary='根据ID0查询', description='通用服务-根据ID0查询数据')
async def query_id0(request: Request, query_db: Annotated[AsyncSession, DBSessionDependency()]) -> dict:
    """
    根据 ID0 查询数据。

    端点: POST /queryId0。

    参数:
        request (Request): 请求对象，请求体携带表名、主键等查询参数。
        query_db (AsyncSession): 数据库会话。

    返回:
        dict: 查询结果，CxRet 结构。

    异常:
        ServiceException: 参数校验不通过或数据访问失败时抛出。
    """
    params = await _read_params(request)
    return await SvrDataService.query_id0(query_db, params, request.app.state.redis)


@data_svr_controller.post(
    '/queryAll',
    summary='查询所有数据',
    description='通用服务-查询所有数据（支持排除字段）',
)
async def query_all(request: Request, query_db: Annotated[AsyncSession, DBSessionDependency()]) -> dict:
    """
    查询指定表的全部数据。

    端点: POST /queryAll。

    参数:
        request (Request): 请求对象，请求体携带表名与需排除的字段。
        query_db (AsyncSession): 数据库会话。

    返回:
        dict: 查询结果，CxRet 结构。

    异常:
        ServiceException: 参数校验不通过或数据访问失败时抛出。
    """
    params = await _read_params(request)
    return await SvrDataService.query_all(query_db, params, request.app.state.redis)


@data_svr_controller.post(
    '/query',
    summary='通用查询',
    description='通用服务-单表/联合/内置SQL/条件/分页/部分列查询',
)
async def query(request: Request, query_db: Annotated[AsyncSession, DBSessionDependency()]) -> dict:
    """
    通用查询。

    支持单表、联合表、内置 SQL、条件、分页与部分列查询。
    端点: POST /query。

    参数:
        request (Request): 请求对象，请求体携带查询定义。
        query_db (AsyncSession): 数据库会话。

    返回:
        dict: 查询结果，CxRet 结构。

    异常:
        ServiceException: 参数校验不通过或数据访问失败时抛出。
    """
    params = await _read_params(request)
    return await SvrDataService.query(query_db, params, '1', request.app.state.redis)


@data_svr_controller.post(
    '/querySql',
    summary='查询模板SQL',
    description='通用服务-按 cx_sqlexp 模板执行 SQL 查询',
)
async def query_sql(request: Request, query_db: Annotated[AsyncSession, DBSessionDependency()]) -> dict:
    """
    按 cx_sqlexp 模板执行 SQL 查询。

    端点: POST /querySql。

    参数:
        request (Request): 请求对象，请求体携带模板 key 与模板参数。
        query_db (AsyncSession): 数据库会话。

    返回:
        dict: 查询结果，CxRet 结构。

    异常:
        ServiceException: 模板不存在、参数校验不通过或 SQL 执行失败时抛出。
    """
    params = await _read_params(request)
    return await SvrDataService.query_sql(query_db, params, '1', request.app.state.redis)


@data_svr_controller.post('/querySeq', summary='查询序列', description='通用服务-查询表的序列值')
async def query_seq(request: Request, query_db: Annotated[AsyncSession, DBSessionDependency()]) -> dict:
    """
    查询表的序列值。

    端点: POST /querySeq。

    参数:
        request (Request): 请求对象，请求体携带表名与序列名等参数。
        query_db (AsyncSession): 数据库会话。

    返回:
        dict: 序列值结果，CxRet 结构。

    异常:
        ServiceException: 参数校验不通过或数据访问失败时抛出。
    """
    params = await _read_params(request)
    return await SvrDataService.query_seq(query_db, params, request.app.state.redis)


@data_svr_controller.post(
    '/stat',
    summary='统计',
    description='通用服务-单表/多表/内置SQL/条件/统计函数',
)
async def stat(request: Request, query_db: Annotated[AsyncSession, DBSessionDependency()]) -> dict:
    """
    统计查询。

    支持单表、多表、内置 SQL、条件与统计函数。
    端点: POST /stat。

    参数:
        request (Request): 请求对象，请求体携带统计定义。
        query_db (AsyncSession): 数据库会话。

    返回:
        dict: 统计结果，CxRet 结构。

    异常:
        ServiceException: 参数校验不通过或数据访问失败时抛出。
    """
    params = await _read_params(request)
    return await SvrDataService.stat(query_db, params, request.app.state.redis)


@data_svr_controller.post(
    '/insertNoId',
    summary='添加数据(无ID)',
    description='通用服务-添加一条数据（自增ID）',
)
async def insert_no_id(request: Request, query_db: Annotated[AsyncSession, DBSessionDependency()]) -> dict:
    """
    添加一条数据，主键由数据库自增生成。

    端点: POST /insertNoId。

    参数:
        request (Request): 请求对象，请求体携带表名与字段值。
        query_db (AsyncSession): 数据库会话。

    返回:
        dict: 添加结果，CxRet 结构。

    异常:
        ServiceException: 参数校验不通过、字段不合法或数据写入失败时抛出。
    """
    params = await _read_params(request)
    return await SvrDataService.insert_no_id(query_db, params, request.app.state.redis)


@data_svr_controller.post(
    '/insertWithId',
    summary='添加数据(有ID)',
    description='通用服务-添加一条数据（指定ID）',
)
async def insert_with_id(request: Request, query_db: Annotated[AsyncSession, DBSessionDependency()]) -> dict:
    """
    添加一条数据，主键由调用方指定。

    端点: POST /insertWithId。

    参数:
        request (Request): 请求对象，请求体携带表名、主键与字段值。
        query_db (AsyncSession): 数据库会话。

    返回:
        dict: 添加结果，CxRet 结构。

    异常:
        ServiceException: 参数校验不通过、主键重复或数据写入失败时抛出。
    """
    params = await _read_params(request)
    return await SvrDataService.insert_with_id(query_db, params, request.app.state.redis)


@data_svr_controller.post(
    '/insertsNoId',
    summary='添加多条数据(无ID)',
    description='通用服务-批量添加数据（自增ID）',
)
async def inserts_no_id(request: Request, query_db: Annotated[AsyncSession, DBSessionDependency()]) -> dict:
    """
    批量添加多条数据，主键由数据库自增生成。

    端点: POST /insertsNoId。

    参数:
        request (Request): 请求对象，请求体携带表名与多条记录字段值。
        query_db (AsyncSession): 数据库会话。

    返回:
        dict: 添加结果，CxRet 结构。

    异常:
        ServiceException: 参数校验不通过、字段不合法或数据写入失败时抛出。
    """
    params = await _read_params(request)
    return await SvrDataService.inserts_no_id(query_db, params, request.app.state.redis)


@data_svr_controller.post('/del', summary='删除数据', description='通用服务-根据ID删除一条数据')
async def del_data(request: Request, query_db: Annotated[AsyncSession, DBSessionDependency()]) -> dict:
    """
    根据 ID 删除一条数据。

    端点: POST /del。

    参数:
        request (Request): 请求对象，请求体携带表名与主键。
        query_db (AsyncSession): 数据库会话。

    返回:
        dict: 删除结果，CxRet 结构。

    异常:
        ServiceException: 参数校验不通过或数据删除失败时抛出。
    """
    params = await _read_params(request)
    return await SvrDataService.del_(query_db, params, request.app.state.redis)


@data_svr_controller.post('/dels', summary='删除多条数据', description='通用服务-根据ID删除多条数据')
async def dels(request: Request, query_db: Annotated[AsyncSession, DBSessionDependency()]) -> dict:
    """
    根据 ID 批量删除多条数据。

    端点: POST /dels。

    参数:
        request (Request): 请求对象，请求体携带表名与主键集合。
        query_db (AsyncSession): 数据库会话。

    返回:
        dict: 删除结果，CxRet 结构。

    异常:
        ServiceException: 参数校验不通过或数据删除失败时抛出。
    """
    params = await _read_params(request)
    return await SvrDataService.dels(query_db, params, request.app.state.redis)


@data_svr_controller.post('/update', summary='修改数据', description='通用服务-根据ID修改一条数据')
async def update(request: Request, query_db: Annotated[AsyncSession, DBSessionDependency()]) -> dict:
    """
    根据 ID 修改一条数据。

    端点: POST /update。

    参数:
        request (Request): 请求对象，请求体携带表名、主键与待更新字段值。
        query_db (AsyncSession): 数据库会话。

    返回:
        dict: 更新结果，CxRet 结构。

    异常:
        ServiceException: 参数校验不通过或数据更新失败时抛出。
    """
    params = await _read_params(request)
    return await SvrDataService.update(query_db, params, request.app.state.redis)


@data_svr_controller.post(
    '/updates',
    summary='修改多条数据',
    description='通用服务-根据ID修改多条数据',
)
async def updates(request: Request, query_db: Annotated[AsyncSession, DBSessionDependency()]) -> dict:
    """
    根据 ID 批量修改多条数据。

    端点: POST /updates。

    参数:
        request (Request): 请求对象，请求体携带表名与多条待更新记录。
        query_db (AsyncSession): 数据库会话。

    返回:
        dict: 更新结果，CxRet 结构。

    异常:
        ServiceException: 参数校验不通过或数据更新失败时抛出。
    """
    params = await _read_params(request)
    return await SvrDataService.updates(query_db, params, request.app.state.redis)


@data_svr_controller.post(
    '/callProc',
    summary='调用存储过程',
    description='通用服务-调用 cx_sqlpro 配置的存储过程',
)
async def call_proc(request: Request, query_db: Annotated[AsyncSession, DBSessionDependency()]) -> dict:
    """
    调用 cx_sqlpro 配置的存储过程。

    端点: POST /callProc。

    参数:
        request (Request): 请求对象，请求体携带存储过程 key 与入参。
        query_db (AsyncSession): 数据库会话。

    返回:
        dict: 调用结果，CxRet 结构。

    异常:
        ServiceException: 存储过程未配置、参数校验不通过或执行失败时抛出。
    """
    params = await _read_params(request)
    return await SvrDataService.call_proc(query_db, params, request.app.state.redis)


@data_svr_controller.post(
    '/batch',
    summary='批量操作',
    description='通用服务-批量增删改查（按 type 分派）',
)
async def batch(request: Request, query_db: Annotated[AsyncSession, DBSessionDependency()]) -> dict:
    """
    批量操作，按记录中的 type 分派到对应的增删改查动作。

    端点: POST /batch。

    参数:
        request (Request): 请求对象，请求体携带表名与多条待处理记录。
        query_db (AsyncSession): 数据库会话。

    返回:
        dict: 处理结果，CxRet 结构。

    异常:
        ServiceException: type 不支持、参数校验不通过或数据处理失败时抛出。
    """
    params = await _read_params(request)
    return await SvrDataService.batch(query_db, params, request.app.state.redis)


@data_svr_controller.api_route(
    '/init',
    methods=['GET', 'POST'],
    summary='初始化缓存数据',
    description='通用服务-读取各配置表的格式化缓存数据',
)
async def init(request: Request, query_db: Annotated[AsyncSession, DBSessionDependency()]) -> dict:
    """
    读取各配置表的格式化缓存数据，用于前端初始化。

    端点: GET/POST /init。

    参数:
        request (Request): 请求对象，请求体可携带需初始化配置表的范围。
        query_db (AsyncSession): 数据库会话。

    返回:
        dict: 初始化结果，CxRet 结构。

    异常:
        ServiceException: 参数校验不通过或配置表数据读取失败时抛出。
    """
    params = await _read_params(request)
    return await SvrDataService.init(query_db, params, request.app.state.redis)
