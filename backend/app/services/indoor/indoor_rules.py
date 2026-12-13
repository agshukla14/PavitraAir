import logging
from typing import Any

from app.i18n import translate

logger = logging.getLogger("pavitraair.indoor")

SAFETY_DISCLOSURE_TEXT = (
    "Modeled guidance derived from outdoor atmospheric telemetry and household lifestyle profiles. "
    "PavitraAir does not assume physical indoor hardware sensors are installed. "
    "Recommendations provide preventive behavioral and exposure-reduction interventions."
)

VENTILATION_STATUS_RANKS = {
    # 4: Most conservative (hazardous air, strictly recirculate)
    "purifier recirculation mode": 4,
    "internal recirculation mode": 4,
    "recirculation mode": 4,
    "recirculate": 4,
    # 3: Keep sealed (unhealthy air, do not open windows)
    "keep sealed": 3,
    "sealed": 3,
    "strictly sealed": 3,
    "seal windows": 3,
    "closed": 3,
    # 2: Brief / controlled window (moderate air, 10-15m midday)
    "controlled midday ventilation window": 2,
    "controlled ventilation window": 2,
    "brief ventilation window": 2,
    "controlled ventilation": 2,
    # 1: Most permissive (clean air, cross-ventilation)
    "brief cross-ventilation window": 1,
    "open for cross-ventilation": 1,
    "natural cross-ventilation": 1,
    "open windows": 1,
    "open": 1,
}


def get_ventilation_rank(status_str: str | None) -> int:
    """
    Ranks ventilation status from 1 (least conservative / most permissive) to 4 (most conservative).
    """
    if not status_str:
        return 3
    s = str(status_str).strip().lower()
    if s in VENTILATION_STATUS_RANKS:
        return VENTILATION_STATUS_RANKS[s]
    if "recirculat" in s:
        return 4
    if "seal" in s or "clos" in s:
        return 3
    if "control" in s or "midday" in s:
        return 2
    if "cross" in s or "open" in s or "brief" in s:
        return 1
    return 3


def compute_rule_based_ventilation(aqi: float, pm25: float, loc_name: str, lang: str = "en") -> tuple:
    """
    Computes deterministic ventilation status, summary, and overall status based on strict environmental thresholds:
    - US AQI > 150: Purifier Recirculation Mode (Rank 4)
    - US AQI > 100 or PM2.5 > 35.0: Keep Sealed (Rank 3)
    - US AQI > 50 or PM2.5 > 12.0: Controlled Midday Ventilation Window (Rank 2)
    - US AQI <= 50 and PM2.5 <= 12.0: Brief Cross-Ventilation Window (Rank 1)
    """
    if lang in {"hi", "gu"}:
        if aqi > 150:
            v_status = translate("indoor.status.recirculation.title", lang)
            v_summary = translate("indoor.status.recirculation.summary", lang, location=loc_name, aqi=aqi, pm25=pm25)
            o_status = "unhealthy" if aqi <= 200 else "hazardous"
        elif aqi > 100 or pm25 > 35.0:
            v_status = translate("indoor.status.sealed.title", lang)
            v_summary = translate("indoor.status.sealed.summary", lang, location=loc_name, aqi=aqi, pm25=pm25)
            o_status = "sensitive"
        elif aqi > 50 or pm25 > 12.0:
            v_status = translate("indoor.status.midday.title", lang)
            v_summary = translate("indoor.status.midday.summary", lang, location=loc_name, aqi=aqi, pm25=pm25)
            o_status = "moderate"
        else:
            v_status = translate("indoor.status.cross.title", lang)
            v_summary = translate("indoor.status.cross.summary", lang, location=loc_name, aqi=aqi, pm25=pm25)
            o_status = "good"
        return v_status, v_summary, o_status

    if aqi > 150:
        v_status = "Purifier Recirculation Mode"
        v_summary = (
            f"Outdoor air in {loc_name} is Unhealthy to Hazardous (US AQI {aqi}, PM2.5 {pm25} µg/m³). "
            "Strictly seal the building envelope against ambient smog intrusion. "
            "Keep windows and vents latched; operate indoor mechanical air filtration in internal recirculation mode."
        )
        o_status = "unhealthy" if aqi <= 200 else "hazardous"
    elif aqi > 100 or pm25 > 35.0:
        v_status = "Keep Sealed"
        v_summary = (
            f"Outdoor air in {loc_name} is Unhealthy for Sensitive Groups (US AQI {aqi}, PM2.5 {pm25} µg/m³). "
            "Keep all external windows and doors firmly closed. Opening windows will rapidly degrade indoor air quality "
            "with fine ambient combustion particulates."
        )
        o_status = "sensitive"
    elif aqi > 50 or pm25 > 12.0:
        v_status = "Controlled Midday Ventilation Window"
        v_summary = (
            f"Outdoor air quality in {loc_name} is Moderate (US AQI {aqi}, PM2.5 {pm25} µg/m³). "
            "Limit window ventilation to a brief 10–15 minute window during peak afternoon solar dispersion (12:00 PM – 3:30 PM). "
            "Keep windows firmly closed during morning and evening rush hour traffic peaks."
        )
        o_status = "moderate"
    else:
        v_status = "Brief Cross-Ventilation Window"
        v_summary = (
            f"Outdoor air quality in {loc_name} is Good (US AQI {aqi}, PM2.5 {pm25} µg/m³). "
            "Safe for natural cross-ventilation. Open windows on opposite sides of your living space to flush "
            "accumulated carbon dioxide, moisture, and indoor VOCs."
        )
        o_status = "good"
    return v_status, v_summary, o_status


