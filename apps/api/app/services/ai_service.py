"""AI 草稿：一句话生成任务草稿（规则引擎 + 大模型适配器）。"""

import logging
import re
from datetime import UTC, datetime, timedelta
from decimal import Decimal, InvalidOperation

import httpx

from app.core.config import settings
from app.core.enums import TaskCategory
from app.services.ai.llm_adapter import LLMAdapter

logger = logging.getLogger("app.ai")

# 分类关键词映射（规则引擎）
_CATEGORY_WORDS = {
    TaskCategory.EXPRESS.value: ("快递", "取件", "取快递", "代拿", "代取"),
    TaskCategory.TUTOR.value: ("辅导", "高数", "讲题", "补课", "答疑"),
    TaskCategory.REPAIR.value: ("修电脑", "重装", "维修", "装系统"),
    TaskCategory.PRINT.value: ("打印", "资料", "复印"),
    TaskCategory.ERRAND.value: ("跑腿", "代买", "代购", "帮买"),
}

_REWARD_RE = re.compile(r"(\d+(?:\.\d+)?)\s*[块元]")
_PLACE_WORDS = ("东门", "西门", "图书馆", "宿舍", "食堂", "教学楼", "快递点")


class AIService:
    def generate_draft(self, text: str) -> dict:
        """生成草稿：开关开启且配了 key 才调大模型，失败分类记录后降级规则引擎。"""
        if settings.feature_ai_llm and settings.llm_api_key:
            try:
                return self._normalize_llm_draft(LLMAdapter().generate_draft(text), text)
            except httpx.TimeoutException as exc:
                logger.warning("大模型调用超时，降级规则引擎: %s", exc)
            except httpx.HTTPStatusError as exc:
                logger.warning("大模型接口错误(%s)，降级规则引擎", exc.response.status_code)
            except Exception as exc:  # noqa: BLE001 —— 解析/结构错误统一降级
                logger.warning("大模型解析失败，降级规则引擎: %s", exc)
        return self._rule_parse(text)

    def _normalize_llm_draft(self, raw: dict, text: str) -> dict:
        """校验大模型输出：字段缺失/类型错误抛异常（由调用方降级）。"""
        category_str = str(raw.get("category", "")).upper()
        try:
            category = TaskCategory(category_str)
        except ValueError as exc:
            raise ValueError(f"无效分类: {category_str!r}") from exc
        return {
            "category": category,
            "title": str(raw.get("title") or text[:20])[:20],
            "description": str(raw.get("description") or text),
            "reward": self._parse_reward_value(raw.get("reward")),
            "place": raw.get("place") or self._parse_place(text),
            "deadline": self._parse_deadline_value(raw.get("deadline"))
            or self._parse_deadline(text),
        }

    @staticmethod
    def _parse_reward_value(value) -> Decimal | None:
        if value is None:
            return None
        try:
            return Decimal(str(value))
        except InvalidOperation:
            return None

    @staticmethod
    def _parse_deadline_value(value) -> datetime | None:
        if value is None:
            return None
        try:
            return datetime.fromisoformat(str(value).replace("Z", "+00:00"))
        except ValueError:
            return None

    def _rule_parse(self, text: str) -> dict:
        return {
            "category": self._parse_category(text),
            "title": text[:20],
            "description": text,
            "reward": self._parse_reward(text),
            "place": self._parse_place(text),
            "deadline": self._parse_deadline(text),
        }

    @staticmethod
    def _parse_category(text: str) -> TaskCategory:
        for category, words in _CATEGORY_WORDS.items():
            if any(word in text for word in words):
                return TaskCategory(category)
        return TaskCategory.OTHER

    @staticmethod
    def _parse_reward(text: str) -> Decimal | None:
        match = _REWARD_RE.search(text)
        if not match:
            return None
        try:
            return Decimal(match.group(1))
        except InvalidOperation:
            return None

    @staticmethod
    def _parse_place(text: str) -> str | None:
        for word in _PLACE_WORDS:
            if word in text:
                return word
        return None

    @staticmethod
    def _parse_deadline(text: str) -> datetime:
        days = 2 if "后天" in text else 1
        return datetime.now(UTC) + timedelta(days=days)
