"""数据权限依赖（全放行版本）。

本服务不启用 RuoYi 的数据权限体系（部门/角色数据范围），
保留 `GetDataScope` / `DataScopeDependency` 的同名接口，统一返回恒真条件，
使既有插件（如 AI 管理插件）无需改动即可运行。
"""

from fastapi import Depends, params, Request
from sqlalchemy import true
from sqlalchemy.sql.elements import ColumnElement
from sqlalchemy.orm import DeclarativeBase as Base


class GetDataScope:
    """
    获取数据权限查询条件（恒真实现）
    """

    def __init__(
        self,
        query_alias: Base,
        user_alias: str | None = 'user_id',
        dept_alias: str | None = 'dept_id',
    ) -> None:
        """
        初始化数据权限依赖

        :param query_alias: 所要查询表对应的sqlalchemy模型类
        :param user_alias: 用户id字段别名（保留参数）
        :param dept_alias: 部门id字段别名（保留参数）
        """
        self.query_alias = query_alias
        self.user_alias = user_alias
        self.dept_alias = dept_alias

    def __call__(self, request: Request) -> ColumnElement:
        """
        返回恒真的过滤条件

        :param request: 当前请求对象
        :return: SQLAlchemy 布尔表达式（恒真）
        """
        return true()


def DataScopeDependency(  # noqa: N802
    query_alias: Base,
    user_alias: str | None = 'user_id',
    dept_alias: str | None = 'dept_id',
) -> params.Depends:
    """
    生成数据权限依赖

    :param query_alias: 所要查询表对应的sqlalchemy模型类
    :param user_alias: 用户id字段别名
    :param dept_alias: 部门id字段别名
    :return: 依赖对象
    """
    return Depends(GetDataScope(query_alias, user_alias, dept_alias))
