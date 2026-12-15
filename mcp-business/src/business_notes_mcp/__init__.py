"""stock-quant 笔记查询 MCP 服务包入口。

对外暴露运行配置与 MCP 服务构建函数，支持独立进程与宿主嵌入两种装配方式。

包含类：
Settings:
    运行配置，含数据源与监听参数。

包含函数:
load_settings:    从环境变量组装配置
build_server:     构建 FastMCP 实例

修改记录:
26-12-15    郑朝军          照 zgis-seed-mcp 结构重构
"""


from business_notes_mcp.config import Settings, load_settings
from business_notes_mcp.server import build_server


__all__ = ['Settings', 'load_settings', 'build_server', '__version__']
__version__ = '0.1.0'
