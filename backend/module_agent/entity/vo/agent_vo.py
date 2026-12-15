"""智能体接口请求对象（VO）。

定义 HTTP 接口的请求载荷与会话消息条目结构，基类允许前端透传扩展字段。

包含类:
AgentBaseBody:         智能体接口请求基类：允许前端透传扩展字段
ModelUpsertBody:       模型新增/更新载荷
IdBody:                按主键删除载荷
ServerKeyBody:         按服务器标识删除载荷
McpToolsBody:          MCP 工具列表查询载荷
SessionListBody:       会话列表查询载荷
SessionHistoryBody:    会话历史查询载荷
SessionIdBody:         会话标识载荷
ChatMessageItem:       会话消息条目
RunAgentTaskBody:      单 Agent 任务触发载荷
RunMultiAgentBody:     多 Agent 任务触发载荷
StreamEventsBody:      会话事件流订阅载荷
StreamStatusBody:      全局状态通道订阅载荷
HitlDecisionBody:      人工确认/方案选择决策载荷

修改记录:
26-12-08    郑朝军          按编码规范整理注释与格式
"""


from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field


class AgentBaseBody(BaseModel):
    '''智能体接口请求基类：允许前端透传扩展字段'''

    model_config = ConfigDict(extra='allow', populate_by_name=True)


class ModelUpsertBody(AgentBaseBody):
    '''模型新增/更新载荷'''

    data: dict[str, Any] = Field(default_factory=dict, description='模型配置数据')


class IdBody(AgentBaseBody):
    '''按主键删除载荷'''

    id: int | str | None = Field(default=None, description='主键')


class ServerKeyBody(AgentBaseBody):
    '''按服务器标识删除载荷'''

    server_key: str | None = Field(default=None, description='服务器标识')


class McpToolsBody(AgentBaseBody):
    '''MCP 工具列表查询载荷'''

    name: str | None = Field(default=None, description='MCP 服务器名称或标识')
    server_key: str | None = Field(default=None, description='MCP 服务器标识')


class SessionListBody(AgentBaseBody):
    '''会话列表查询载荷'''

    page: int = Field(default=1, description='页码')
    page_size: int = Field(default=20, description='每页条数')
    user_id: int = Field(default=1, description='用户ID')


class SessionHistoryBody(AgentBaseBody):
    '''会话历史查询载荷'''

    session_id: str = Field(description='会话标识')
    page: int = Field(default=1, description='页码')
    page_size: int = Field(default=100, description='每页条数')
    before_msg_idx: int | None = Field(default=None, description='向上加载游标')


class SessionIdBody(AgentBaseBody):
    '''会话标识载荷

    ``session_id`` 有意不设为必填：参考实现缺参时返回 ``{"ret":1,"msg":"Missing session_id"}``，
    若交由 pydantic 校验会先抛 422，前端拿不到统一的 ret 结构。
    '''

    session_id: str | None = Field(default=None, description='会话标识')


class ChatMessageItem(AgentBaseBody):
    '''会话消息条目'''

    role: str = Field(default='user', description='消息角色')
    content: Any = Field(default='', description='消息内容')


class RunAgentTaskBody(AgentBaseBody):
    '''单 Agent 任务触发载荷'''

    model: str | None = Field(default=None, description='模型标识')
    message: list[ChatMessageItem] | str = Field(default_factory=list, description='消息数组')
    # 同样不设必填：缺参由接口层返回 ret=1 + Missing session_id，避免 422 破坏协议
    session_id: str | None = Field(default=None, description='会话标识')
    isthink: bool = Field(default=False, description='是否启用思考模式')
    files: list[Any] = Field(default_factory=list, description='附件列表（{name,filename,url,type,path}）')
    filesinfo: list[Any] = Field(default_factory=list, description='附件信息')
    role_key: str | None = Field(default=None, description='角色标识')
    mcp_servers: list[str] = Field(default_factory=list, description='MCP服务器列表')
    skills: list[str] = Field(default_factory=list, description='技能列表')
    tools: list[str] = Field(default_factory=list, description='工具列表')
    kbs: list[str] = Field(default_factory=list, description='知识库列表')
    plan_mode: bool = Field(default=False, description='是否启用计划模式')
    bound: list[float] = Field(default_factory=list, description='空间范围约束')
    pipeline_type: str = Field(default='single', description='编排模式（single/sequential/fanout/debate/team）')
    user_id: int = Field(default=1, description='用户ID')
    auth_token: str | None = Field(default=None, exclude=True, description='透传的认证令牌（仅运行时拉取附件用，不落库）')


class RunMultiAgentBody(AgentBaseBody):
    '''多 Agent 任务触发载荷'''

    agents: list[Any] = Field(default_factory=list, description='参与 Agent 列表')
    pipeline_type: Literal['sequential', 'fanout', 'debate', 'team'] = Field(
        default='sequential', description='运行模式'
    )
    rounds: int = Field(default=1, description='辩论轮次')
    session_id: str = Field(description='会话标识')
    model: str | None = Field(default=None, description='模型标识')
    message: list[ChatMessageItem] | str = Field(default_factory=list, description='消息数组')
    user_id: int = Field(default=1, description='用户ID')
    auth_token: str | None = Field(default=None, exclude=True, description='透传的认证令牌（仅运行时拉取附件用，不落库）')


class StreamEventsBody(AgentBaseBody):
    '''会话事件流订阅载荷'''

    session_id: str = Field(description='会话标识')
    since_seq: int = Field(default=0, description='断点序号')
    isstream: bool = Field(default=True, description='是否流式')
    with_history: int = Field(default=0, description='是否补齐历史')
    since_msg_idx: int = Field(default=0, description='历史消息水位')


class StreamStatusBody(AgentBaseBody):
    '''全局状态通道订阅载荷'''

    since_seq: int = Field(default=0, description='状态事件断点')
    skip_replay: bool = Field(default=True, description='是否跳过回放')
    isstream: bool = Field(default=True, description='是否流式')


class HitlDecisionBody(AgentBaseBody):
    '''人工确认/方案选择决策载荷'''

    reply_id: str = Field(description='回复ID')
    decision: Any = Field(default=None, description='决策结果')
    session_id: str = Field(description='会话标识')
    answers: list[dict[str, Any]] | None = Field(default=None, description='方案选择作答')
