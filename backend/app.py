"""本地/容器启动入口。

用法::

    python app.py                 # 默认加载 .env.dev
    python app.py --env pg        # 加载 .env.pg（PostgreSQL）
    python app.py --env dockermy  # 加载 .env.dockermy（容器内 MySQL）
"""

import uvicorn

from config.env import AppConfig
from server import create_app

if __name__ != '__main__':
    app = create_app()

if __name__ == '__main__':
    uvicorn.run(
        app='server:create_app',
        host=AppConfig.app_host,
        port=AppConfig.app_port,
        root_path=AppConfig.app_root_path,
        reload=AppConfig.app_reload,
        workers=AppConfig.app_workers,
        factory=True,
    )
