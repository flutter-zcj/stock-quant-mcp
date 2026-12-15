"""智能体数据对象（DO）。

定义 cx_agt_model / cx_agt_mcpserver / cx_agt_role / cx_agt_message / cx_agt_kb /
cx_agt_session / cx_agt_run 七张表的 ORM 映射，表统一落在 ``G_AGENT_TABLE_SCHEMA``
指定的 schema。

包含类:
CxAgtModel:        智能体模型表
CxAgtMcpserver:    MCP服务器表
CxAgtRole:         智能体角色表
CxAgtMessage:      会话消息表
CxAgtKb:           知识库表
CxAgtSession:      智能体会话表
CxAgtRun:          智能体运行实例表

修改记录:
26-12-08    郑朝军          按编码规范整理注释与格式
"""


from datetime import datetime
from decimal import Decimal

from sqlalchemy import BigInteger, DateTime, Index, Integer, Numeric, SmallInteger, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from config.database import Base
from config.env import DataBaseConfig


# 本模块自有表所在 schema（PostgreSQL 专用）：业务表在业务 schema（如 zgis），
# 智能体表落在独立 schema（如 zgis），避免与业务库同名表/权限边界冲突。
# MySQL 或未配置时为空，等价于使用连接默认库/schema。
G_AGENT_TABLE_SCHEMA: str | None = DataBaseConfig.default_source.db_schema


class CxAgtModel(Base):
    '''智能体模型表'''

    __tablename__ = 'cx_agt_model'
    __table_args__ = {'comment': '智能体模型', 'schema': G_AGENT_TABLE_SCHEMA}

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True, comment='模型ID')
    model_key: Mapped[str] = mapped_column(String(64), nullable=False, unique=True, comment='模型标识')
    name: Mapped[str] = mapped_column(String(128), nullable=False, comment='模型名称')
    provider: Mapped[str] = mapped_column(String(64), nullable=False, comment='提供商')
    api_base: Mapped[str | None] = mapped_column(String(255), nullable=True, comment='API基础URL')
    api_key: Mapped[str | None] = mapped_column(String(255), nullable=True, comment='API密钥')
    model_name: Mapped[str] = mapped_column(String(64), nullable=False, comment='实际模型名')
    model_type: Mapped[str] = mapped_column(String(64), nullable=False, default='文生文', comment='模型类型')
    max_tokens: Mapped[int] = mapped_column(Integer, nullable=False, default=4096, comment='最大输出Token数')
    context_window: Mapped[int] = mapped_column(Integer, nullable=False, default=128000, comment='上下文窗口')
    temperature: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False, default=Decimal('0.70'))
    top_p: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False, default=Decimal('1.00'))
    compress_ratio: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False, default=Decimal('0.80'))
    enable_thinking: Mapped[int] = mapped_column(SmallInteger, nullable=False, default=0, comment='启用思考')
    enable_search: Mapped[int] = mapped_column(SmallInteger, nullable=False, default=0, comment='启用搜索')
    extra_body: Mapped[str | None] = mapped_column(String(1024), nullable=True, comment='额外请求体')
    timeout: Mapped[int] = mapped_column(Integer, nullable=False, default=60000, comment='超时(毫秒)')
    retry_times: Mapped[int] = mapped_column(SmallInteger, nullable=False, default=3, comment='重试次数')
    is_default: Mapped[int] = mapped_column(SmallInteger, nullable=False, default=0, comment='默认模型')
    icon: Mapped[str | None] = mapped_column(String(64), nullable=True, comment='图标')
    disabled: Mapped[int] = mapped_column(SmallInteger, nullable=False, default=0, comment='状态')


class CxAgtMcpserver(Base):
    '''MCP服务器表'''

    __tablename__ = 'cx_agt_mcpserver'
    __table_args__ = {'comment': 'MCP服务器', 'schema': G_AGENT_TABLE_SCHEMA}

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True, comment='MCP服务器ID')
    server_key: Mapped[str] = mapped_column(String(64), nullable=False, unique=True, comment='服务器标识')
    name: Mapped[str] = mapped_column(String(128), nullable=False, comment='服务器名称')
    description: Mapped[str] = mapped_column(String(512), nullable=False, default='', comment='功能描述')
    config: Mapped[str] = mapped_column(String(1024), nullable=False, default='', comment='连接配置')
    icon: Mapped[str | None] = mapped_column(String(64), nullable=True, comment='图标')
    disabled: Mapped[int] = mapped_column(SmallInteger, nullable=False, default=0, comment='状态')


