"""定时任务调度（APScheduler）。

超时兜底（每分钟）+ 资金对账（每日 03:30）。均幂等、可手工补跑（后台接口）。
"""

import logging

from apscheduler.schedulers.background import BackgroundScheduler

from app.core.database import SessionLocal
from app.services.order_service import OrderService
from app.services.wallet_service import WalletService

logger = logging.getLogger("app.scheduler")


def _check_overdue_job() -> None:
    db = SessionLocal()
    try:
        count = OrderService(db).check_overdue()
        if count:
            logger.info("超时兜底处理 %s 条订单", count)
    except Exception as exc:  # noqa: BLE001 —— 定时任务容错，单轮失败下轮重试
        logger.warning("超时兜底任务失败: %s", exc)
    finally:
        db.close()


def _reconcile_job() -> None:
    db = SessionLocal()
    try:
        result = WalletService(db).reconcile()
        logger.info("对账结果: %s", result["status"])
    except Exception as exc:  # noqa: BLE001
        logger.warning("对账任务失败: %s", exc)
    finally:
        db.close()


def start_scheduler() -> BackgroundScheduler:
    scheduler = BackgroundScheduler()
    scheduler.add_job(_check_overdue_job, "interval", minutes=1, id="check_overdue")
    scheduler.add_job(_reconcile_job, "cron", hour=3, minute=30, id="reconcile")
    scheduler.start()
    return scheduler
