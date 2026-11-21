import json
import logging
from typing import Dict, Any, List, Optional
from datetime import datetime, timezone
from sqlalchemy.orm import Session

from ..models.user import User
from ..models.indoor import IndoorGuidancePlan, IndoorActionItem
from ..schemas.indoor import IndoorGuidancePlanResponse, IndoorActionItemSchema
from .recommendation_context import collect_recommendation_context
from .gemini_provider import GeminiProvider

logger = logging.getLogger("pavitraair.indoor")

SAFETY_DISCLOSURE_TEXT = (
    "Modeled guidance derived from outdoor atmospheric telemetry and household lifestyle profiles. "
    "PavitraAir does not assume physical indoor hardware sensors are installed. "
    "Recommendations provide preventive behavioral and exposure-reduction interventions."
)


def generate_rule_based_indoor_guidance(context: Dict[str, Any]) -> Dict[str, Any]:
    """
    Deterministic rule-based indoor air quality optimizer engine.
    Generates tailored ventilation advisory, purifier strategy, and 4 room-specific interventions
    based strictly on live outdoor AQI, PM2.5, purifier ownership, and household demographics.
    """
    env = context.get("environmental", {})
    lifestyle = context.get("lifestyle", {})
    household = context.get("household", {})
    profile = context.get("profile", {})

    aqi = env.get("aqi") or 110
    pm25 = env.get("pm25") or 42.0
    pm10 = env.get("pm10") or 80.0
    temp = env.get("temperature") or 28.0
    wind_speed = env.get("wind_speed") or 5.0
    loc_name = env.get("location") or profile.get("city") or "Your Location"

    has_purifier = bool(lifestyle.get("has_air_purifier"))
    has_vulnerable = bool(household.get("has_vulnerable_members"))
    children_count = household.get("children_count") or 0
    elderly_count = household.get("elderly_count") or 0

    # 1. Ventilation & Window Advisory
    # Strict rule: NEVER recommend opening windows when outdoor AQI > 100 or PM2.5 > 35
    if aqi <= 50 and pm25 <= 12.0:
        ventilation_status = "Brief Cross-Ventilation Window"
        ventilation_summary = (
            f"Outdoor air quality in {loc_name} is Good (US AQI {aqi}, PM2.5 {pm25} µg/m³). "
            "Safe for natural cross-ventilation. Open windows on opposite sides of your living space to flush "
            "accumulated carbon dioxide, moisture, and indoor VOCs."
        )
        overall_status = "good"
    elif aqi <= 100 and pm25 <= 35.0:
        ventilation_status = "Controlled Midday Ventilation Window"
        ventilation_summary = (
            f"Outdoor air quality in {loc_name} is Moderate (US AQI {aqi}, PM2.5 {pm25} µg/m³). "
            "Limit window ventilation to a brief 10–15 minute window during peak afternoon solar dispersion (12:00 PM – 3:30 PM). "
            "Keep windows firmly closed during morning and evening rush hour traffic peaks."
        )
        overall_status = "moderate"
    elif aqi <= 150:
        ventilation_status = "Keep Sealed"
        ventilation_summary = (
            f"Outdoor air in {loc_name} is Unhealthy for Sensitive Groups (US AQI {aqi}, PM2.5 {pm25} µg/m³). "
            "Keep all external windows and doors firmly closed. Opening windows will rapidly degrade indoor air quality "
            "with fine ambient combustion particulates."
        )
        overall_status = "sensitive"
    else:
        ventilation_status = "Purifier Recirculation Mode"
        ventilation_summary = (
            f"Outdoor air in {loc_name} is Unhealthy to Hazardous (US AQI {aqi}, PM2.5 {pm25} µg/m³). "
            "Strictly seal the building envelope against ambient smog intrusion. "
            "Keep windows and vents latched; operate indoor mechanical air filtration in internal recirculation mode."
        )
        overall_status = "unhealthy" if aqi <= 200 else "hazardous"

    # 2. Purifier & Filtration Strategy
    if has_purifier:
        if aqi <= 50:
            purifier_strategy = (
                "Run air purifier on auto or low mode in the central living room. "
                "Vacuum or rinse pre-filter mesh monthly to maintain high airflow efficiency."
            )
        elif aqi <= 100:
            purifier_strategy = (
                "Operate True HEPA purifier on medium fan speed in primary occupied rooms. "
                "Ensure purifier is positioned at least 1–2 feet away from walls and curtains for unrestricted 360° intake."
            )
        else:
            purifier_strategy = (
                "Maintain continuous True HEPA filtration on medium/high speed in active living zones. "
                "Pre-run the unit in bedrooms on auto/sleep mode 45 minutes before bedtime to ensure a clean breathing sanctuary."
            )
    else:
        if aqi <= 50:
            purifier_strategy = (
                "Without a powered air purifier, take advantage of clean outdoor air for natural cross-ventilation, "
                "and maintain regular damp microfiber surface cleaning to prevent indoor dust accumulation."
            )
        else:
            purifier_strategy = (
                "Establish a clean-room sleep sanctuary without hardware: select the most airtight bedroom, keep windows latched, "
                "place a rolled damp cloth at the door threshold to block hallway drafts, and strictly eliminate indoor combustion sources."
            )

    # 3. Zone-by-Zone Practical Checklist Items (4 zones)
    items: List[Dict[str, Any]] = []

    # Zone 1: Kitchen & Cooking
    items.append({
        "zone": "kitchen",
        "title": "Operate Exhaust Chimney & Cover Pots During Cooking",
        "description": "High-heat cooking and frying aerosolize oil droplets and release ultrafine particles and nitrogen dioxide.",
        "action": "Switch on kitchen exhaust chimney or fan 2 minutes before cooking, cover pans with lids, and keep interior kitchen doors closed.",
        "rationale": "Pan lids reduce oil aerosolization by up to 60%, while mechanical exhaust captures ultrafine combustion byproducts before they spread through living areas.",
        "priority": "high" if (aqi > 100 or has_vulnerable) else "medium",
    })

    # Zone 2: Bedroom & Sleep
    if has_purifier:
        items.append({
            "zone": "bedroom",
            "title": "Pre-Run Bedroom HEPA Purifier & Seal Sills Before Sleep",
            "description": "Nocturnal ground temperature cooling concentrates outdoor particulates near ground level through the early morning.",
            "action": "Switch bedroom air purifier to sleep/auto mode 45 minutes before bedtime, shut the bedroom door, and latch windows tightly.",
            "rationale": "Pre-running the purifier ensures 7–8 hours of clean air (<12 µg/m³ PM2.5) during sleep, allowing respiratory mucosa to recover uninterrupted.",
            "priority": "high",
        })
    else:
        items.append({
            "zone": "bedroom",
            "title": "Seal Bedroom Sleeping Sanctuary Against Nocturnal Smog",
            "description": "Ground-level smog peaks overnight due to planetary boundary layer cooling and subsidence.",
            "action": "Firmly latch bedroom windows before dusk, place a damp towel by drafty exterior doors, and avoid burning mosquito coils or incense.",
            "rationale": "Physical perimeter sealing reduces nocturnal particulate infiltration into the sleeping breathing zone without requiring mechanical filtration.",
            "priority": "high",
        })

    # Zone 3: Living & Common Area
    vulnerable_detail = ""
    if children_count > 0 and elderly_count > 0:
        vulnerable_detail = f" Keep play mats for your {children_count} children and seating for seniors away from exterior balcony thresholds."
    elif children_count > 0:
        vulnerable_detail = f" Keep floor play areas for your {children_count} young children away from exterior door drafts."
    elif elderly_count > 0:
        vulnerable_detail = f" Ensure comfortable seating for senior household members is situated away from drafty exterior windows."

    items.append({
        "zone": "living_area",
        "title": "Establish Entryway Particle Barrier & Cross-Draft Control",
        "description": f"Footwear and outdoor outerwear carry road dust, brake dust, and heavy outdoor particles into common living spaces.{vulnerable_detail}",
        "action": "Remove outdoor shoes at the entryway, place a washable entryway rug, and inspect external door weatherstripping.",
        "rationale": "Up to 60% of indoor floor dust and coarse particulates originate from tracked-in outdoor shoes; stopping dust at the perimeter protects indoor air quality.",
        "priority": "high" if has_vulnerable else "medium",
    })

    # Zone 4: Cleaning & Dust Control
    items.append({
        "zone": "cleaning",
        "title": "Damp Microfiber Mopping & Eliminate Indoor Combustion",
        "description": "Dry sweeping with traditional brooms resuspends settled fine particles (PM2.5 and PM10) directly into the breathing zone for hours.",
        "action": "Damp-mop hard floors with clean water, wipe desks and sills with moist microfiber cloths, and avoid burning incense (agarbatti), dhoop, or scented aerosol sprays.",
        "rationale": "Damp wiping binds and removes particulate matter without resuspension. Incense sticks and chemical aerosols generate sharp indoor VOC and PM2.5 spikes.",
        "priority": "high",
    })

    return {
        "ventilation_status": ventilation_status,
        "ventilation_summary": ventilation_summary,
        "purifier_strategy_summary": purifier_strategy,
        "overall_status": overall_status,
        "safety_disclosure": SAFETY_DISCLOSURE_TEXT,
        "items": items,
    }


