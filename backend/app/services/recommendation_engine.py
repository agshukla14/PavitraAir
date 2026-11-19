import json
import logging
from typing import Dict, Any, List, Optional
from datetime import datetime, timezone
from sqlalchemy.orm import Session

from ..core.config import settings
from ..models.user import User
from ..models.recommendation import RecommendationRecord
from ..schemas.recommendation import (
    PersonalizedRecommendationsResponse,
    RecommendationHistoryItem,
    ChatResponse,
    RecommendationProviderStatus,
)
from .recommendation_context import collect_recommendation_context
from .recommendation_rules import generate_rule_based_recommendations
from .gemini_provider import GeminiProvider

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
        )

    async def get_personalized_recommendations(
        self,
        user: User,
        db: Session,
        latitude: Optional[float] = None,
        longitude: Optional[float] = None,
        location_name: Optional[str] = None,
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

        response: Optional[PersonalizedRecommendationsResponse] = None

        # 2. Attempt AI Generation if provider is active
        if self.ai_provider.is_configured():
            try:
                logger.info(f"Generating recommendations via Gemini AI for user {user.id}...")
                response = await self.ai_provider.generate_recommendations(context)
            except Exception as e:
                logger.warning(
                    f"Gemini AI recommendation generation failed ({e}); engaging deterministic rule-based engine."
                )
                response = None

        # 3. Deterministic Fallback if AI unconfigured or failed
        if response is None:
            logger.info(f"Generating recommendations via rule-based fallback for user {user.id}...")
            response = generate_rule_based_recommendations(context)

        # 4. Persist to database history
        try:
            rec_record = RecommendationRecord(
                user_id=user.id,
                summary=response.summary,
                recommendation_data=json.dumps([r.model_dump() for r in response.recommendations]),
                generation_source=response.generation_source,
                environmental_context=json.dumps(response.data_context.model_dump()),
                created_at=datetime.now(timezone.utc),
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
    ) -> List[RecommendationHistoryItem]:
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

        result: List[RecommendationHistoryItem] = []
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
        history: List[Dict[str, str]],
        latitude: Optional[float] = None,
        longitude: Optional[float] = None,
    ) -> ChatResponse:
        """
        Generate conversational reply for the Air Quality Assistant.
        """
        context = await collect_recommendation_context(
            user=user,
            latitude=latitude,
            longitude=longitude,
        )

        reply: Optional[str] = None
        source = "gemini"

        if self.ai_provider.is_configured():
            try:
                reply = await self.ai_provider.generate_chat_response(
                    message=message,
                    context=context,
                    history=history,
                )
            except Exception as e:
                logger.warning(f"Gemini chat failed ({e}), engaging rule-based assistant reply.")
                reply = None

        if not reply:
            source = "rule_based_fallback"
            reply = self._generate_fallback_chat_reply(message, context)

        context_used = {
            "location": context.get("environmental", {}).get("location"),
            "aqi": context.get("environmental", {}).get("aqi"),
            "aqi_category": context.get("environmental", {}).get("aqi_category"),
            "pm25": context.get("environmental", {}).get("pm25"),
            "transport": context.get("lifestyle", {}).get("transportation_method"),
            "has_purifier": context.get("lifestyle", {}).get("has_air_purifier"),
            "vulnerable_members": context.get("household", {}).get("has_vulnerable_members"),
        }

        return ChatResponse(
            reply=reply,
            generation_source=source,
            context_used=context_used,
            timestamp=datetime.now(timezone.utc).isoformat(),
        )

    def _generate_fallback_chat_reply(self, message: str, context: Dict[str, Any]) -> str:
        """
        Rule-based conversational fallback assistant for when Gemini is unconfigured or unavailable.
        """
        msg = message.lower().strip()
        env = context.get("environmental", {})
        ls = context.get("lifestyle", {})
        hh = context.get("household", {})

        loc = env.get("location", "your area")
        aqi = env.get("aqi", 100)
        cat = env.get("aqi_category", "Moderate")
        pm25 = env.get("pm25", 35.0)
        transport = ls.get("transportation_method", "transit")
        has_purifier = ls.get("has_air_purifier", False)
        children = hh.get("children_count", 0)
        elderly = hh.get("elderly_count", 0)

        if any(w in msg for w in ["exercise", "jog", "workout", "run", "walk", "park"]):
            if aqi > 100:
                return (
                    f"In **{loc}**, air quality is currently **{cat}** (US AQI **{aqi}**, PM2.5: **{pm25} µg/m³**). "
                    f"During elevated particulate levels, deep and rapid breathing during intense outdoor exercise increases particle deposition in lower airways. "
                    f"We recommend moving high-intensity workouts indoors or postponing outdoor cardio until midday when atmospheric dispersion improves."
                )
            else:
                return (
                    f"Current air quality in **{loc}** is **{cat}** (US AQI **{aqi}**). "
                    f"Atmospheric dispersion is favorable. Outdoor exercise is generally safe for healthy individuals today. Enjoy your workout!"
                )

        if any(w in msg for w in ["commute", "travel", "traffic", "route", "drive", "bike", "metro"]):
            if transport in ["Two-wheeler", "Walking", "Cycling"] and aqi > 100:
                return (
                    f"Since you commute via **{transport}**, you face direct exposure to roadside particulate and exhaust. "
                    f"With **{cat}** conditions in **{loc}**, we recommend wearing a snug **N95 respirator** during your commute "
                    f"and choosing secondary roads over congested arterial corridors where idling exhaust concentrates."
                )
            else:
                return (
                    f"For your **{transport}** commute in **{loc}** (US AQI **{aqi}**): keep vehicle air recirculation on if driving, "
                    f"or maintain gentle acceleration to minimize emissions and passenger cabin exhaust intake."
                )

        if any(w in msg for w in ["home", "indoor", "purifier", "window", "ventilat", "clean air"]):
            if has_purifier:
                return (
                    f"Your profile indicates you have an air purifier equipped at home. "
                    f"With outdoor air in **{loc}** at **{cat}** (PM2.5: {pm25} µg/m³), keep bedroom and living area purifiers running on a continuous medium speed. "
                    f"Ensure windows and balcony doors are closed to maintain the Clean Air Delivery Rate (CADR)."
                )
            else:
                return (
                    f"Your home is not currently equipped with a mechanical air purifier. "
                    f"To keep indoor PM2.5 low while outdoor conditions are **{cat}**: "
                    f"1. Avoid indoor combustion (incense, open mosquito coils, unvented frying).\n"
                    f"2. Use high-power kitchen exhaust while cooking.\n"
                    f"3. Damp-mop floors instead of dry broom sweeping to avoid re-suspending settled dust."
                )

        if any(w in msg for w in ["child", "kid", "elder", "senior", "family", "asthma"]):
            return (
                f"Your household includes **{children} children** and **{elderly} seniors**. "
                f"Children inhale more air per kilogram of body weight than adults, and seniors have higher vulnerability to cardiovascular stress from fine particles. "
                f"In **{cat}** conditions, limit their time outdoors during early morning inversion hours and maintain clean indoor zones."
            )

        # General helpful synthesis
        return (
            f"Hello! Here is the latest intelligence for your profile:\n\n"
            f"- **Location**: {loc}\n"
            f"- **Current US AQI**: {aqi} ({cat})\n"
            f"- **Key Pollutant**: PM2.5 at {pm25} µg/m³ (Open-Meteo model estimate)\n"
            f"- **Your Routine**: Commutes via {transport}, {children} children and {elderly} seniors in household.\n\n"
            f"How else can I assist with your clean air decisions, commute timing, or home filtration today?"
        )


recommendation_engine = RecommendationEngine()
