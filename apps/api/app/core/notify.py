"""通知组件（C4 简化实现）。

站内通知先以结构化日志占位（数据模型未规划 notification 表），
邮件通知预留（SMTP 软依赖，失败降级为站内通知）。
"""

import logging

logger = logging.getLogger("app.notify")


def notify(user_id: int, event: str, payload: dict | None = None) -> None:
    """发送通知：记录结构化日志；邮件预留。"""
    logger.info("通知 user_id=%s event=%s payload=%s", user_id, event, payload or {})
    # TODO: SMTP 邮件通知（软依赖，失败降级为站内通知）