def normalize_and_validate_indoor_ai_plan(
    raw_plan: Any,
    context: dict[str, Any],
    lang: str = "en",
) -> tuple:
    """
    Validates and normalizes AI-generated indoor plan:
    - Verifies required fields (items, ventilation_status).
    - Normalizes and coerces enums (zone, priority).
    - Clamps item counts to 4-6 items.
    - If required fields are missing or invalid, returns (None, False) to trigger fallback.
    - Enforces safety rule: if AI ventilation status is LESS conservative than deterministic
      rule-based calculation, overrides it and sets safety_override=True.
    """
    if not isinstance(raw_plan, dict):
        return None, False

    raw_items = raw_plan.get("items")
    if not isinstance(raw_items, list) or len(raw_items) == 0:
        return None, False

    valid_zones = {"kitchen", "bedroom", "living_area", "cleaning"}
    valid_priorities = {"high", "medium", "low"}
    default_zones = ["kitchen", "bedroom", "living_area", "cleaning"]
    normalized_items = []

    for idx, item in enumerate(raw_items):
        if not isinstance(item, dict):
            continue
        title = str(item.get("title") or "").strip()
        desc = str(item.get("description") or "").strip()
        if not title or not desc:
            continue

        raw_zone = str(item.get("zone") or "").strip().lower()
        zone = raw_zone if raw_zone in valid_zones else default_zones[idx % len(default_zones)]

        raw_prio = str(item.get("priority") or "").strip().lower()
        priority = raw_prio if raw_prio in valid_priorities else "medium"

        action = str(item.get("action") or title).strip()
        rationale = str(item.get("rationale") or desc).strip()

        normalized_items.append(
            {
                "zone": zone,
                "title": title,
                "description": desc,
                "action": action,
                "rationale": rationale,
                "priority": priority,
            }
        )

    if len(normalized_items) < 3:
        return None, False

    normalized_items = normalized_items[:6]

    env = context.get("environmental", {})
    profile = context.get("profile") or context.get("user_profile") or {}
    aqi = float(env.get("aqi") or 110)
    pm25 = float(env.get("pm25") or 42.0)
    loc_name = env.get("location") or profile.get("city") or "Your Location"

    rule_status, rule_summary, rule_overall = compute_rule_based_ventilation(aqi, pm25, loc_name, lang=lang)

    ai_v_status = str(raw_plan.get("ventilation_status") or "Keep Sealed").strip()
    ai_v_summary = str(raw_plan.get("ventilation_summary") or "").strip()

    ai_rank = get_ventilation_rank(ai_v_status)
    rule_rank = get_ventilation_rank(rule_status)

    override_applied = False
    if ai_rank < rule_rank:
        logger.warning(
            f"Safety override applied to indoor guidance: AI ventilation status '{ai_v_status}' "
            f"(conservativeness rank {ai_rank}) is less conservative than deterministic rule-based "
            f"status '{rule_status}' (rank {rule_rank}) at AQI={aqi}, PM2.5={pm25}. "
            f"Overriding status to '{rule_status}'."
        )
        ai_v_status = rule_status
        ai_v_summary = rule_summary
        override_applied = True
    elif not ai_v_summary:
        ai_v_summary = rule_summary

    purifier_strat = str(raw_plan.get("purifier_strategy_summary") or "Maintain clean indoor air habits.").strip()
    overall_status = str(raw_plan.get("overall_status") or rule_overall).strip().lower()
    if overall_status not in {"good", "moderate", "sensitive", "unhealthy", "hazardous"}:
        overall_status = rule_overall

    result = {
        "ventilation_status": ai_v_status,
        "ventilation_summary": ai_v_summary,
        "purifier_strategy_summary": purifier_strat,
        "overall_status": overall_status,
        "safety_disclosure": SAFETY_DISCLOSURE_TEXT,
        "items": normalized_items,
        "safety_override_applied": override_applied,
    }
    return result, override_applied


