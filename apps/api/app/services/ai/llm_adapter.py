"""大模型适配器（统一 DeepSeek，OpenAI 兼容协议）。

配置了 `LLM_API_KEY` 才启用；httpx 直连，不引入 openai SDK。
超时/报错由调用方捕获后降级规则引擎。
"""

import json

import httpx

from app.core.config import settings

_SYSTEM_PROMPT = (
    "你是校园任务解析助手，把用户的一句话需求转成 JSON，字段："
    '{"category": "分类", "title": "标题", "description": "描述", '
    '"reward": "金额字符串或 null", "place": "地点或 null", '
    '"deadline": "ISO 时间或 null"}。'
    "分类只能从 EXPRESS/TUTOR/REPAIR/PRINT/ERRAND/OTHER 中选。"
)


class LLMAdapter:
    def generate_draft(self, text: str) -> dict:
        resp = httpx.post(
            f"{settings.llm_base_url}/v1/chat/completions",
            headers={"Authorization": f"Bearer {settings.llm_api_key}"},
            json={
                "model": settings.llm_model,
                "messages": [
                    {"role": "system", "content": _SYSTEM_PROMPT},
                    {"role": "user", "content": text},
                ],
                "response_format": {"type": "json_object"},
            },
            timeout=3.0,
        )
        resp.raise_for_status()
        content = resp.json()["choices"][0]["message"]["content"]
        return json.loads(content)
