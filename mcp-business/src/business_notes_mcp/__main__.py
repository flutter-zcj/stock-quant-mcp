"""``python -m business_notes_mcp`` 启动入口。

把模块运行转交 ``cli.main``，其返回值直接作为进程退出码。

包含函数:
无（仅模块级启动分支）

修改记录:
26-12-15    郑朝军          照 zgis-seed-mcp 结构重构
"""


from business_notes_mcp.cli import main


if __name__ == '__main__':
    raise SystemExit(main())
