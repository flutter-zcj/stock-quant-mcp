"""智能体配置服务。

维护模型、角色、MCP 服务器、知识库的增删改查，模型密钥输出统一脱敏，
并提供技能/工具列表与启动配置聚合查询。

包含类:
AgentConfigService:    智能体配置服务（模型 / 角色 / MCP / 知识库 / 技能 / 工具）
    model_list:        获取模型列表
    model_save:        新增或更新模型
    model_delete:      删除模型
    role_list:         获取角色列表
    role_save:         新增或更新角色
    role_delete:       删除角色
    mcp_list:          获取 MCP 服务器列表
    mcp_save:          新增或更新 MCP 服务器
    mcp_delete:        删除 MCP 服务器
    mcp_tools:         获取指定 MCP 服务器的工具列表
    kb_list:           获取知识库列表
    kb_save:           新增或更新知识库
    kb_delete:         删除知识库
    skill_list:        获取技能列表（当前版本未提供技能包，返回空列表）
    tool_list:         获取工具列表（内置工具由运行时注册，当前版本以 MCP 工具为主）
    list_all:          一次性获取全部启动配置

修改记录:
26-12-08    郑朝军          按编码规范整理注释与格式
"""


from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from module_agent.dao.agent_dao import AgentConfigDao
from module_agent.entity.do.agent_do import CxAgtKb, CxAgtMcpserver, CxAgtModel, CxAgtRole
from module_agent.utils.agent_mcp import AgentMcpUtil
from module_agent.utils.agent_response import AgentResponseUtil


