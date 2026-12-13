from typing import Any

from app.i18n import translate


def normalize_and_validate_action_ai_plan(raw_plan: Any) -> dict[str, Any] | None:
    """
    Validates and normalizes AI-generated daily action plan:
    - Verifies required fields (items list, summary).
    - Normalizes and coerces enums (time_slot, priority, category).
    - Clamps item counts to 6 items.
    - If required fields are missing or invalid, returns None to trigger fallback.
    """
    if not isinstance(raw_plan, dict):
        return None

    raw_items = raw_plan.get("items")
    if not isinstance(raw_items, list) or len(raw_items) == 0:
        return None

    valid_slots = {"morning", "afternoon", "evening"}
    valid_priorities = {"high", "medium", "low"}
    valid_categories = {"commute", "outdoor_window", "indoor_air", "household", "exercise", "daily_lifestyle"}

    default_slots = ["morning", "morning", "afternoon", "afternoon", "evening", "evening"]
    normalized_items = []

    for idx, item in enumerate(raw_items):
        if not isinstance(item, dict):
            continue
        title = str(item.get("title") or "").strip()
        desc = str(item.get("description") or "").strip()
        if not title or not desc:
            continue

        raw_slot = str(item.get("time_slot") or "").strip().lower()
        time_slot = raw_slot if raw_slot in valid_slots else default_slots[idx % len(default_slots)]

        raw_prio = str(item.get("priority") or "").strip().lower()
        priority = raw_prio if raw_prio in valid_priorities else "medium"

        raw_cat = str(item.get("category") or "").strip().lower()
        category = raw_cat if raw_cat in valid_categories else "daily_lifestyle"

        action = str(item.get("action") or title).strip()
        timing_reason = str(item.get("timing_reason") or "Time-sensitive atmospheric consideration.").strip()

        normalized_items.append(
            {
                "time_slot": time_slot,
                "category": category,
                "title": title,
                "description": desc,
                "action": action,
                "timing_reason": timing_reason,
                "priority": priority,
            }
        )

    if len(normalized_items) < 3:
        return None

    normalized_items = normalized_items[:6]

    summary = str(raw_plan.get("summary") or "").strip()
    if not summary:
        summary = "Personalized clean air daily plan."

    overall_status = str(raw_plan.get("overall_status") or "moderate").strip().lower()
    if overall_status not in {"good", "moderate", "sensitive", "unhealthy", "hazardous"}:
        overall_status = "moderate"

    return {
        "summary": summary,
        "overall_status": overall_status,
        "items": normalized_items,
    }


