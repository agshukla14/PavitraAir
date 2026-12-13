import json
import logging
from datetime import UTC, datetime
from typing import Any

from sqlalchemy.orm import Session

from app.models.indoor import IndoorActionItem, IndoorGuidancePlan
from app.models.user import User
from app.schemas.indoor import IndoorActionItemSchema, IndoorGuidancePlanResponse
from app.services.ai import GeminiProvider
from app.services.recommendations import collect_recommendation_context

from .indoor_rules import (
    SAFETY_DISCLOSURE_TEXT,
    generate_rule_based_indoor_guidance,
    normalize_and_validate_indoor_ai_plan,
)

logger = logging.getLogger("pavitraair.indoor")


class IndoorEngine:
    """
    Personalized indoor air quality optimizer engine for PavitraAir.
    Orchestrates live outdoor context collection, Gemini AI generation with structured JSON,
    deterministic rule-based fallback, and database persistence.
    """

    def __init__(self):
        self.ai_provider = GeminiProvider()

    def _format_plan_response(self, plan: IndoorGuidancePlan, lang: str = "en") -> IndoorGuidancePlanResponse:
        """
        Formats a SQLAlchemy IndoorGuidancePlan model into IndoorGuidancePlanResponse schema.
        Calculates completion statistics dynamically.
        """
        from app.i18n import translate, verify_language_script

        from .indoor_rules import compute_rule_based_ventilation

        env_ctx: dict[str, Any] = {}
        if plan.environmental_context:
            try:
                env_ctx = json.loads(plan.environmental_context)
            except Exception:
                env_ctx = {}

        aqi_val = float(env_ctx.get("aqi") or 110)
        v_status = plan.ventilation_status
        v_summary = plan.ventilation_summary
        p_strategy = plan.purifier_strategy_summary
        s_disclosure = plan.safety_disclosure or SAFETY_DISCLOSURE_TEXT
        if lang in {"hi", "gu"} and (
            not verify_language_script(v_status, lang) or not verify_language_script(v_summary, lang)
        ):
            pm25_val = float(env_ctx.get("pm25") or 42.0)
            v_status, v_summary, _ = compute_rule_based_ventilation(
                aqi_val, pm25_val, plan.location_name or "Your Location", lang=lang
            )
        if lang in {"hi", "gu"} and not verify_language_script(p_strategy, lang):
            lower_p = p_strategy.lower()
            no_purifier = "without" in lower_p or "hardware" in lower_p or "no purifier" in lower_p
            if no_purifier:
                p_key = "no_purifier_good" if aqi_val <= 50 else "no_purifier_poor"
            else:
                p_key = "good" if aqi_val <= 50 else "moderate" if aqi_val <= 100 else "unhealthy"
            p_strategy = translate(f"indoor.purifier.{p_key}", lang)
        if lang in {"hi", "gu"} and not verify_language_script(s_disclosure, lang):
            s_disclosure = translate("indoor.safety_disclosure", lang)

        items_schema: list[IndoorActionItemSchema] = []
        zone_to_key = {
            "kitchen": "kitchen",
            "bedroom": "bedroom",
            "living_area": "living",
            "cleaning": "cleaning",
        }
        for itm in plan.items:
            title = itm.title
            desc = itm.description
            action = itm.action
            rationale = itm.rationale

            if lang in {"hi", "gu"} and not verify_language_script(title, lang):
                zk = zone_to_key.get(itm.zone)
                if zk:
                    title = translate(f"indoor.actions.{zk}.title", lang)
                    desc = translate(f"indoor.actions.{zk}.description", lang)
                    action = translate(f"indoor.actions.{zk}.action", lang)
                    rationale = translate(f"indoor.actions.{zk}.rationale", lang)

            items_schema.append(
                IndoorActionItemSchema(
                    id=itm.id,
                    plan_id=itm.plan_id,
                    zone=itm.zone,
                    title=title,
                    description=desc,
                    action=action,
                    rationale=rationale,
                    priority=itm.priority,
                    is_completed=bool(itm.is_completed),
                    order_index=itm.order_index,
                )
            )

        total_items = len(items_schema)
        completed_items = sum(1 for item in items_schema if item.is_completed)
        completion_pct = round((completed_items / total_items) * 100, 1) if total_items > 0 else 0.0

        return IndoorGuidancePlanResponse(
            id=plan.id,
            user_id=plan.user_id,
            plan_date=plan.plan_date,
            location_name=plan.location_name,
            ventilation_status=v_status,
            ventilation_summary=v_summary,
            purifier_strategy_summary=p_strategy,
            overall_status=plan.overall_status,
            generation_source=plan.generation_source,
            environmental_context=env_ctx,
            safety_disclosure=s_disclosure,
            total_items=total_items,
            completed_items=completed_items,
            completion_percentage=completion_pct,
            items=items_schema,
            created_at=plan.created_at,
            updated_at=plan.updated_at,
        )

    async def get_or_create_today_guidance(
        self,
        user: User,
        db: Session,
        location: str | None = None,
        latitude: float | None = None,
        longitude: float | None = None,
        lang: str = "en",
    ) -> IndoorGuidancePlanResponse:
        """
        Retrieves today's indoor guidance for the user, or automatically generates a new personalized plan
        if none exists for today or if the requested location differs.
        """
        today_str = datetime.now(UTC).strftime("%Y-%m-%d")

        existing_plan = (
            db.query(IndoorGuidancePlan)
            .filter(
                IndoorGuidancePlan.user_id == user.id,
                IndoorGuidancePlan.plan_date == today_str,
            )
            .first()
        )

        if existing_plan:
            # If location specified and differs significantly, refresh
            if location and existing_plan.location_name.strip().lower() != location.strip().lower():
                logger.info(
                    f"Existing indoor guidance location ({existing_plan.location_name}) differs from requested ({location}); refreshing."
                )
                return await self.regenerate_guidance(
                    user, db, location=location, latitude=latitude, longitude=longitude, lang=lang
                )
            return self._format_plan_response(existing_plan, lang=lang)

        # No plan exists yet for today -> generate fresh
        return await self.regenerate_guidance(
            user, db, location=location, latitude=latitude, longitude=longitude, lang=lang
        )

    async def regenerate_guidance(
        self,
        user: User,
        db: Session,
        location: str | None = None,
        latitude: float | None = None,
        longitude: float | None = None,
        lang: str = "en",
    ) -> IndoorGuidancePlanResponse:
        """
        Forces generation of fresh indoor air quality guidance using live outdoor environmental context.
        Attempts Gemini AI first; falls back transparently to the deterministic rule-based generator.
        """
        today_str = datetime.now(UTC).strftime("%Y-%m-%d")

        # 1. Collect aggregated context
        context = await collect_recommendation_context(
            user=user,
            latitude=latitude,
            longitude=longitude,
            location_name=location,
        )

        loc_name = context.get("environmental", {}).get("location") or location or "Your Location"
        generation_source = "rule_based_fallback"
        raw_plan = None

        # 2. Try Gemini AI if configured
        if self.ai_provider.is_configured():
            try:
                logger.info(f"Generating indoor air guidance via Gemini for user {user.id} in {loc_name}...")
                ai_output = await self.ai_provider.generate_indoor_guidance(context, lang=lang)
                validated_plan, override_applied = normalize_and_validate_indoor_ai_plan(ai_output, context, lang=lang)
                if validated_plan:
                    raw_plan = validated_plan
                    generation_source = "gemini"
                    if override_applied:
                        logger.info(
                            f"AI indoor guidance accepted with deterministic safety override for user {user.id}."
                        )
                else:
                    logger.warning("AI indoor guidance failed schema/item validation; falling back to rule-based.")
            except Exception as e:
                logger.warning(f"Gemini indoor guidance generation failed ({e}); switching to fallback generator.")
                raw_plan = None

        # 3. Deterministic rule-based fallback if Gemini failed or unconfigured
        if not raw_plan or not raw_plan.get("items"):
            logger.info(f"Generating indoor air guidance via rule-based fallback for user {user.id} in {loc_name}...")
            raw_plan = generate_rule_based_indoor_guidance(context, lang=lang)
            generation_source = "rule_based_fallback"

        ventilation_status = raw_plan.get("ventilation_status") or "Keep Sealed"
        ventilation_summary = raw_plan.get("ventilation_summary") or f"Ventilation advisory for {loc_name}."
        purifier_strategy = raw_plan.get("purifier_strategy_summary") or "Maintain clean indoor air habits."
        overall_status = raw_plan.get("overall_status") or "moderate"
        raw_items = raw_plan.get("items", [])

        # 4. Check if a plan record exists for today; if so, clear old items
        existing_plan = (
            db.query(IndoorGuidancePlan)
            .filter(
                IndoorGuidancePlan.user_id == user.id,
                IndoorGuidancePlan.plan_date == today_str,
            )
            .first()
        )

        env_snapshot = {
            "location": loc_name,
            "latitude": context.get("environmental", {}).get("latitude"),
            "longitude": context.get("environmental", {}).get("longitude"),
            "aqi": context.get("environmental", {}).get("aqi"),
            "aqi_category": context.get("environmental", {}).get("aqi_category"),
            "pm25": context.get("environmental", {}).get("pm25"),
            "pm10": context.get("environmental", {}).get("pm10"),
            "temperature": context.get("environmental", {}).get("temperature"),
            "humidity": context.get("environmental", {}).get("humidity"),
            "wind_speed": context.get("environmental", {}).get("wind_speed"),
            "wind_compass": context.get("environmental", {}).get("wind_compass"),
            "weather_description": context.get("environmental", {}).get("weather_description"),
            "recorded_at": datetime.now(UTC).isoformat(),
        }

        if existing_plan:
            # Clear old items
            db.query(IndoorActionItem).filter(IndoorActionItem.plan_id == existing_plan.id).delete()
            existing_plan.location_name = loc_name
            existing_plan.ventilation_status = ventilation_status
            existing_plan.ventilation_summary = ventilation_summary
            existing_plan.purifier_strategy_summary = purifier_strategy
            existing_plan.overall_status = overall_status
            existing_plan.generation_source = generation_source
            existing_plan.environmental_context = json.dumps(env_snapshot)
            existing_plan.safety_disclosure = SAFETY_DISCLOSURE_TEXT
            existing_plan.updated_at = datetime.now(UTC)
            plan = existing_plan
        else:
            plan = IndoorGuidancePlan(
                user_id=user.id,
                plan_date=today_str,
                location_name=loc_name,
                ventilation_status=ventilation_status,
                ventilation_summary=ventilation_summary,
                purifier_strategy_summary=purifier_strategy,
                overall_status=overall_status,
                generation_source=generation_source,
                environmental_context=json.dumps(env_snapshot),
                safety_disclosure=SAFETY_DISCLOSURE_TEXT,
                created_at=datetime.now(UTC),
                updated_at=datetime.now(UTC),
            )
            db.add(plan)
            db.flush()

        # Add items
        valid_zones = {"kitchen", "bedroom", "living_area", "cleaning"}
        for idx, item_data in enumerate(raw_items):
            zone = (item_data.get("zone") or "living_area").lower().strip()
            if zone not in valid_zones:
                zone = "living_area"

            db_item = IndoorActionItem(
                plan_id=plan.id,
                zone=zone,
                title=item_data.get("title") or f"Indoor Intervention {idx + 1}",
                description=item_data.get("description") or "",
                action=item_data.get("action") or item_data.get("description"),
                rationale=item_data.get("rationale") or "Mitigates indoor particulate buildup.",
                priority=(item_data.get("priority") or "medium").lower(),
                is_completed=False,
                order_index=idx,
                created_at=datetime.now(UTC),
                updated_at=datetime.now(UTC),
            )
            db.add(db_item)

        db.commit()
        db.refresh(plan)
        return self._format_plan_response(plan, lang=lang)

    def toggle_item(
        self,
        user: User,
        db: Session,
        item_id: int,
        is_completed: bool,
    ) -> IndoorGuidancePlanResponse:
        """
        Toggles completion state of an indoor checklist item.
        Ensures strict user isolation (item must belong to the authenticated user).
        """
        item = (
            db.query(IndoorActionItem)
            .join(IndoorGuidancePlan)
            .filter(
                IndoorActionItem.id == item_id,
                IndoorGuidancePlan.user_id == user.id,
            )
            .first()
        )

        if not item:
            raise ValueError(f"Indoor action item {item_id} not found or access denied.")

        item.is_completed = is_completed
        item.updated_at = datetime.now(UTC)
        item.plan.updated_at = datetime.now(UTC)
        db.commit()
        db.refresh(item.plan)

        return self._format_plan_response(item.plan)
