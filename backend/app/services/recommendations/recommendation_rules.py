from datetime import UTC, datetime
from typing import Any

from app.i18n import translate
from app.schemas.recommendation import (
    DataContext,
    PersonalizedRecommendationsResponse,
    RecommendationItem,
)

REC_I18N_MAP: dict[str, str] = {
    "rec_commute_open_transit": "n95",
    "rec_commute_favorable": "commute",
    "rec_commute_cabin_air": "commute",
    "rec_commute_low_emission": "commute",
    "rec_household_vulnerable_smog": "vulnerable",
    "rec_household_ventilation_safe": "ventilation",
    "rec_household_seal_entry": "ventilation",
    "rec_indoor_purifier_boost": "purifier",
    "rec_indoor_purifier_maintenance": "purifier",
    "rec_indoor_no_purifier_advice": "purifier",
    "rec_outdoor_work_protection": "n95",
    "rec_outdoor_safe_window": "ventilation",
    "rec_wfh_comfort": "plants",
    "rec_general_sustainable_action": "commute",
}


def _make_rec(
    id_: str,
    title: str,
    desc: str,
    cat: str,
    prio: str,
    act: str,
    rsn: str,
    pers: str,
    env_ctx: str,
    ben: str,
    tp: str = "Today",
    diff: str = "easy",
) -> RecommendationItem:
    return RecommendationItem(
        id=id_,
        title=title,
        description=desc,
        category=cat,
        priority=prio,
        action=act,
        reason=rsn,
        personalization=pers,
        environmental_context=env_ctx,
        difficulty=diff,
        expected_benefit=ben,
        time_period=tp,
    )


