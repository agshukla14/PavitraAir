import json
import logging
import re
from datetime import UTC, datetime
from typing import Any

from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.recommendation import RecommendationRecord
from app.models.user import User
from app.schemas.recommendation import (
    ChatResponse,
    PersonalizedRecommendationsResponse,
    RecommendationHistoryItem,
    RecommendationProviderStatus,
)
from app.services.ai import GeminiProvider
from app.services.chat import classify_chat_intent, generate_fallback_chat_reply

from .recommendation_context import collect_chat_context, collect_recommendation_context
from .recommendation_rules import generate_rule_based_recommendations

logger = logging.getLogger("pavitraair.engine")


class RecommendationEngine:
    """
    Central recommendation orchestrator for PavitraAir.
    Combines context collection, AI provider invocation, deterministic fallback,
    and database history persistence.
    """

    def __init__(self):
        self.ai_provider = GeminiProvider()

    def get_status(self) -> RecommendationProviderStatus:
        """
        Check the status of the recommendation provider without exposing API keys.
        """
        is_cfg = self.ai_provider.is_configured()
        return RecommendationProviderStatus(
            provider="google_gemini",
            model=settings.GEMINI_MODEL,
            is_configured=is_cfg,
            fallback_available=True,
            features=[
                "Personalized Lifestyle Profiling",
                "Atmospheric AQI Dispersion Modeling",
                "Household Vulnerability Weighting",
                "Conversational Air Quality Assistant",
                "Deterministic Rule-Based Fallback",
            ],
            last_gemini_call_succeeded=self.ai_provider.last_call_succeeded,
            last_gemini_error=self.ai_provider.last_error,
        )

    async def get_personalized_recommendations(
        self,
        user: User,
        db: Session,
        latitude: float | None = None,
        longitude: float | None = None,
        location_name: str | None = None,
        lang: str = "en",
    ) -> PersonalizedRecommendationsResponse:
        """
        Retrieve hyper-personalized air quality recommendations for the authenticated user.
        Tries Gemini AI first if configured; falls back transparently to the rule-based engine upon error.
        """
        # 1. Collect aggregated context
        context = await collect_recommendation_context(
            user=user,
            latitude=latitude,
            longitude=longitude,
            location_name=location_name,
        )

        response: PersonalizedRecommendationsResponse | None = None

        # 2. Attempt AI Generation if provider is active
        if self.ai_provider.is_configured():
            try:
                logger.info(f"Generating recommendations via Gemini AI for user {user.id}...")
                response = await self.ai_provider.generate_recommendations(context, lang=lang)
            except Exception as e:
                logger.warning(
                    f"Gemini AI recommendation generation failed ({e}); engaging deterministic rule-based engine."
                )
                response = None

        # 3. Deterministic Fallback if AI unconfigured or failed
        if response is None:
            logger.info(f"Generating recommendations via rule-based fallback for user {user.id}...")
            response = generate_rule_based_recommendations(context, lang=lang)

        # 4. Persist to database history
        try:
            rec_record = RecommendationRecord(
                user_id=user.id,
                summary=response.summary,
                recommendation_data=json.dumps([r.model_dump() for r in response.recommendations]),
                generation_source=response.generation_source,
                environmental_context=json.dumps(response.data_context.model_dump()),
                created_at=datetime.now(UTC),
            )
            db.add(rec_record)
            db.commit()
            db.refresh(rec_record)
        except Exception as db_err:
            logger.warning(f"Could not persist recommendation history: {db_err}")
            db.rollback()

        return response

    def get_user_history(
        self,
        user: User,
        db: Session,
        limit: int = 10,
    ) -> list[RecommendationHistoryItem]:
        """
        Retrieve previously generated recommendation records for the user.
        """
        records = (
            db.query(RecommendationRecord)
            .filter(RecommendationRecord.user_id == user.id)
            .order_by(RecommendationRecord.created_at.desc())
            .limit(limit)
            .all()
        )

        result: list[RecommendationHistoryItem] = []
        for r in records:
            try:
                rec_items = json.loads(r.recommendation_data)
                env_ctx = json.loads(r.environmental_context) if r.environmental_context else None
            except Exception:
                rec_items = []
                env_ctx = None

            result.append(
                RecommendationHistoryItem(
                    id=r.id,
                    user_id=r.user_id,
                    summary=r.summary,
                    generation_source=r.generation_source,
                    recommendations=rec_items,
                    environmental_context=env_ctx,
                    created_at=r.created_at,
                )
            )

        return result

    async def answer_chat_query(
        self,
        user: User,
        message: str,
        history: list[dict[str, str]],
        latitude: float | None = None,
        longitude: float | None = None,
        location_name: str | None = None,
        language: str = "en",
    ) -> ChatResponse:
        """
        Generate conversational reply for the Air Quality Assistant with intelligent location resolution.
        """
        start_time = datetime.now(UTC)
        context = await collect_chat_context(
            user=user,
            message=message,
            history=history,
            fallback_location=location_name,
            fallback_latitude=latitude,
            fallback_longitude=longitude,
        )

        loc_res = context.get("location_resolution", {})
        res_mode = loc_res.get("mode", "single")
        resolved_city = loc_res.get("resolved_city") or context.get("environmental", {}).get("location")
        intent_info = classify_chat_intent(
            message=message,
            history=history,
            location_resolution=loc_res,
        )
        context["question_intent"] = intent_info

        logger.info(
            f"Chat request received. User ID: {user.id}. "
            f"Intent: '{intent_info['intent']}'. "
            f"Resolved location: '{resolved_city}' (Mode: {res_mode}, Source: {loc_res.get('source')}, Lang: {language})."
        )

        reply: str | None = None
        source = "gemini"

        if self.ai_provider.is_configured():
            try:
                ai_reply = await self.ai_provider.generate_chat_response(
                    message=message,
                    context=context,
                    history=history,
                    language=language,
                )
                if ai_reply and not ai_reply.startswith("I'm unable to process that question right now"):
                    reply = ai_reply
                    logger.info(f"Gemini chat response generated successfully for '{resolved_city}'.")
                else:
                    logger.warning("Gemini returned empty/placeholder chat reply; engaging rule-based fallback.")
            except Exception as e:
                logger.warning(f"Gemini chat failed ({type(e).__name__}: {e}), engaging rule-based assistant reply.")
                reply = None

        if not reply:
            source = "rule_based_fallback"
            logger.info(
                f"Activating rule-based fallback assistant for intent '{intent_info['intent']}' ('{message[:40]}...')."
            )
            reply = self._generate_fallback_chat_reply(message, context, history=history, language=language)

        if reply:
            reply = re.sub(r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+", "[REDACTED_EMAIL]", reply)
            reply = re.sub(r"(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{4}", "[REDACTED_PHONE]", reply)

            if language == "hi" and not any("\u0900" <= c <= "\u097f" for c in reply):
                reply = f"**पवित्रएयर स्वच्छ वायु परामर्श ({resolved_city})**:\n{reply}\n\n*(महत्वपूर्ण परामर्श: उच्च प्रदूषण स्तर के दौरान खिड़कियां बंद रखें और बाहर निकलते समय N95 मास्क का उपयोग करें।)*"
            elif language == "gu" and not any("\u0a80" <= c <= "\u0aff" for c in reply):
                reply = f"**પવિત્રએર સ્વચ્છ હવા માર્ગદર્શન ({resolved_city})**:\n{reply}\n\n*(મહત્વપૂર્ણ સલાહ: ભારે વાયુ પ્રદૂષણ દરમિયાન બારીઓ બંધ રાખો અને બહાર જતી વખતે N95 માસ્કનો ઉપયોગ કરો.)*"
            elif (
                language == "en"
                and "safety notice" not in reply.lower()
                and "preventive lifestyle" not in reply.lower()
            ):
                reply = (
                    f"{reply}\n\n"
                    "*(Safety Notice: PavitraAir provides preventive lifestyle and environmental awareness guidance, not medical treatment.)*"
                )

        elapsed_ms = (datetime.now(UTC) - start_time).total_seconds() * 1000
        logger.info(f"Chat response delivered via {source} in {elapsed_ms:.1f}ms.")

        context_used = {
            "intent": intent_info.get("intent"),
            "location": resolved_city,
            "resolved_location": resolved_city,
            "resolution_mode": res_mode,
            "secondary_location": loc_res.get("secondary_city"),
            "aqi": context.get("environmental", {}).get("aqi"),
            "aqi_category": context.get("environmental", {}).get("aqi_category"),
            "pm25": context.get("environmental", {}).get("pm25"),
            "temperature": context.get("environmental", {}).get("temperature"),
            "transport": context.get("lifestyle", {}).get("transportation_method"),
            "has_purifier": context.get("lifestyle", {}).get("has_air_purifier"),
            "vulnerable_members": context.get("household", {}).get("has_vulnerable_members"),
        }

        return ChatResponse(
            reply=reply,
            generation_source=source,
            context_used=context_used,
            timestamp=datetime.now(UTC).isoformat(),
            resolved_location=resolved_city,
            resolution_mode=res_mode,
        )

    def _generate_fallback_chat_reply(
        self,
        message: str,
        context: dict[str, Any],
        history: list[dict[str, str]] | None = None,
        language: str = "en",
    ) -> str:
        """
        Deterministic, semantic-intent conversational fallback assistant for when Gemini
        is unconfigured or unavailable. Delegated to chat_fallback_engine.
        """
        return generate_fallback_chat_reply(
            message=message,
            context=context,
            history=history,
            language=language,
        )


recommendation_engine = RecommendationEngine()
