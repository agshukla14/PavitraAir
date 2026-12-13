import json
import logging
from datetime import UTC, datetime
from typing import Any

from sqlalchemy.orm import Session

from app.models.action_plan import DailyActionItem, DailyActionPlan
from app.models.user import User
from app.schemas.action_plan import DailyActionItemSchema, DailyActionPlanResponse
from app.services.ai import GeminiProvider
from app.services.recommendations import collect_recommendation_context

from .action_plan_rules import (
    generate_rule_based_action_plan,
    normalize_and_validate_action_ai_plan,
)

logger = logging.getLogger("pavitraair.planner")


class ActionPlanEngine:
    """
    Personalized daily action plan engine for PavitraAir.
    Orchestrates live context collection, Gemini AI generation with structured JSON,
    deterministic rule-based fallback, and database persistence.
    """

    def __init__(self):
        self.ai_provider = GeminiProvider()

    def _format_plan_response(self, plan: DailyActionPlan, lang: str = "en") -> DailyActionPlanResponse:
        """
        Formats a SQLAlchemy DailyActionPlan model into DailyActionPlanResponse schema.
        Calculates completion statistics dynamically, translating if requested language differs.
        """
        from app.i18n import translate, verify_language_script

        env_ctx: dict[str, Any] = {}
        if plan.environmental_context:
            try:
                env_ctx = json.loads(plan.environmental_context)
            except Exception:
                env_ctx = {}

        loc_name = plan.location_name or "Your Location"
        aqi_val = env_ctx.get("aqi") if env_ctx.get("aqi") is not None else "--"
        pm25_val = env_ctx.get("pm25") if env_ctx.get("pm25") is not None else "--"

        summary = plan.summary
        if lang in {"hi", "gu"} and not verify_language_script(summary, lang):
            summary = translate(
                f"planner.summary.{plan.overall_status}",
                lang,
                location=loc_name,
                aqi=aqi_val,
                pm25=pm25_val,
            )

        is_polluted = plan.overall_status in {"sensitive", "unhealthy", "hazardous"}
        slot_cat_to_key = {
            ("morning", "commute"): "equip_n95" if is_polluted else "smooth_commute",
            ("morning", "indoor_air"): "evening_sanctuary",
            ("morning", "outdoor_window"): "afternoon_ventilation",
            ("afternoon", "outdoor_window"): "afternoon_ventilation",
            ("afternoon", "indoor_air"): "indoor_lunch",
            ("afternoon", "household"): "indoor_lunch" if is_polluted else "outdoor_errands",
            ("afternoon", "exercise"): "indoor_lunch" if is_polluted else "outdoor_errands",
            ("evening", "exercise"): "evening_sanctuary" if is_polluted else "evening_walk",
            ("evening", "indoor_air"): "evening_sanctuary" if is_polluted else "evening_windows",
        }

        items_schema: list[DailyActionItemSchema] = []
        for itm in plan.items:
            title = itm.title
            desc = itm.description
            action = itm.action
            timing_reason = itm.timing_reason

            if lang in {"hi", "gu"} and not verify_language_script(title, lang):
                ak = slot_cat_to_key.get((itm.time_slot, itm.category)) or (
                    "equip_n95"
                    if itm.time_slot == "morning"
                    else "indoor_lunch"
                    if itm.time_slot == "afternoon"
                    else "evening_windows"
                )
                fmt = {"location": loc_name, "aqi": aqi_val, "pm25": pm25_val, "transport": "daily commute"}
                title = translate(f"planner.actions.{ak}.title", lang, **fmt)
                desc = translate(f"planner.actions.{ak}.description", lang, **fmt)
                action = translate(f"planner.actions.{ak}.action", lang, **fmt)
                timing_reason = translate(f"planner.actions.{ak}.timing_reason", lang, **fmt)

            items_schema.append(
                DailyActionItemSchema(
                    id=itm.id,
                    plan_id=itm.plan_id,
                    time_slot=itm.time_slot,
                    title=title,
                    description=desc,
                    category=itm.category,
                    priority=itm.priority,
                    action=action,
                    timing_reason=timing_reason,
                    is_completed=bool(itm.is_completed),
                    order_index=itm.order_index,
                )
            )

        total_items = len(items_schema)
        completed_items = sum(1 for item in items_schema if item.is_completed)
        completion_pct = round((completed_items / total_items) * 100, 1) if total_items > 0 else 0.0

        return DailyActionPlanResponse(
            id=plan.id,
            user_id=plan.user_id,
            plan_date=plan.plan_date,
            location_name=plan.location_name,
            summary=summary,
            overall_status=plan.overall_status,
            generation_source=plan.generation_source,
            environmental_context=env_ctx,
            total_items=total_items,
            completed_items=completed_items,
            completion_percentage=completion_pct,
            items=items_schema,
            created_at=plan.created_at,
            updated_at=plan.updated_at,
        )

    async def get_or_create_today_plan(
        self,
        user: User,
        db: Session,
        location: str | None = None,
        latitude: float | None = None,
        longitude: float | None = None,
        lang: str = "en",
    ) -> DailyActionPlanResponse:
        """
        Retrieves today's plan for the user, or automatically generates a new personalized plan
        if none exists for today or if the requested location differs.
        """
        today_str = datetime.now(UTC).strftime("%Y-%m-%d")

        existing_plan = (
            db.query(DailyActionPlan)
            .filter(
                DailyActionPlan.user_id == user.id,
                DailyActionPlan.plan_date == today_str,
            )
            .first()
        )

        if existing_plan:
            # If a specific location was provided and differs significantly, regenerate
            if location and existing_plan.location_name.strip().lower() != location.strip().lower():
                logger.info(
                    f"Existing plan location ({existing_plan.location_name}) differs from requested ({location}); regenerating."
                )
                return await self.regenerate_plan(
                    user, db, location=location, latitude=latitude, longitude=longitude, lang=lang
                )
            return self._format_plan_response(existing_plan, lang=lang)

        # No plan exists yet for today -> generate fresh
        return await self.regenerate_plan(
            user, db, location=location, latitude=latitude, longitude=longitude, lang=lang
        )

    async def regenerate_plan(
        self,
        user: User,
        db: Session,
        location: str | None = None,
        latitude: float | None = None,
        longitude: float | None = None,
        lang: str = "en",
    ) -> DailyActionPlanResponse:
        """
        Forces generation of a fresh daily plan using live environmental context.
        Attempts Gemini AI first; falls back to deterministic rule-based generator.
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
                logger.info(f"Generating daily action plan via Gemini for user {user.id} in {loc_name}...")
                ai_output = await self.ai_provider.generate_daily_action_plan(context, lang=lang)
                validated_plan = normalize_and_validate_action_ai_plan(ai_output)
                if validated_plan:
                    raw_plan = validated_plan
                    generation_source = "gemini"
                else:
                    logger.warning("AI daily plan failed schema/item validation; falling back to rule-based.")
            except Exception as e:
                logger.warning(f"Gemini daily plan generation failed ({e}); switching to fallback generator.")
                raw_plan = None

        # 3. Deterministic rule-based fallback if Gemini failed, invalid, or unconfigured
        if not raw_plan or not raw_plan.get("items"):
            logger.info(f"Generating daily action plan via rule-based fallback for user {user.id} in {loc_name}...")
            raw_plan = generate_rule_based_action_plan(context, lang=lang)
            generation_source = "rule_based_fallback"

        summary = raw_plan.get("summary") or f"Personalized clean air daily plan for {loc_name}."
        overall_status = raw_plan.get("overall_status") or "moderate"
        raw_items = raw_plan.get("items", [])

        # 4. Check if a plan record exists for today; if so, delete old items
        existing_plan = (
            db.query(DailyActionPlan)
            .filter(
                DailyActionPlan.user_id == user.id,
                DailyActionPlan.plan_date == today_str,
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
            db.query(DailyActionItem).filter(DailyActionItem.plan_id == existing_plan.id).delete()
            existing_plan.location_name = loc_name
            existing_plan.summary = summary
            existing_plan.overall_status = overall_status
            existing_plan.generation_source = generation_source
            existing_plan.environmental_context = json.dumps(env_snapshot)
            existing_plan.updated_at = datetime.now(UTC)
            plan = existing_plan
        else:
            plan = DailyActionPlan(
                user_id=user.id,
                plan_date=today_str,
                location_name=loc_name,
                summary=summary,
                overall_status=overall_status,
                generation_source=generation_source,
                environmental_context=json.dumps(env_snapshot),
                created_at=datetime.now(UTC),
                updated_at=datetime.now(UTC),
            )
            db.add(plan)
            db.flush()

        # Add items
        valid_slots = {"morning", "afternoon", "evening"}
        for idx, item_data in enumerate(raw_items):
            slot = (item_data.get("time_slot") or "morning").lower().strip()
            if slot not in valid_slots:
                slot = "morning" if idx < 2 else ("afternoon" if idx < 4 else "evening")

            db_item = DailyActionItem(
                plan_id=plan.id,
                time_slot=slot,
                title=item_data.get("title") or f"Action {idx + 1}",
                description=item_data.get("description") or "",
                category=item_data.get("category") or "indoor_air",
                priority=(item_data.get("priority") or "medium").lower(),
                action=item_data.get("action") or item_data.get("description"),
                timing_reason=item_data.get("timing_reason")
                or "Scheduled for this time of day based on diurnal dispersion.",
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
    ) -> DailyActionPlanResponse:
        """
        Toggles completion state of a specific action item.
        Ensures strict user isolation (item must belong to the authenticated user).
        """
        item = (
            db.query(DailyActionItem)
            .join(DailyActionPlan)
            .filter(
                DailyActionItem.id == item_id,
                DailyActionPlan.user_id == user.id,
            )
            .first()
        )

        if not item:
            raise ValueError(f"Action item {item_id} not found or access denied.")

        item.is_completed = is_completed
        item.updated_at = datetime.now(UTC)
        item.plan.updated_at = datetime.now(UTC)
        db.commit()
        db.refresh(item.plan)

        return self._format_plan_response(item.plan)
