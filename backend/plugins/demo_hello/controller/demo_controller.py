"""示例插件：验证插件运行时的最小可用链路。

路由前缀必须位于插件命名空间内（``/demo_hello`` 或 ``/plugin/demo_hello``），
否则插件结构校验会拒绝注册。
"""

from common.router import APIRouterPro

demo_hello_controller = APIRouterPro(prefix='/demo_hello', order_num=200, tags=['示例插件'])


@demo_hello_controller.get('/hello', summary='示例插件问候')
async def hello() -> dict:
    """返回固定文案，用于验证插件路由已被注入。

    :return: 统一响应结构
    """
    return {'ret': 0, 'data': {'message': 'hello from demo_hello plugin'}}
