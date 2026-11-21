import json
import logging
from typing import Dict, Any, List, Optional
from datetime import datetime, timezone
from sqlalchemy.orm import Session

from ..models.user import User
from ..models.action_plan import DailyActionPlan, DailyActionItem
from ..schemas.action_plan import DailyActionPlanResponse, DailyActionItemSchema
from .recommendation_context import collect_recommendation_context
from .gemini_provider import GeminiProvider

logger = logging.getLogger("pavitraair.planner")


def generate_rule_based_action_plan(context: Dict[str, Any]) -> Dict[str, Any]:
    """
    Deterministic rule-based daily action plan generator.
    Creates 6 time-structured actions (2 morning, 2 afternoon, 2 evening)
    personalized to live AQI, user commute habits, air purifier ownership, and household demographics.
    """
    env = context.get("environmental", {})
    lifestyle = context.get("lifestyle", {})
    household = context.get("household", {})
    profile = context.get("profile", {})

    aqi = env.get("aqi") or 120
    pm25 = env.get("pm25") or 45.0
    loc_name = env.get("location") or profile.get("city") or "Your Location"
    transport = (lifestyle.get("transportation_method") or "Car").lower()
    has_purifier = bool(lifestyle.get("has_air_purifier"))
    has_vulnerable = bool(household.get("has_vulnerable_members"))
    is_two_wheeler = any(k in transport for k in ["motorcycle", "bike", "scooter", "two-wheeler", "bicycle", "walk"])
    is_transit = any(k in transport for k in ["transit", "bus", "metro", "train"])

    if aqi <= 50:
        overall_status = "good"
        summary = f"Air quality in {loc_name} is currently Good (US AQI {aqi}). Take advantage of clean atmospheric conditions for natural ventilation and outdoor activities."
    elif aqi <= 100:
        overall_status = "moderate"
        summary = f"Air quality in {loc_name} is Moderate (US AQI {aqi}). Plan sensitive outdoor routines and ventilation around afternoon peak dispersion hours."
    elif aqi <= 150:
        overall_status = "sensitive"
        summary = f"Air quality in {loc_name} is Unhealthy for Sensitive Groups (US AQI {aqi}, PM2.5 {pm25} µg/m³). Protect morning commutes and maintain clean indoor air."
    elif aqi <= 200:
        overall_status = "unhealthy"
        summary = f"Air quality in {loc_name} is Unhealthy (US AQI {aqi}, PM2.5 {pm25} µg/m³). Minimize outdoor exposure, seal windows during smog inversions, and practice active filtration."
    else:
        overall_status = "hazardous"
        summary = f"Air quality in {loc_name} is Hazardous (US AQI {aqi}). Limit all non-essential outdoor transit, keep indoor spaces strictly filtered, and safeguard family members."

    items: List[Dict[str, Any]] = []

    # -------------------------------------------------------------
    # MORNING (6:00 AM – 11:30 AM)
    # -------------------------------------------------------------
    # Item 1: Commute defense / Morning transit
    if aqi > 100:
        if is_two_wheeler or is_transit:
            items.append({
                "time_slot": "morning",
                "title": "Equip Well-Fitted N95 Mask for Commute",
                "description": f"Morning boundary-layer thermal inversion traps vehicular exhaust and particulates. As you commute via {transport}, wear a well-sealed N95 respirator.",
                "category": "commute",
                "priority": "high",
                "action": "Fasten N95 mask snugly over nose and chin before departing.",
                "timing_reason": "Morning road-level pollution peaks during rush hour between 7:30 AM and 10:00 AM.",
            })
        else:
            items.append({
                "time_slot": "morning",
                "title": "Set Vehicle AC to Internal Recirculation",
                "description": f"Keep car windows fully rolled up and enable cabin internal air recirculation to prevent drafting roadside exhaust (US AQI {aqi}).",
                "category": "commute",
                "priority": "high",
                "action": "Press vehicle internal recirculation button upon starting commute.",
                "timing_reason": "Prevents drawing morning heavy traffic particulates into vehicle cabin.",
            })
    else:
        items.append({
            "time_slot": "morning",
            "title": "Smooth Morning Commute Planning",
            "description": f"Current AQI is {aqi} in {loc_name}. Maintain standard commute timing via {transport} while avoiding heavy idling intersections.",
            "category": "commute",
            "priority": "medium",
            "action": "Check route traffic to bypass congested corridors.",
            "timing_reason": "Traffic congestion creates localized micro-plumes of unburned hydrocarbons.",
        })

    # Item 2: Morning Indoor / Home / School Routine
    if aqi > 100:
        if has_purifier:
            items.append({
                "time_slot": "morning",
                "title": "Keep Windows Latched & Run Air Purifier",
                "description": "Cool morning ground temperatures prevent vertical dispersion. Keep windows sealed and operate living area HEPA purifier on medium mode.",
                "category": "indoor_air",
                "priority": "high" if has_vulnerable else "medium",
                "action": "Ensure windows are closed and turn on indoor air purifier.",
                "timing_reason": "Morning ground thermal inversion traps smog near ground level until solar heating begins.",
            })
        else:
            items.append({
                "time_slot": "morning",
                "title": "Seal Morning Smog & Wet Wipe Surfaces",
                "description": "Keep external windows closed to block morning smog ingress. Use a damp microfiber cloth to clean desks and windowsills rather than dry dusting.",
                "category": "indoor_air",
                "priority": "high" if has_vulnerable else "medium",
                "action": "Keep windows closed and damp-mop or wet-wipe high-traffic indoor surfaces.",
                "timing_reason": "Prevents settled fine particles from being resuspended into breathing zones.",
            })
    else:
        items.append({
            "time_slot": "morning",
            "title": "Morning Natural Cross-Ventilation",
            "description": f"With acceptable air quality ({aqi} AQI), open windows on opposite sides of your home for 20 minutes to flush stale CO2 and night moisture.",
            "category": "outdoor_window",
            "priority": "medium",
            "action": "Open windows for 15–20 minutes to refresh indoor oxygen.",
            "timing_reason": "Refreshes stale indoor air before workday temperatures climb.",
        })

    # -------------------------------------------------------------
    # AFTERNOON (12:00 PM – 4:00 PM)
    # -------------------------------------------------------------
    # Item 3: Outdoor window / Solar dispersion
    if aqi <= 120:
        items.append({
            "time_slot": "afternoon",
            "title": "Controlled Midday Air Refresh",
            "description": "Midday solar radiation raises atmospheric boundary layer mixing, lowering surface particulate concentrations. Crack windows for 10-15 minutes.",
            "category": "outdoor_window",
            "priority": "medium",
            "action": "Crack windows for a brief 10–15 minute fresh air exchange.",
            "timing_reason": "Peak solar heating elevates the planetary boundary layer, providing the best dispersion window.",
        })
    else:
        items.append({
            "time_slot": "afternoon",
            "title": "Maintain Indoor Boundary & Filtered Air",
            "description": f"Even with afternoon solar mixing, elevated background PM2.5 ({pm25} µg/m³) makes opening windows inadvisable. Keep rooms contained.",
            "category": "indoor_air",
            "priority": "high" if has_vulnerable else "medium",
            "action": "Keep windows closed and stay in climate-controlled indoor spaces.",
            "timing_reason": "Prevents outdoor particulate intrusion while ambient levels remain elevated.",
        })

    # Item 4: Hydration / Workplace Routine / Errands
    items.append({
        "time_slot": "afternoon",
        "title": "Hydrate Mucosa & Run Essential Errands",
        "description": "Drink warm water or green tea throughout the afternoon to keep respiratory mucous membranes moist, aiding natural airway particulate clearance.",
        "category": "household" if has_vulnerable else "exercise",
        "priority": "medium",
        "action": "Drink 2 glasses of water and complete quick outdoor errands before evening traffic spikes.",
        "timing_reason": "Hydrated airways trap and expel airborne particles more effectively through mucociliary clearance.",
    })

    # -------------------------------------------------------------
    # EVENING (5:00 PM – 10:00 PM)
    # -------------------------------------------------------------
    # Item 5: Evening Commute / Exercise Adjustment
    if aqi > 100:
        items.append({
            "time_slot": "evening",
            "title": "Swap Outdoor Workout for Indoor Routine",
            "description": f"Evening cooling creates nocturnal temperature inversions, while rush hour builds particulate peaks. Shift workouts indoors away from busy roads.",
            "category": "exercise",
            "priority": "high",
            "action": "Do indoor bodyweight exercise, yoga, or stretching instead of outdoor cardio.",
            "timing_reason": "Vigorous outdoor exercise increases inhalation volume 4-fold during high-pollution evening hours.",
        })
    else:
        items.append({
            "time_slot": "evening",
            "title": "Evening Outdoor Walk or Mild Exercise",
            "description": f"Air quality conditions ({aqi} AQI) are suitable for outdoor walks. Choose green neighborhood lanes away from commercial thoroughfares.",
            "category": "exercise",
            "priority": "low",
            "action": "Enjoy a 30-minute evening walk in a park or quiet residential area.",
            "timing_reason": "Favorable evening dispersion allows safe, revitalizing outdoor activity.",
        })

    # Item 6: Bedroom Prep & Nighttime Purifier Setup
    if has_purifier:
        items.append({
            "time_slot": "evening",
            "title": "Pre-Condition Bedroom Air with HEPA Filter",
            "description": "Turn on your bedroom air purifier 45 minutes before bedtime and close bedroom doors to create a clean-air sleep sanctuary.",
            "category": "indoor_air",
            "priority": "high",
            "action": "Switch bedroom purifier to auto/night mode and shut the room door before sleeping.",
            "timing_reason": "Allows your lungs 7–8 hours of uninterrupted recovery in sub-12 µg/m³ PM2.5 air.",
        })
    else:
        items.append({
            "time_slot": "evening",
            "title": "Seal Bedroom Sleeping Sanctuary",
            "description": "Inspect bedroom window latches to prevent nocturnal smog infiltration. Keep bedroom interior doors closed and place a damp towel by drafty gaps.",
            "category": "indoor_air",
            "priority": "medium",
            "action": "Fasten bedroom windows firmly and keep doors closed through the night.",
            "timing_reason": "Nocturnal boundary layer lowering concentrates ground pollutants through early morning hours.",
        })

    return {
        "summary": summary,
        "overall_status": overall_status,
        "items": items,
    }


