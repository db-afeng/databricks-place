"""AI Gateway safety filter using Foundation Model API."""

from __future__ import annotations

import os

from openai import OpenAI


GUARDRAIL_MODEL = os.environ.get("GUARDRAIL_MODEL_ENDPOINT", "databricks-gpt-oss-20b")


def check_safety(client: OpenAI, prompt_text: str) -> tuple[bool, str | None]:
    """Run prompt through AI Gateway safety filter.

    Returns (is_safe, filter_reason). The LLM output is discarded —
    only the safety filter verdict matters.
    """
    try:
        response = client.chat.completions.create(
            model=GUARDRAIL_MODEL,
            messages=[{"role": "user", "content": prompt_text}],
            max_tokens=1,
        )
        if response.choices[0].finish_reason == "content_filter":
            return False, "Content filtered by AI Gateway"
        return True, None
    except Exception as e:
        error_str = str(e)
        if "content_filter" in error_str.lower() or "safety" in error_str.lower():
            return False, f"Blocked by AI Gateway: {error_str[:200]}"
        return True, None
