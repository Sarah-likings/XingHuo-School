"""FastAPI 应用入口：中间件、异常处理器、路由注册、定时任务。"""

from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.core.exception_handlers import register_exception_handlers
from app.core.logging import setup_logging
from app.core.middleware import TraceContextMiddleware
from app.core.scheduler import start_scheduler
from app.routers import api_router
from app.routers import ws as ws_router


def _lifespan_with_scheduler():
    @asynccontextmanager
    async def lifespan(app: FastAPI):
        scheduler = start_scheduler()
        try:
            yield
        finally:
            scheduler.shutdown()

    return lifespan


def create_app() -> FastAPI:
    setup_logging()
    app = FastAPI(
        title="星火校园 API",
        version="0.1.0",
        description="星火校园任务互助平台后端接口（FastAPI + SQLAlchemy + PostgreSQL）",
        lifespan=_lifespan_with_scheduler(),
    )
    app.add_middleware(TraceContextMiddleware)
    register_exception_handlers(app)
    app.include_router(api_router, prefix="/api")
    app.include_router(ws_router.router)  # WebSocket 不设 /api 前缀
    return app


app = create_app()