def generate_rule_based_recommendations(
    context: dict[str, Any], lang: str = "en"
) -> PersonalizedRecommendationsResponse:
    """
    Deterministic rule-based recommendation generator that combines live Open-Meteo metrics
    with user-specific demographic and lifestyle parameters.
    Works independently of external AI APIs with 100% reliability.
    """
    env = context.get("environmental", {})
    user_prof = context.get("profile", {})
    hh = context.get("household", {})
    ls = context.get("lifestyle", {})

    aqi = env.get("aqi") or 100
    category = env.get("aqi_category", "Moderate")
    pm25 = env.get("pm25") or 35.0
    pm10 = env.get("pm10") or 50.0
    loc_name = env.get("location", "Your area")
    wind_speed = env.get("wind_speed") or 5.0
    wind_compass = env.get("wind_compass", "N/A")

    children_count = (hh.get("children_count") or 0) if hh else 0
    elderly_count = (hh.get("elderly_count") or 0) if hh else 0
    has_vulnerable = children_count > 0 or elderly_count > 0

    transport = str((ls.get("transportation_method") if ls else None) or "Car")
    commute_window = str((ls.get("commute_time") if ls else None) or "Morning rush (7–10 AM)")
    work_env = str((ls.get("work_environment") if ls else None) or "Indoor")
    has_purifier = bool(ls.get("has_purifier") if ls else False)
    occupation = str((ls.get("occupation") if ls else None) or "Working professional")
    outdoor_time = str((ls.get("outdoor_time") if ls else None) or "1-2 hours")

    recommendations: list[RecommendationItem] = []

    # Rule 1: Commute & Transportation Recommendation
    if transport in ["Two-wheeler", "Walking", "Cycling"]:
        if aqi > 100:
            recommendations.append(
                _make_rec(
                    "rec_commute_open_transit",
                    "Wear protective N95 mask during open commute",
                    f"Fine particulate levels in {loc_name} are elevated (PM2.5: {pm25} µg/m³). Open-air travel increases direct inhalation of roadside vehicle exhaust.",
                    "transportation",
                    "high" if aqi > 150 else "medium",
                    f"Wear a well-fitted certified N95/FFP2 respirator during your {commute_window.lower()} commute on your {transport.lower()}.",
                    f"Open commuting exposes your respiratory tract directly to coarse and fine traffic particulate matter during {category} air conditions.",
                    f"You commute using a {transport.lower()} with daily exposure during the {commute_window.lower()}.",
                    f"US AQI {aqi} ({category}), PM2.5: {pm25} µg/m³ via Open-Meteo model estimate.",
                    "Significantly reduces direct inhalation of roadside particulates and diesel exhaust fumes during transit.",
                    tp=commute_window,
                )
            )
        else:
            recommendations.append(
                _make_rec(
                    "rec_commute_favorable",
                    "Favorable window for eco-friendly transit",
                    f"Air quality in {loc_name} is currently satisfactory (US AQI {aqi}). Favorable dispersion allows safe active commuting.",
                    "transportation",
                    "low",
                    f"Continue using your {transport.lower()} for daily transit and avoid idling in vehicular choke points.",
                    "Low ambient particulate concentration poses minimal exposure hazard for active road users.",
                    f"Aligned with your primary commute method ({transport}) and daily routine.",
                    f"US AQI {aqi} ({category}), Wind: {wind_speed} km/h {wind_compass}.",
                    "Maintains zero-emission mobility while outdoor atmospheric conditions are safe.",
                )
            )
    else:
        if aqi > 100:
            recommendations.append(
                _make_rec(
                    "rec_commute_cabin_air",
                    "Switch vehicle ventilation to internal recirculation mode",
                    f"Ambient PM2.5 is high in {loc_name}. External air intakes pull traffic exhaust and heavy particulate haze straight into the vehicle cabin.",
                    "transportation",
                    "medium",
                    "Turn on vehicle cabin internal air recirculation and verify your cabin particulate filter is clean.",
                    "In traffic tunnels and morning inversion jams, ambient particulate concentrations inside unsealed cabins can spike 3x above background levels.",
                    f"You commute by {transport.lower()} during {commute_window.lower()}.",
                    f"US AQI {aqi} ({category}), PM2.5: {pm25} µg/m³.",
                    "Prevents exterior vehicular smoke and roadside fine dust from penetrating the passenger compartment.",
                    tp=commute_window,
                )
            )
        else:
            recommendations.append(
                _make_rec(
                    "rec_commute_low_emission",
                    "Maintain eco-efficient driving habits",
                    "Current atmospheric conditions are stable. Gentle acceleration and moderate speeds reduce tailpipe emission spikes.",
                    "sustainable_living",
                    "low",
                    "Avoid sudden acceleration and unnecessary engine idling at traffic signals.",
                    "Aggressive driving increases local nitrogen dioxide and unburnt particulate emission by up to 25%.",
                    f"Tailored to your {transport.lower()} commute in {loc_name}.",
                    f"US AQI {aqi} ({category}), Temperature: {env.get('temperature', 25)}°C.",
                    "Reduces localized emissions and conserves fuel consumption.",
                )
            )

    # Rule 2: Household & Vulnerable Members Recommendation
    if has_vulnerable:
        reasons_list = [f"{children_count} child(ren) with developing lungs"] if children_count > 0 else []
        if elderly_count > 0:
            reasons_list.append(f"{elderly_count} senior member(s) vulnerable to particulate spikes")
        vulnerable_desc = " and ".join(reasons_list)

        if aqi > 100:
            recommendations.append(
                _make_rec(
                    "rec_household_vulnerable_smog",
                    "Safeguard vulnerable family members indoors",
                    f"Air quality in {loc_name} has reached {category}. Fine particles can trigger acute coughing, asthma flare-ups, and respiratory discomfort in vulnerable groups.",
                    "household_protection",
                    "high",
                    "Keep windows sealed during peak inversion hours (6–10 AM) and reschedule outdoor play or morning walks for children and elderly members to midday.",
                    f"Your household includes {vulnerable_desc}, who experience elevated health risks from inhaled PM2.5.",
                    f"Configured for your household composition of {children_count} children and {elderly_count} elderly members.",
                    f"US AQI {aqi} ({category}), PM2.5: {pm25} µg/m³, PM10: {pm10} µg/m³.",
                    "Mitigates particulate-induced bronchial irritation and protects vulnerable cardiovascular systems.",
                    tp="Morning & Evening peak hours",
                    diff="moderate",
                )
            )
        else:
            recommendations.append(
                _make_rec(
                    "rec_household_ventilation_safe",
                    "Conduct cross-ventilation during clean afternoon window",
                    f"Current air quality is {category} with moderate wind dispersion. Good opportunity to flush accumulated indoor CO2 and moisture.",
                    "household_protection",
                    "low",
                    "Open opposing windows for 20–30 minutes between 12:00 PM and 3:30 PM while outdoor particulate levels are lowest.",
                    "Stagnant indoor air accumulates respiratory aerosols, VOCs, and carbon dioxide when spaces remain shut.",
                    f"Supports clean living conditions for your {user_prof.get('household_size', 1)}-member household.",
                    f"US AQI {aqi} ({category}), Wind: {wind_speed} km/h.",
                    "Freshens indoor air volume without introducing high particulate loads.",
                    tp="Midday (12–3:30 PM)",
                )
            )
    elif aqi > 150:
        recommendations.append(
            _make_rec(
                "rec_household_seal_entry",
                "Minimize infiltration of ambient smog into living quarters",
                f"Outdoor particulate pollution is in the {category} tier. Infiltration through window crevices degrades indoor breathing zones.",
                "indoor_air_quality",
                "high",
                "Close balcony doors and exterior windows; run exhaust fans only when cooking to prevent negative pressure drafts.",
                "Inversion haze readily penetrates poorly sealed residential rooms.",
                "Tailored for individual household protection during acute pollution episodes.",
                f"US AQI {aqi} ({category}), PM2.5: {pm25} µg/m³.",
                "Reduces indoor particulate accumulation by limiting outdoor draft infiltration.",
            )
        )

    # Rule 3: Indoor Air Quality & Purifier Configuration
    if has_purifier:
        if aqi > 100:
            recommendations.append(
                _make_rec(
                    "rec_indoor_purifier_boost",
                    "Run indoor HEPA air purifier on continuous medium mode",
                    f"High outdoor particulate count in {loc_name} requires proactive continuous indoor filtration.",
                    "indoor_air_quality",
                    "medium",
                    "Place your purifier centrally in the bedroom or main living room, keeping doors and windows shut to maintain CADR efficiency.",
                    "True HEPA filtration mechanically captures 99.97% of airborne particles down to 0.3 microns, rapidly lowering indoor PM2.5.",
                    "You indicated having an air purifier equipped at home in your profile settings.",
                    f"US AQI {aqi} ({category}), PM2.5: {pm25} µg/m³.",
                    "Maintains healthy indoor particulate levels (<15 µg/m³) despite severe outdoor ambient smog.",
                    tp="Continuous while home",
                )
            )
        else:
            recommendations.append(
                _make_rec(
                    "rec_indoor_purifier_maintenance",
                    "Inspect and clean air purifier pre-filter",
                    "With favorable outdoor air quality today, inspect your mechanical filtration setup before the next smog inversion cycle.",
                    "indoor_air_quality",
                    "low",
                    "Vacuum or rinse the washable mesh pre-filter to dislodge coarse pet dander and lint, extending HEPA cartridge life.",
                    "Clean pre-filters preserve airflow and reduce purifier motor strain.",
                    "You have an active air purifier at home.",
                    f"US AQI {aqi} ({category}).",
                    "Ensures peak particulate capture efficiency when pollution levels rise.",
                    tp="This week",
                )
            )
    elif aqi > 100:
        recommendations.append(
            _make_rec(
                "rec_indoor_no_purifier_advice",
                "Reduce indoor particulate generation sources",
                f"Outdoor AQI is {category} and your residence is not equipped with a mechanical air purifier.",
                "indoor_air_quality",
                "high" if aqi > 150 else "medium",
                "Avoid burning incense, mosquito coils, or candles indoors; use high-efficiency kitchen exhaust while cooking.",
                "Without a mechanical HEPA purifier, indoor combustion sources generate hazardous ultrafine particles that linger for hours.",
                "You indicated in your profile that your home is not equipped with an air purifier.",
                f"US AQI {aqi} ({category}), PM2.5: {pm25} µg/m³.",
                "Prevents dangerous indoor particulate buildup from domestic combustion sources.",
            )
        )

    # Rule 4: Outdoor Activity & Occupation
    if work_env == "Outdoor" or occupation == "Student":
        if aqi > 100:
            recommendations.append(
                _make_rec(
                    "rec_outdoor_work_protection",
                    "Schedule high-intensity outdoor tasks away from peak smog hours",
                    f"Your daily routine involves outdoor activities in {loc_name}. Heavy physical exertion multiplies respiratory intake of fine dust.",
                    "outdoor_safety",
                    "high",
                    "Reschedule strenuous physical outdoor labor or sports to midday hours when sunlight breaks thermal inversions.",
                    "Early morning inversion layers trap ground emissions, concentrating pollutants at head level.",
                    f"Profile indicates {work_env.lower()} environment and occupation as {occupation.lower()}.",
                    f"US AQI {aqi} ({category}), Temperature: {env.get('temperature', 25)}°C.",
                    "Reduces total volume of fine particulate inhaled deep into alveolar lung tissues.",
                    tp="6:00 AM – 10:00 AM",
                    diff="moderate",
                )
            )
        else:
            recommendations.append(
                _make_rec(
                    "rec_outdoor_safe_window",
                    "Favorable window for outdoor activity and sports",
                    f"Atmospheric dispersion in {loc_name} is currently good. Outdoor exercise is safe for healthy individuals.",
                    "outdoor_safety",
                    "low",
                    "Conduct your regular outdoor workouts or campus activities with normal hydration.",
                    "Air quality is in the satisfactory range with low pollutant concentrations.",
                    f"Matches your regular outdoor routine ({outdoor_time}).",
                    f"US AQI {aqi} ({category}), Humidity: {env.get('humidity', 50)}%.",
                    "Enables cardiovascular fitness without pollution-induced airway inflammation.",
                )
            )
    elif aqi > 120:
        recommendations.append(
            _make_rec(
                "rec_wfh_comfort",
                "Optimize indoor home workspace ergonomics & air circulation",
                "Working indoors during high smog periods requires balance between keeping particulate out and maintaining oxygen levels.",
                "daily_lifestyle",
                "medium",
                "Keep windows shut facing busy streets; keep an oscillating fan on low for gentle internal room circulation.",
                "Sealed rooms can produce drowsiness and poor concentration due to carbon dioxide buildup.",
                f"You work as a {occupation.lower()} primarily in an {work_env.lower()} setting.",
                f"US AQI {aqi} ({category}).",
                "Maintains mental alertness and reduces midday fatigue in sealed indoor environments.",
                tp="Working hours",
            )
        )

    # Ensure minimum 3 items
    if len(recommendations) < 3:
        recommendations.append(
            _make_rec(
                "rec_general_sustainable_action",
                "Support local clean air and low-emission practices",
                f"Collective urban choices directly impact seasonal smog formation across {loc_name}.",
                "sustainable_living",
                "low",
                "Opt for consolidated shopping trips, maintain vehicle tire pressure, and report visible open waste burning to municipal authorities.",
                "Diffuse localized sources account for up to 30% of winter urban particulate matter.",
                "Aligned with your environmental interest in sustainable living.",
                f"US AQI {aqi} ({category}).",
                "Contributes directly to community emission mitigation.",
                tp="This week",
            )
        )

    trimmed_recs = recommendations[:5]

    if transport in ["Two-wheeler", "Walking", "Cycling"] and aqi > 100:
        extra = f"Because you commute via {transport.lower()}, masking and route precautions are prioritized today."
    elif has_vulnerable and aqi > 100:
        extra = "With children or elderly family members at home, keeping morning windows sealed is highly recommended."
    elif aqi <= 50:
        extra = "Atmospheric dispersion is favorable—ideal for outdoor activities and natural room airing."
    else:
        extra = "Review the tailored action checklist below to minimize exposure during your daily routine."

    summary = f"Air quality in {loc_name} is currently {category} (US AQI {aqi}) with PM2.5 at {pm25} µg/m³. {extra}"

    status_map = {
        "Good": "good",
        "Moderate": "moderate",
        "Unhealthy for Sensitive Groups": "sensitive",
        "Unhealthy": "unhealthy",
        "Very Unhealthy": "unhealthy",
        "Hazardous": "hazardous",
    }
    overall_status = status_map.get(category, "moderate")

    if lang in {"hi", "gu"}:
        summary = translate(f"planner.summary.{overall_status}", lang, location=loc_name, aqi=aqi, pm25=pm25)
        for rec in trimmed_recs:
            k = REC_I18N_MAP.get(rec.id, "n95")
            rec.title = translate(f"recommendations.{k}.title", lang)
            rec.action = translate(f"recommendations.{k}.action", lang)
            rec.description = translate(f"recommendations.{k}.explanation", lang, location=loc_name, aqi=aqi)

    data_ctx = DataContext(
        location=loc_name,
        latitude=env.get("latitude"),
        longitude=env.get("longitude"),
        aqi=aqi,
        aqi_category=category,
        pm25=pm25,
        pm10=pm10,
        aqi_source="Open-Meteo",
        aqi_standard="US AQI (EPA Breakpoints)",
        weather_description=env.get("weather_description"),
        temperature=env.get("temperature"),
        humidity=env.get("humidity"),
        wind_speed=wind_speed,
        wind_compass=wind_compass,
        generated_at=datetime.now(UTC).isoformat(),
    )

    return PersonalizedRecommendationsResponse(
        summary=summary,
        overall_status=overall_status,
        recommendations=trimmed_recs,
        generation_source="rule_based_fallback",
        data_context=data_ctx,
        limitations=[
            "Data reflects US EPA AQI breakpoints and Open-Meteo atmospheric model estimates, not physical ground sensor readings.",
            "Recommendations are preventive environmental guidance, not individualized medical advice.",
        ],
    )
