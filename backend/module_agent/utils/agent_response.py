"""智能体接口响应封装。

对齐 zpub_chat agentApi 协议：成功 ``{"ret": 0, "data": {...}}``，
失败 ``{"ret": 1, "msg": "..."}``（同时保留 ``error`` 别名），并提供密钥脱敏与
SSE 单行 JSON 序列化。

包含类:
AgentResponseUtil:    智能体接口响应封装
    success:          成功响应
    failed:           失败响应
    mask_secret:      密钥脱敏
    dumps:            SSE 事件序列化（单行 JSON，禁止换行）

修改记录:
26-12-08    郑朝军          按编码规范整理注释与格式
"""


import json
from datetime import date, datetime
from decimal import Decimal
from typing import Any

from fastapi.responses import JSONResponse


class AgentResponseUtil:
    '''智能体接口响应封装

    对齐 zpub_chat agentApi 协议：成功 `{"ret": 0, "data": {...}}`，
    失败 `{"ret": 1, "msg": "..."}`；不沿用宿主 `{code, msg, data}` 结构。
    '''

    RET_SUCCESS: int = 0
    # 参考实现（gisedzagent）业务失败统一 ret=1，前端按 ret 非 0 判定后直接取 msg，
    # 旧版用 -1 会让「读取 msg」的前端拿到空提示
    RET_FAILED: int = 1

    @classmethod
    def _normalize(cls, value: Any) -> Any:
        """递归转换不可 JSON 序列化的值

        参数:
            value (Any): 原始值

        返回:
            可序列化的值
        """
        if isinstance(value, dict):
            return {str(key): cls._normalize(item) for key, item in value.items()}
        if isinstance(value, (list, tuple, set)):
            return [cls._normalize(item) for item in value]
        if isinstance(value, Decimal):
            return str(value)
        if isinstance(value, datetime):
            return value.strftime('%Y-%m-%d %H:%M:%S')
        if isinstance(value, date):
            return value.strftime('%Y-%m-%d')
        return value

    @classmethod
    def success(cls, data: Any = None) -> JSONResponse:
        """成功响应

        参数:
            data (Any): 业务数据

        返回:
            JSON 响应
        """
        return JSONResponse(content={'ret': cls.RET_SUCCESS, 'data': cls._normalize(data if data is not None else {})})

    @classmethod
    def failed(cls, message: str, ret: int | None = None, **extra: Any) -> JSONResponse:
        """        失败响应

        与参考实现保持一致：`msg` 为前端直接展示的提示文案；
        `error` 作为同值别名保留，兼容历史调用方按 `error` 取值。

        参数:
            message (str): 错误信息
            ret (int | None): 返回码
            extra (Any): 附加字段

        返回:
            JSON 响应
        """
        content = {'ret': cls.RET_FAILED if ret is None else ret, 'msg': message, 'error': message}
        content.update(extra)
        return JSONResponse(content=cls._normalize(content))

    @classmethod
    def mask_secret(cls, value: str | None) -> str | None:
        """密钥脱敏

        参数:
            value (str | None): 原始密钥

        返回:
            脱敏后的密钥
        """
        if not value:
            return value
        text = str(value)
        if len(text) <= 8:
            return '******'
        return f'{text[:4]}****{text[-4:]}'

    @classmethod
    def dumps(cls, payload: Any) -> str:
        """SSE 事件序列化（单行 JSON，禁止换行）

        参数:
            payload (Any): 事件载荷

        返回:
            JSON 文本
        """
        return json.dumps(cls._normalize(payload), ensure_ascii=False, separators=(',', ':'))