def generate_rule_based_indoor_guidance(context: dict[str, Any], lang: str = "en") -> dict[str, Any]:
    """
    Deterministic rule-based indoor air quality optimizer engine.
    Generates tailored ventilation advisory, purifier strategy, and 4 room-specific interventions
    based strictly on live outdoor AQI, PM2.5, purifier ownership, and household demographics.
    """
    env = context.get("environmental", {})
    lifestyle = context.get("lifestyle", {})
    household = context.get("household", {})
    profile = context.get("profile") or context.get("user_profile") or {}

    aqi = float(env.get("aqi") or 110)
    pm25 = float(env.get("pm25") or 42.0)
    loc_name = env.get("location") or profile.get("city") or "Your Location"

    has_purifier = bool(lifestyle.get("has_air_purifier"))
    has_vulnerable = bool(household.get("has_vulnerable_members"))
    children_count = household.get("children_count") or 0
    elderly_count = household.get("elderly_count") or 0

    ventilation_status, ventilation_summary, overall_status = compute_rule_based_ventilation(
        aqi, pm25, loc_name, lang=lang
    )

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

    items: list[dict[str, Any]] = []

    # Zone 1: Kitchen & Cooking
    items.append(
        {
            "zone": "kitchen",
            "title": "Operate Exhaust Chimney & Cover Pots During Cooking",
            "description": "High-heat cooking and frying aerosolize oil droplets and release ultrafine particles and nitrogen dioxide.",
            "action": "Switch on kitchen exhaust chimney or fan 2 minutes before cooking, cover pans with lids, and keep interior kitchen doors closed.",
            "rationale": "Pan lids reduce oil aerosolization by up to 60%, while mechanical exhaust captures ultrafine combustion byproducts before they spread through living areas.",
            "priority": "high" if (aqi > 100 or has_vulnerable) else "medium",
        }
    )

    # Zone 2: Bedroom & Sleep
    if has_purifier:
        items.append(
            {
                "zone": "bedroom",
                "title": "Pre-Run Bedroom HEPA Purifier & Seal Sills Before Sleep",
                "description": "Nocturnal ground temperature cooling concentrates outdoor particulates near ground level through the early morning.",
                "action": "Switch bedroom air purifier to sleep/auto mode 45 minutes before bedtime, shut the bedroom door, and latch windows tightly.",
                "rationale": "Pre-running the purifier ensures 7–8 hours of clean air (<12 µg/m³ PM2.5) during sleep, allowing respiratory mucosa to recover uninterrupted.",
                "priority": "high",
            }
        )
    else:
        items.append(
            {
                "zone": "bedroom",
                "title": "Seal Bedroom Sleeping Sanctuary Against Nocturnal Smog",
                "description": "Ground-level smog peaks overnight due to planetary boundary layer cooling and subsidence.",
                "action": "Firmly latch bedroom windows before dusk, place a damp towel by drafty exterior doors, and avoid burning mosquito coils or incense.",
                "rationale": "Physical perimeter sealing reduces nocturnal particulate infiltration into the sleeping breathing zone without requiring mechanical filtration.",
                "priority": "high",
            }
        )

    # Zone 3: Living & Common Area
    vulnerable_detail = ""
    if children_count > 0 and elderly_count > 0:
        vulnerable_detail = f" Keep play mats for your {children_count} children and seating for seniors away from exterior balcony thresholds."
    elif children_count > 0:
        vulnerable_detail = (
            f" Keep floor play areas for your {children_count} young children away from exterior door drafts."
        )
    elif elderly_count > 0:
        vulnerable_detail = (
            " Ensure comfortable seating for senior household members is situated away from drafty exterior windows."
        )

    items.append(
        {
            "zone": "living_area",
            "title": "Establish Entryway Particle Barrier & Cross-Draft Control",
            "description": f"Footwear and outdoor outerwear carry road dust, brake dust, and heavy outdoor particles into common living spaces.{vulnerable_detail}",
            "action": "Remove outdoor shoes at the entryway, place a washable entryway rug, and inspect external door weatherstripping.",
            "rationale": "Up to 60% of indoor floor dust and coarse particulates originate from tracked-in outdoor shoes; stopping dust at the perimeter protects indoor air quality.",
            "priority": "high" if has_vulnerable else "medium",
        }
    )

    # Zone 4: Cleaning & Dust Control
    items.append(
        {
            "zone": "cleaning",
            "title": "Damp Microfiber Mopping & Eliminate Indoor Combustion",
            "description": "Dry sweeping with traditional brooms resuspends settled fine particles (PM2.5 and PM10) directly into the breathing zone for hours.",
            "action": "Damp-mop hard floors with clean water, wipe desks and sills with moist microfiber cloths, and avoid burning incense (agarbatti), dhoop, or scented aerosol sprays.",
            "rationale": "Damp wiping binds and removes particulate matter without resuspension. Incense sticks and chemical aerosols generate sharp indoor VOC and PM2.5 spikes.",
            "priority": "high",
        }
    )

    if lang in {"hi", "gu"}:
        zone_to_key = {
            "kitchen": "kitchen",
            "bedroom": "bedroom",
            "living_area": "living",
            "cleaning": "cleaning",
        }
        for item in items:
            z_key = zone_to_key.get(item["zone"])
            if z_key:
                item["title"] = translate(f"indoor.actions.{z_key}.title", lang)
                item["description"] = translate(f"indoor.actions.{z_key}.description", lang)
                item["action"] = translate(f"indoor.actions.{z_key}.action", lang)
                item["rationale"] = translate(f"indoor.actions.{z_key}.rationale", lang)

        if has_purifier:
            p_key = "good" if aqi <= 50 else "moderate" if aqi <= 100 else "unhealthy"
        else:
            p_key = "no_purifier_good" if aqi <= 50 else "no_purifier_poor"
        purifier_strategy = translate(f"indoor.purifier.{p_key}", lang)
        safety_disclosure = translate("indoor.safety_disclosure", lang)
    else:
        safety_disclosure = SAFETY_DISCLOSURE_TEXT

    return {
        "ventilation_status": ventilation_status,
        "ventilation_summary": ventilation_summary,
        "purifier_strategy_summary": purifier_strategy,
        "overall_status": overall_status,
        "safety_disclosure": safety_disclosure,
        "items": items,
    }