def generate_rule_based_action_plan(context: dict[str, Any], lang: str = "en") -> dict[str, Any]:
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

    items: list[dict[str, Any]] = []

    # -------------------------------------------------------------
    # MORNING (6:00 AM – 11:30 AM)
    # -------------------------------------------------------------
    if aqi > 100:
        if is_two_wheeler or is_transit:
            items.append(
                {
                    "action_key": "equip_n95",
                    "time_slot": "morning",
                    "title": "Equip Well-Fitted N95 Mask for Commute",
                    "description": f"Morning boundary-layer thermal inversion traps vehicular exhaust and particulates. As you commute via {transport}, wear a well-sealed N95 respirator.",
                    "category": "commute",
                    "priority": "high",
                    "action": "Fasten N95 mask snugly over nose and chin before departing.",
                    "timing_reason": "Morning road-level pollution peaks during rush hour between 7:30 AM and 10:00 AM.",
                }
            )
        else:
            items.append(
                {
                    "action_key": "recirculation",
                    "time_slot": "morning",
                    "title": "Set Vehicle AC to Internal Recirculation",
                    "description": f"Keep car windows fully rolled up and enable cabin internal air recirculation to prevent drafting roadside exhaust (US AQI {aqi}).",
                    "category": "commute",
                    "priority": "high",
                    "action": "Press vehicle internal recirculation button upon starting commute.",
                    "timing_reason": "Prevents drawing morning heavy traffic particulates into vehicle cabin.",
                }
            )
    else:
        items.append(
            {
                "action_key": "smooth_commute",
                "time_slot": "morning",
                "title": "Smooth Morning Commute Planning",
                "description": f"Current AQI is {aqi} in {loc_name}. Maintain standard commute timing via {transport} while avoiding heavy idling intersections.",
                "category": "commute",
                "priority": "medium",
                "action": "Check route traffic to bypass congested corridors.",
                "timing_reason": "Traffic congestion creates localized micro-plumes of unburned hydrocarbons.",
            }
        )

    if aqi > 100:
        if has_purifier:
            items.append(
                {
                    "action_key": "evening_sanctuary",
                    "time_slot": "morning",
                    "title": "Keep Windows Latched & Run Air Purifier",
                    "description": "Cool morning ground temperatures prevent vertical dispersion. Keep windows sealed and operate living area HEPA purifier on medium mode.",
                    "category": "indoor_air",
                    "priority": "high" if has_vulnerable else "medium",
                    "action": "Ensure windows are closed and turn on indoor air purifier.",
                    "timing_reason": "Morning ground thermal inversion traps smog near ground level until solar heating begins.",
                }
            )
        else:
            items.append(
                {
                    "action_key": "evening_windows",
                    "time_slot": "morning",
                    "title": "Seal Morning Smog & Wet Wipe Surfaces",
                    "description": "Keep external windows closed to block morning smog ingress. Use a damp microfiber cloth to clean desks and windowsills rather than dry dusting.",
                    "category": "indoor_air",
                    "priority": "high" if has_vulnerable else "medium",
                    "action": "Keep windows closed and damp-mop or wet-wipe high-traffic indoor surfaces.",
                    "timing_reason": "Prevents settled fine particles from being resuspended into breathing zones.",
                }
            )
    else:
        items.append(
            {
                "action_key": "afternoon_ventilation",
                "time_slot": "morning",
                "title": "Morning Natural Cross-Ventilation",
                "description": f"With acceptable air quality ({aqi} AQI), open windows on opposite sides of your home for 20 minutes to flush stale CO2 and night moisture.",
                "category": "outdoor_window",
                "priority": "medium",
                "action": "Open windows for 15–20 minutes to refresh indoor oxygen.",
                "timing_reason": "Refreshes stale indoor air before workday temperatures climb.",
            }
        )

    # -------------------------------------------------------------
    # AFTERNOON (12:00 PM – 4:00 PM)
    # -------------------------------------------------------------
    if aqi <= 120:
        items.append(
            {
                "action_key": "afternoon_ventilation",
                "time_slot": "afternoon",
                "title": "Controlled Midday Air Refresh",
                "description": "Midday solar radiation raises atmospheric boundary layer mixing, lowering surface particulate concentrations. Crack windows for 10-15 minutes.",
                "category": "outdoor_window",
                "priority": "medium",
                "action": "Crack windows for a brief 10–15 minute fresh air exchange.",
                "timing_reason": "Peak solar heating elevates the planetary boundary layer, providing the best dispersion window.",
            }
        )
    else:
        items.append(
            {
                "action_key": "indoor_lunch",
                "time_slot": "afternoon",
                "title": "Maintain Indoor Boundary & Filtered Air",
                "description": f"Even with afternoon solar mixing, elevated background PM2.5 ({pm25} µg/m³) makes opening windows inadvisable. Keep rooms contained.",
                "category": "indoor_air",
                "priority": "high" if has_vulnerable else "medium",
                "action": "Keep windows closed and stay in climate-controlled indoor spaces.",
                "timing_reason": "Prevents outdoor particulate intrusion while ambient levels remain elevated.",
            }
        )

    items.append(
        {
            "action_key": "outdoor_errands" if aqi <= 100 else "indoor_lunch",
            "time_slot": "afternoon",
            "title": "Hydrate Mucosa & Run Essential Errands",
            "description": "Drink warm water or green tea throughout the afternoon to keep respiratory mucous membranes moist, aiding natural airway particulate clearance.",
            "category": "household" if has_vulnerable else "exercise",
            "priority": "medium",
            "action": "Drink 2 glasses of water and complete quick outdoor errands before evening traffic spikes.",
            "timing_reason": "Hydrated airways trap and expel airborne particles more effectively through mucociliary clearance.",
        }
    )

    # -------------------------------------------------------------
    # EVENING (5:00 PM – 10:00 PM)
    # -------------------------------------------------------------
    if aqi > 100:
        items.append(
            {
                "action_key": "evening_sanctuary",
                "time_slot": "evening",
                "title": "Swap Outdoor Workout for Indoor Routine",
                "description": "Evening cooling creates nocturnal temperature inversions, while rush hour builds particulate peaks. Shift workouts indoors away from busy roads.",
                "category": "exercise",
                "priority": "high",
                "action": "Do indoor bodyweight exercise, yoga, or stretching instead of outdoor cardio.",
                "timing_reason": "Vigorous outdoor exercise increases inhalation volume 4-fold during high-pollution evening hours.",
            }
        )
    else:
        items.append(
            {
                "action_key": "evening_walk",
                "time_slot": "evening",
                "title": "Evening Outdoor Walk or Mild Exercise",
                "description": f"Air quality conditions ({aqi} AQI) are suitable for outdoor walks. Choose green neighborhood lanes away from commercial thoroughfares.",
                "category": "exercise",
                "priority": "low",
                "action": "Enjoy a 30-minute evening walk in a park or quiet residential area.",
                "timing_reason": "Favorable evening dispersion allows safe, revitalizing outdoor activity.",
            }
        )

    if has_purifier:
        items.append(
            {
                "action_key": "evening_sanctuary",
                "time_slot": "evening",
                "title": "Pre-Condition Bedroom Air with HEPA Filter",
                "description": "Turn on your bedroom air purifier 45 minutes before bedtime and close bedroom doors to create a clean-air sleep sanctuary.",
                "category": "indoor_air",
                "priority": "high",
                "action": "Switch bedroom purifier to auto/night mode and shut the room door before sleeping.",
                "timing_reason": "Allows your lungs 7–8 hours of uninterrupted recovery in sub-12 µg/m³ PM2.5 air.",
            }
        )
    else:
        items.append(
            {
                "action_key": "evening_windows",
                "time_slot": "evening",
                "title": "Seal Bedroom Sleeping Sanctuary",
                "description": "Inspect bedroom window latches to prevent nocturnal smog infiltration. Keep bedroom interior doors closed and place a damp towel by drafty gaps.",
                "category": "indoor_air",
                "priority": "medium",
                "action": "Fasten bedroom windows firmly and keep doors closed through the night.",
                "timing_reason": "Nocturnal boundary layer lowering concentrates ground pollutants through early morning hours.",
            }
        )

    if lang in {"hi", "gu"}:
        summary = translate(f"planner.summary.{overall_status}", lang, location=loc_name, aqi=aqi, pm25=pm25)
        for item in items:
            key = item.pop("action_key", None)
            if key:
                item["title"] = translate(
                    f"planner.actions.{key}.title", lang, transport=transport, location=loc_name, aqi=aqi, pm25=pm25
                )
                item["description"] = translate(
                    f"planner.actions.{key}.description",
                    lang,
                    transport=transport,
                    location=loc_name,
                    aqi=aqi,
                    pm25=pm25,
                )
                item["action"] = translate(
                    f"planner.actions.{key}.action", lang, transport=transport, location=loc_name, aqi=aqi, pm25=pm25
                )
                item["timing_reason"] = translate(
                    f"planner.actions.{key}.timing_reason",
                    lang,
                    transport=transport,
                    location=loc_name,
                    aqi=aqi,
                    pm25=pm25,
                )
    else:
        for item in items:
            item.pop("action_key", None)

    return {
        "summary": summary,
        "overall_status": overall_status,
        "items": items,
    }