class IndoorEngine:
    """
    Personalized indoor air quality optimizer engine for PavitraAir.
    Orchestrates live outdoor context collection, Gemini AI generation with structured JSON,
    deterministic rule-based fallback, and database persistence.
    """

    def __init__(self):
        self.ai_provider = GeminiProvider()

    def _format_plan_response(self, plan: IndoorGuidancePlan) -> IndoorGuidancePlanResponse:
        """
        Formats a SQLAlchemy IndoorGuidancePlan model into IndoorGuidancePlanResponse schema.
        Calculates completion statistics dynamically.
        """
        items_schema: List[IndoorActionItemSchema] = []
        for itm in plan.items:
            items_schema.append(
                IndoorActionItemSchema(
                    id=itm.id,
                    plan_id=itm.plan_id,
                    zone=itm.zone,
                    title=itm.title,
                    description=itm.description,
                    action=itm.action,
                    rationale=itm.rationale,
                    priority=itm.priority,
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

        return IndoorGuidancePlanResponse(
            id=plan.id,
            user_id=plan.user_id,
            plan_date=plan.plan_date,
            location_name=plan.location_name,
            ventilation_status=plan.ventilation_status,
            ventilation_summary=plan.ventilation_summary,
            purifier_strategy_summary=plan.purifier_strategy_summary,
            overall_status=plan.overall_status,
            generation_source=plan.generation_source,
            environmental_context=env_ctx,
            safety_disclosure=plan.safety_disclosure or SAFETY_DISCLOSURE_TEXT,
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
        location: Optional[str] = None,
        latitude: Optional[float] = None,
        longitude: Optional[float] = None,
    ) -> IndoorGuidancePlanResponse:
        """
        Retrieves today's indoor guidance for the user, or automatically generates a new personalized plan
        if none exists for today or if the requested location differs.
        """
        today_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")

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
                logger.info(f"Existing indoor guidance location ({existing_plan.location_name}) differs from requested ({location}); refreshing.")
                return await self.regenerate_guidance(user, db, location=location, latitude=latitude, longitude=longitude)
            return self._format_plan_response(existing_plan)

        # No plan exists yet for today -> generate fresh
        return await self.regenerate_guidance(user, db, location=location, latitude=latitude, longitude=longitude)

    async def regenerate_guidance(
        self,
        user: User,
        db: Session,
        location: Optional[str] = None,
        latitude: Optional[float] = None,
        longitude: Optional[float] = None,
    ) -> IndoorGuidancePlanResponse:
        """
        Forces generation of fresh indoor air quality guidance using live outdoor environmental context.
        Attempts Gemini AI first; falls back transparently to the deterministic rule-based generator.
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
                logger.info(f"Generating indoor air guidance via Gemini for user {user.id} in {loc_name}...")
                raw_plan = await self.ai_provider.generate_indoor_guidance(context)
                if raw_plan and isinstance(raw_plan, dict) and raw_plan.get("items"):
                    generation_source = "gemini"
            except Exception as e:
                logger.warning(f"Gemini indoor guidance generation failed ({e}); switching to fallback generator.")
                raw_plan = None

        # 3. Deterministic rule-based fallback if Gemini failed or unconfigured
        if not raw_plan or not raw_plan.get("items"):
            logger.info(f"Generating indoor air guidance via rule-based fallback for user {user.id} in {loc_name}...")
            raw_plan = generate_rule_based_indoor_guidance(context)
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
            "recorded_at": datetime.now(timezone.utc).isoformat(),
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
            existing_plan.updated_at = datetime.now(timezone.utc)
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
                created_at=datetime.now(timezone.utc),
                updated_at=datetime.now(timezone.utc),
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
                title=item_data.get("title") or f"Indoor Intervention {idx+1}",
                description=item_data.get("description") or "",
                action=item_data.get("action") or item_data.get("description"),
                rationale=item_data.get("rationale") or "Mitigates indoor particulate buildup.",
                priority=(item_data.get("priority") or "medium").lower(),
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
        item.updated_at = datetime.now(timezone.utc)
        item.plan.updated_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(item.plan)

        return self._format_plan_response(item.plan)
