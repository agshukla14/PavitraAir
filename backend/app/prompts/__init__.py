"""
Centralized prompt engineering module for PavitraAir AI services.
All prompt templates are versioned, sanitized, and guardrailed against prompt injection.
"""

from .chat_assistant import (
    CHAT_SYSTEM_INSTRUCTION,
    build_chat_prompt,
)
from .daily_planner import (
    ACTION_PLAN_SYSTEM_INSTRUCTION,
    build_action_plan_prompt,
)
from .indoor_guidance import (
    INDOOR_SYSTEM_INSTRUCTION,
    build_indoor_guidance_prompt,
)
from .recommendations import (
    RECOMMENDATION_SYSTEM_INSTRUCTION,
    build_recommendation_prompt,
)

__all__ = [
    "RECOMMENDATION_SYSTEM_INSTRUCTION",
    "build_recommendation_prompt",
    "ACTION_PLAN_SYSTEM_INSTRUCTION",
    "build_action_plan_prompt",
    "INDOOR_SYSTEM_INSTRUCTION",
    "build_indoor_guidance_prompt",
    "CHAT_SYSTEM_INSTRUCTION",
    "build_chat_prompt",
]