class AgentConfigService:
    '''智能体配置服务（模型 / 角色 / MCP / 知识库 / 技能 / 工具）'''

    @staticmethod
    def _row_to_dict(row: Any, *, drop: tuple[str, ...] = ()) -> dict[str, Any]:
        """实体转字典

        参数:
            row (Any): 实体对象
            drop (tuple[str, ...]): 需要排除的字段

        返回:
            字段字典
        """
        return {
            column.name: getattr(row, column.key)
            for column in row.__table__.columns
            if column.name not in drop
        }

    @classmethod
    def _model_dict(cls, row: CxAgtModel) -> dict[str, Any]:
        """模型实体转输出字典（密钥脱敏）

        参数:
            row (CxAgtModel): 模型实体

        返回:
            输出字典
        """
        data = cls._row_to_dict(row)
        data['api_key'] = AgentResponseUtil.mask_secret(data.get('api_key'))
        return data

    @classmethod
    async def model_list(cls, db: AsyncSession) -> dict[str, Any]:
        """获取模型列表

        参数:
            db (AsyncSession): orm对象

        返回:
            模型列表数据
        """
        rows = await AgentConfigDao.list_rows(db, CxAgtModel)
        return {'models': [cls._model_dict(row) for row in rows]}

    @classmethod
    async def model_save(cls, db: AsyncSession, payload: dict[str, Any]) -> dict[str, Any]:
        """新增或更新模型

        参数:
            db (AsyncSession): orm对象
            payload (dict[str, Any]): 模型数据

        返回:
            保存结果
        """
        data = dict(payload)
        if data.get('api_key') and '****' in str(data['api_key']):
            # 前端回传的是脱敏值，保持原密钥不变
            existing = await AgentConfigDao.get_by_id(db, CxAgtModel, data.get('id')) if data.get('id') else None
            data.pop('api_key')
            if existing is not None:
                data['id'] = existing.id
                data['api_key'] = existing.api_key
        if not data.get('model_key') and not data.get('id'):
            return {'error': 'model_key 不能为空'}
        if data.get('is_default') in (1, '1', True):
            for row in await AgentConfigDao.list_rows(db, CxAgtModel):
                if row.is_default and str(row.id) != str(data.get('id')):
                    await AgentConfigDao.save(db, CxAgtModel, {'id': row.id, 'is_default': 0})
        saved = await AgentConfigDao.save(db, CxAgtModel, data)
        return {'id': saved.id}

    @classmethod
    async def model_delete(cls, db: AsyncSession, model_id: Any) -> dict[str, Any]:
        """删除模型

        参数:
            db (AsyncSession): orm对象
            model_id (Any): 模型ID

        返回:
            删除结果
        """
        await AgentConfigDao.remove_by_id(db, CxAgtModel, model_id)
        return {}

    @classmethod
    async def role_list(cls, db: AsyncSession) -> dict[str, Any]:
        """获取角色列表

        参数:
            db (AsyncSession): orm对象

        返回:
            角色列表数据
        """
        rows = await AgentConfigDao.list_rows(db, CxAgtRole)
        return {'roles': [cls._row_to_dict(row) for row in rows]}

    @classmethod
    async def role_save(cls, db: AsyncSession, payload: dict[str, Any]) -> dict[str, Any]:
        """新增或更新角色

        参数:
            db (AsyncSession): orm对象
            payload (dict[str, Any]): 角色数据

        返回:
            保存结果
        """
        data = dict(payload)
        data.setdefault('system_prompt', '')
        data.setdefault('description', '')
        if not data.get('role_key') and not data.get('id'):
            return {'error': 'role_key 不能为空'}
        saved = await AgentConfigDao.save(db, CxAgtRole, data)
        return {'id': saved.id}

    @classmethod
    async def role_delete(cls, db: AsyncSession, role_id: Any) -> dict[str, Any]:
        """删除角色

        参数:
            db (AsyncSession): orm对象
            role_id (Any): 角色ID

        返回:
            删除结果
        """
        await AgentConfigDao.remove_by_id(db, CxAgtRole, role_id)
        return {}

    @classmethod
    async def mcp_list(cls, db: AsyncSession) -> dict[str, Any]:
        """获取 MCP 服务器列表

        参数:
            db (AsyncSession): orm对象

        返回:
            MCP 列表数据
        """
        rows = await AgentConfigDao.list_rows(db, CxAgtMcpserver)
        return {'mcps': [cls._row_to_dict(row) for row in rows]}

    @classmethod
    async def mcp_save(cls, db: AsyncSession, payload: dict[str, Any]) -> dict[str, Any]:
        """新增或更新 MCP 服务器

        参数:
            db (AsyncSession): orm对象
            payload (dict[str, Any]): MCP 数据

        返回:
            保存结果
        """
        data = dict(payload)
        data.setdefault('description', '')
        data.setdefault('config', '')
        if not data.get('server_key') and not data.get('id'):
            return {'error': 'server_key 不能为空'}
        saved = await AgentConfigDao.save(db, CxAgtMcpserver, data)
        return {'id': saved.id}

    @classmethod
    async def mcp_delete(cls, db: AsyncSession, server_key: str | None, mcp_id: Any = None) -> dict[str, Any]:
        """删除 MCP 服务器

        参数:
            db (AsyncSession): orm对象
            server_key (str | None): 服务器标识
            mcp_id (Any): 服务器ID

        返回:
            删除结果
        """
        if server_key:
            await AgentConfigDao.remove_by_key(db, CxAgtMcpserver, 'server_key', server_key)
        elif mcp_id is not None:
            await AgentConfigDao.remove_by_id(db, CxAgtMcpserver, mcp_id)
        return {}

    @classmethod
    async def mcp_tools(cls, db: AsyncSession, name: str | None, server_key: str | None = None) -> dict[str, Any]:
        """获取指定 MCP 服务器的工具列表

        参数:
            db (AsyncSession): orm对象
            name (str | None): 服务器名称或标识
            server_key (str | None): 服务器标识

        返回:
            工具列表数据
        """
        key = server_key or name or ''
        row = await AgentConfigDao.get_by_key(db, CxAgtMcpserver, 'server_key', key)
        if row is None and key:
            row = await AgentConfigDao.get_by_key(db, CxAgtMcpserver, 'name', key)
        if row is None:
            return {'tools': [], 'error': f'MCP 服务器不存在：{key}'}
        try:
            tools = await AgentMcpUtil.list_tools(row.config)
        except Exception as exc:
            return {'tools': [], 'error': f'MCP 连接失败：{exc}'}
        return {'tools': tools}

    @classmethod
    async def kb_list(cls, db: AsyncSession) -> dict[str, Any]:
        """获取知识库列表

        参数:
            db (AsyncSession): orm对象

        返回:
            知识库列表数据
        """
        rows = await AgentConfigDao.list_rows(db, CxAgtKb)
        return {'kbs': [cls._row_to_dict(row) for row in rows]}

    @classmethod
    async def kb_save(cls, db: AsyncSession, payload: dict[str, Any]) -> dict[str, Any]:
        """新增或更新知识库

        参数:
            db (AsyncSession): orm对象
            payload (dict[str, Any]): 知识库数据

        返回:
            保存结果
        """
        data = dict(payload)
        if not data.get('name') and not data.get('id'):
            return {'error': 'name 不能为空'}
        saved = await AgentConfigDao.save(db, CxAgtKb, data)
        return {'id': saved.id}

    @classmethod
    async def kb_delete(cls, db: AsyncSession, kb_id: Any) -> dict[str, Any]:
        """删除知识库

        参数:
            db (AsyncSession): orm对象
            kb_id (Any): 知识库ID

        返回:
            删除结果
        """
        await AgentConfigDao.remove_by_id(db, CxAgtKb, kb_id)
        return {}

    @staticmethod
    def skill_list() -> dict[str, Any]:
        """获取技能列表（当前版本未提供技能包，返回空列表）

        返回:
            技能列表数据
        """
        return {'skills': []}

    @staticmethod
    def tool_list() -> dict[str, Any]:
        """获取工具列表（内置工具由运行时注册，当前版本以 MCP 工具为主）

        返回:
            工具列表数据
        """
        return {'tools': {'builtin': [], 'custom': []}}

    @classmethod
    async def list_all(cls, db: AsyncSession) -> dict[str, Any]:
        """一次性获取全部启动配置

        参数:
            db (AsyncSession): orm对象

        返回:
            启动配置聚合数据
        """
        models = await cls.model_list(db)
        roles = await cls.role_list(db)
        mcps = await cls.mcp_list(db)
        kbs = await cls.kb_list(db)
        return {
            'mcps': mcps.get('mcps', []),
            'models': models.get('models', []),
            'roles': roles.get('roles', []),
            'skills': [],
            'tools': {'builtin': [], 'custom': []},
            'kbs': kbs.get('kbs', []),
        }