class ActionPlanEngine:
    """
    Personalized daily action plan engine for PavitraAir.
    Orchestrates live context collection, Gemini AI generation with structured JSON,
    deterministic rule-based fallback, and database persistence.
    """

    def __init__(self):
        self.ai_provider = GeminiProvider()

    def _format_plan_response(self, plan: DailyActionPlan) -> DailyActionPlanResponse:
        """
        Formats a SQLAlchemy DailyActionPlan model into DailyActionPlanResponse schema.
        Calculates completion statistics dynamically.
        """
        items_schema: List[DailyActionItemSchema] = []
        for itm in plan.items:
            items_schema.append(
                DailyActionItemSchema(
                    id=itm.id,
                    plan_id=itm.plan_id,
                    time_slot=itm.time_slot,
                    title=itm.title,
                    description=itm.description,
                    category=itm.category,
                    priority=itm.priority,
                    action=itm.action,
                    timing_reason=itm.timing_reason,
                    is_completed=bool(itm.is_completed),
                    order_index=itm.order_index,
                )
            )

        total_items = len(items_schema)
        completed_items = sum(1 for item in items_schema if item.is_completed)
        completion_pct = round((completed_items / total_items) * 100, 1) if total_items > 0 else 0.0

        env_ctx: Dict[str, Any] = {}
        if plan.environmental_context:
            try:
                env_ctx = json.loads(plan.environmental_context)
            except Exception:
                env_ctx = {}

        return DailyActionPlanResponse(
            id=plan.id,
            user_id=plan.user_id,
            plan_date=plan.plan_date,
            location_name=plan.location_name,
            summary=plan.summary,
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
        location: Optional[str] = None,
        latitude: Optional[float] = None,
        longitude: Optional[float] = None,
    ) -> DailyActionPlanResponse:
        """
        Retrieves today's plan for the user, or automatically generates a new personalized plan
        if none exists for today or if the requested location differs.
        """
        today_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")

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
                logger.info(f"Existing plan location ({existing_plan.location_name}) differs from requested ({location}); regenerating.")
                return await self.regenerate_plan(user, db, location=location, latitude=latitude, longitude=longitude)
            return self._format_plan_response(existing_plan)

        # No plan exists yet for today -> generate fresh
        return await self.regenerate_plan(user, db, location=location, latitude=latitude, longitude=longitude)

    async def regenerate_plan(
        self,
        user: User,
        db: Session,
        location: Optional[str] = None,
        latitude: Optional[float] = None,
        longitude: Optional[float] = None,
    ) -> DailyActionPlanResponse:
        """
        Forces generation of a fresh daily plan using live environmental context.
        Attempts Gemini AI first; falls back to deterministic rule-based generator.
        """
        today_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")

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
                raw_plan = await self.ai_provider.generate_daily_action_plan(context)
                if raw_plan and isinstance(raw_plan, dict) and raw_plan.get("items"):
                    generation_source = "gemini"
            except Exception as e:
                logger.warning(f"Gemini daily plan generation failed ({e}); switching to fallback generator.")
                raw_plan = None

        # 3. Deterministic rule-based fallback if Gemini failed or unconfigured
        if not raw_plan or not raw_plan.get("items"):
            logger.info(f"Generating daily action plan via rule-based fallback for user {user.id} in {loc_name}...")
            raw_plan = generate_rule_based_action_plan(context)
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
            "recorded_at": datetime.now(timezone.utc).isoformat(),
        }

        if existing_plan:
            # Clear old items
            db.query(DailyActionItem).filter(DailyActionItem.plan_id == existing_plan.id).delete()
            existing_plan.location_name = loc_name
            existing_plan.summary = summary
            existing_plan.overall_status = overall_status
            existing_plan.generation_source = generation_source
            existing_plan.environmental_context = json.dumps(env_snapshot)
            existing_plan.updated_at = datetime.now(timezone.utc)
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
                created_at=datetime.now(timezone.utc),
                updated_at=datetime.now(timezone.utc),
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
                title=item_data.get("title") or f"Action {idx+1}",
                description=item_data.get("description") or "",
                category=item_data.get("category") or "indoor_air",
                priority=(item_data.get("priority") or "medium").lower(),
                action=item_data.get("action") or item_data.get("description"),
                timing_reason=item_data.get("timing_reason") or "Scheduled for this time of day based on diurnal dispersion.",
                is_completed=False,
                order_index=idx,
                created_at=datetime.now(timezone.utc),
                updated_at=datetime.now(timezone.utc),
            )
            db.add(db_item)

        db.commit()
        db.refresh(plan)
        return self._format_plan_response(plan)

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
        item.updated_at = datetime.now(timezone.utc)
        item.plan.updated_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(item.plan)

        return self._format_plan_response(item.plan)