class CxAgtRole(Base):
    '''智能体角色表'''

    __tablename__ = 'cx_agt_role'
    __table_args__ = {'comment': '智能体角色', 'schema': G_AGENT_TABLE_SCHEMA}

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True, comment='角色ID')
    role_key: Mapped[str] = mapped_column(String(64), nullable=False, unique=True, comment='角色标识')
    name: Mapped[str] = mapped_column(String(128), nullable=False, comment='角色名称')
    description: Mapped[str] = mapped_column(String(512), nullable=False, default='', comment='职责描述')
    max_iters: Mapped[int] = mapped_column(SmallInteger, nullable=False, default=15, comment='最大迭代次数')
    system_prompt: Mapped[str] = mapped_column(Text, nullable=False, comment='系统提示词')
    prompt_template: Mapped[str | None] = mapped_column(String(128), nullable=True, comment='提示词模板名')
    mcp_servers: Mapped[str | None] = mapped_column(String(1024), nullable=True, comment='MCP服务器列表')
    tools: Mapped[str | None] = mapped_column(String(1024), nullable=True, comment='工具列表')
    skills: Mapped[str | None] = mapped_column(String(1024), nullable=True, comment='技能列表')
    kbs: Mapped[str | None] = mapped_column(String(1024), nullable=True, comment='知识库列表')
    permission_mode: Mapped[str] = mapped_column(String(64), nullable=False, default='bypass', comment='权限模式')
    tool_permission: Mapped[str | None] = mapped_column(Text, nullable=True, comment='工具权限')
    icon: Mapped[str | None] = mapped_column(String(64), nullable=True, comment='图标')
    disabled: Mapped[int] = mapped_column(SmallInteger, nullable=False, default=0, comment='状态')


class CxAgtMessage(Base):
    '''会话消息表'''

    __tablename__ = 'cx_agt_message'
    __table_args__ = (
        Index('idx_cx_agt_message_session', 'session_id', 'msg_index'),
        {'comment': '会话消息', 'schema': G_AGENT_TABLE_SCHEMA},
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True, comment='消息ID')
    session_id: Mapped[str] = mapped_column(String(128), nullable=False, comment='会话标识')
    rol: Mapped[str] = mapped_column(String(32), nullable=False, comment='消息角色')
    content: Mapped[str] = mapped_column(Text, nullable=False, comment='消息文本')
    msg_type: Mapped[str] = mapped_column(String(32), nullable=False, default='text', comment='消息类型')
    metadata_: Mapped[str | None] = mapped_column('metadata', Text, nullable=True, comment='元数据')
    token_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0, comment='Token数')
    msg_index: Mapped[int] = mapped_column(Integer, nullable=False, default=0, comment='消息序号')
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=datetime.now, comment='创建时间')


class CxAgtKb(Base):
    '''知识库表'''

    __tablename__ = 'cx_agt_kb'
    __table_args__ = {'comment': '知识库', 'schema': G_AGENT_TABLE_SCHEMA}

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True, comment='知识库ID')
    name: Mapped[str] = mapped_column(String(256), nullable=False, unique=True, comment='知识库名称')
    description: Mapped[str | None] = mapped_column(String(256), nullable=True, comment='知识库描述')
    user_id: Mapped[str] = mapped_column(String(32), nullable=False, default='0', comment='用户标识')
    username: Mapped[str | None] = mapped_column(String(64), nullable=True, comment='创建人姓名')
    isbase: Mapped[int] = mapped_column(SmallInteger, nullable=False, default=0, comment='基础知识库')
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=datetime.now, comment='创建时间')


class CxAgtSession(Base):
    '''智能体会话表'''

    __tablename__ = 'cx_agt_session'
    __table_args__ = (
        Index('idx_cx_agt_session_user', 'user_id'),
        {'comment': '智能体会话', 'schema': G_AGENT_TABLE_SCHEMA},
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True, comment='会话记录ID')
    session_id: Mapped[str] = mapped_column(String(128), nullable=False, unique=True, comment='会话标识')
    user_id: Mapped[int] = mapped_column(Integer, nullable=False, default=1, comment='用户标识')
    title: Mapped[str | None] = mapped_column(String(512), nullable=True, comment='会话标题')
    model_name: Mapped[str | None] = mapped_column(String(64), nullable=True, comment='模型名称')
    rols: Mapped[str | None] = mapped_column(String(256), nullable=True, comment='角色标识')
    prompt_template: Mapped[str | None] = mapped_column(String(128), nullable=True, comment='提示词模板名')
    summary: Mapped[str | None] = mapped_column(Text, nullable=True, comment='对话摘要')
    summary_msg_idx: Mapped[int] = mapped_column(Integer, nullable=False, default=0, comment='摘要消息索引')
    total_messages: Mapped[int] = mapped_column(Integer, nullable=False, default=0, comment='消息计数')
    token_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0, comment='Token数')
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=datetime.now, comment='创建时间')
    updated_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=datetime.now, comment='更新时间')
    last_message_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True, comment='最后消息时间')


class CxAgtRun(Base):
    '''智能体运行实例表'''

    __tablename__ = 'cx_agt_run'
    __table_args__ = (
        Index('idx_cx_agt_run_session', 'session_id', 'id'),
        {'comment': '智能体运行实例', 'schema': G_AGENT_TABLE_SCHEMA},
    )

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True, comment='运行ID')
    session_id: Mapped[str] = mapped_column(String(128), nullable=False, comment='会话标识')
    run_id: Mapped[str] = mapped_column(String(64), nullable=False, comment='运行标识')
    engine: Mapped[str] = mapped_column(String(32), nullable=False, default='single', comment='执行引擎')
    status: Mapped[str] = mapped_column(String(32), nullable=False, default='pending', comment='运行状态')
    reason: Mapped[str | None] = mapped_column(String(64), nullable=True, comment='结束原因')
    error: Mapped[str | None] = mapped_column(String(1024), nullable=True, comment='错误信息')
    last_seq: Mapped[int] = mapped_column(Integer, nullable=False, default=0, comment='最后事件序号')
    started_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=datetime.now, comment='开始时间')
    finished_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True, comment='结束时间')
