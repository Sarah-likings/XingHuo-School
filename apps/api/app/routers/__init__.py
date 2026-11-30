"""路由聚合：统一挂载到 `/api` 前缀下。"""

from fastapi import APIRouter

from app.routers import (
    admin,
    auth,
    chat,
    health,
    order,
    post,
    report,
    review,
    task,
    verify,
    wallet,
)

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(verify.router)
api_router.include_router(admin.router)
api_router.include_router(task.router)
api_router.include_router(wallet.router)
api_router.include_router(order.router)
api_router.include_router(review.router)
api_router.include_router(chat.router)
api_router.include_router(post.router)
api_router.include_router(report.router)
