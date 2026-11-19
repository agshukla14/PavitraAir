from abc import ABC, abstractmethod
from typing import Dict, Any, List
from ..schemas.recommendation import PersonalizedRecommendationsResponse


class BaseAIProvider(ABC):
    """
    Abstract contract for GenAI recommendation providers.
    Enables pluggable providers (Google Gemini, Anthropic, local LLM) without altering business logic.
    """

    @abstractmethod
    def is_configured(self) -> bool:
        """Return True if credentials and configuration are properly set."""
        pass

    @abstractmethod
    async def generate_recommendations(
        self,
        context: Dict[str, Any],
    ) -> PersonalizedRecommendationsResponse:
        """Generate structured personalized air quality recommendations."""
        pass

    @abstractmethod
    async def generate_chat_response(
        self,
        message: str,
        context: Dict[str, Any],
        history: List[Dict[str, str]],
    ) -> str:
        """Generate conversational air quality assistant response."""
        pass
