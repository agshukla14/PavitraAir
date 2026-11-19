from datetime import datetime, timezone
from typing import Dict, Any, List
from ..schemas.recommendation import (
    RecommendationItem,
    DataContext,
    PersonalizedRecommendationsResponse,
)


def generate_rule_based_recommendations(context: Dict[str, Any]) -> PersonalizedRecommendationsResponse:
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

    recommendations: List[RecommendationItem] = []

    # -------------------------------------------------------------
    # Rule 1: Commute & Transportation Recommendation
    # -------------------------------------------------------------
    if transport in ["Two-wheeler", "Walking", "Cycling"]:
        if aqi > 100:
            recommendations.append(
                RecommendationItem(
                    id="rec_commute_open_transit",
                    title="Wear protective N95 mask during open commute",
                    description=f"Fine particulate levels in {loc_name} are elevated (PM2.5: {pm25} µg/m³). Open-air travel increases direct inhalation of roadside vehicle exhaust.",
                    category="transportation",
                    priority="high" if aqi > 150 else "medium",
                    action=f"Wear a well-fitted certified N95/FFP2 respirator during your {commute_window.lower()} commute on your {transport.lower()}.",
                    reason=f"Open commuting exposes your respiratory tract directly to coarse and fine traffic particulate matter during {category} air conditions.",
                    personalization=f"You commute using a {transport.lower()} with daily exposure during the {commute_window.lower()}.",
                    environmental_context=f"US AQI {aqi} ({category}), PM2.5: {pm25} µg/m³ via Open-Meteo model estimate.",
                    difficulty="easy",
                    expected_benefit="Significantly reduces direct inhalation of roadside particulates and diesel exhaust fumes during transit.",
                    time_period=commute_window,
                )
            )
        else:
            recommendations.append(
                RecommendationItem(
                    id="rec_commute_favorable",
                    title="Favorable window for eco-friendly transit",
                    description=f"Air quality in {loc_name} is currently satisfactory (US AQI {aqi}). Favorable dispersion allows safe active commuting.",
                    category="transportation",
                    priority="low",
                    action=f"Continue using your {transport.lower()} for daily transit and avoid idling in vehicular choke points.",
                    reason="Low ambient particulate concentration poses minimal exposure hazard for active road users.",
                    personalization=f"Aligned with your primary commute method ({transport}) and daily routine.",
                    environmental_context=f"US AQI {aqi} ({category}), Wind: {wind_speed} km/h {wind_compass}.",
                    difficulty="easy",
                    expected_benefit="Maintains zero-emission mobility while outdoor atmospheric conditions are safe.",
                    time_period="Today",
                )
            )
    else:
        # Enclosed transit (Car or Public Transportation)
        if aqi > 100:
            recommendations.append(
                RecommendationItem(
                    id="rec_commute_cabin_air",
                    title="Switch vehicle ventilation to internal recirculation mode",
                    description=f"Ambient PM2.5 is high in {loc_name}. External air intakes pull traffic exhaust and heavy particulate haze straight into the vehicle cabin.",
                    category="transportation",
                    priority="medium",
                    action="Turn on vehicle cabin internal air recirculation and verify your cabin particulate filter is clean.",
                    reason="In traffic tunnels and morning inversion jams, ambient particulate concentrations inside unsealed cabins can spike 3x above background levels.",
                    personalization=f"You commute by {transport.lower()} during {commute_window.lower()}.",
                    environmental_context=f"US AQI {aqi} ({category}), PM2.5: {pm25} µg/m³.",
                    difficulty="easy",
                    expected_benefit="Prevents exterior vehicular smoke and roadside fine dust from penetrating the passenger compartment.",
                    time_period=commute_window,
                )
            )
        else:
            recommendations.append(
                RecommendationItem(
                    id="rec_commute_low_emission",
                    title="Maintain eco-efficient driving habits",
                    description="Current atmospheric conditions are stable. Gentle acceleration and moderate speeds reduce tailpipe emission spikes.",
                    category="sustainable_living",
                    priority="low",
                    action="Avoid sudden acceleration and unnecessary engine idling at traffic signals.",
                    reason="Aggressive driving increases local nitrogen dioxide and unburnt particulate emission by up to 25%.",
                    personalization=f"Tailored to your {transport.lower()} commute in {loc_name}.",
                    environmental_context=f"US AQI {aqi} ({category}), Temperature: {env.get('temperature', 25)}°C.",
                    difficulty="easy",
                    expected_benefit="Reduces localized emissions and conserves fuel consumption.",
                    time_period="Today",
                )
            )

    # -------------------------------------------------------------
    # Rule 2: Household & Vulnerable Members Recommendation
    # -------------------------------------------------------------
    if has_vulnerable:
        reasons_list = []
        if children_count > 0:
            reasons_list.append(f"{children_count} child(ren) with developing lungs")
        if elderly_count > 0:
            reasons_list.append(f"{elderly_count} senior member(s) vulnerable to particulate spikes")
        vulnerable_desc = " and ".join(reasons_list)

        if aqi > 100:
            recommendations.append(
                RecommendationItem(
                    id="rec_household_vulnerable_smog",
                    title="Safeguard vulnerable family members indoors",
                    description=f"Air quality in {loc_name} has reached {category}. Fine particles can trigger acute coughing, asthma flare-ups, and respiratory discomfort in vulnerable groups.",
                    category="household_protection",
                    priority="high",
                    action="Keep windows sealed during peak inversion hours (6–10 AM) and reschedule outdoor play or morning walks for children and elderly members to midday.",
                    reason=f"Your household includes {vulnerable_desc}, who experience elevated health risks from inhaled PM2.5.",
                    personalization=f"Configured for your household composition of {children_count} children and {elderly_count} elderly members.",
                    environmental_context=f"US AQI {aqi} ({category}), PM2.5: {pm25} µg/m³, PM10: {pm10} µg/m³.",
                    difficulty="moderate",
                    expected_benefit="Mitigates particulate-induced bronchial irritation and protects vulnerable cardiovascular systems.",
                    time_period="Morning & Evening peak hours",
                )
            )
        else:
            recommendations.append(
                RecommendationItem(
                    id="rec_household_ventilation_safe",
                    title="Conduct cross-ventilation during clean afternoon window",
                    description=f"Current air quality is {category} with moderate wind dispersion. Good opportunity to flush accumulated indoor CO2 and moisture.",
                    category="household_protection",
                    priority="low",
                    action="Open opposing windows for 20–30 minutes between 12:00 PM and 3:30 PM while outdoor particulate levels are lowest.",
                    reason="Stagnant indoor air accumulates respiratory aerosols, VOCs, and carbon dioxide when spaces remain shut.",
                    personalization=f"Supports clean living conditions for your {user_prof.get('household_size', 1)}-member household.",
                    environmental_context=f"US AQI {aqi} ({category}), Wind: {wind_speed} km/h.",
                    difficulty="easy",
                    expected_benefit="Freshens indoor air volume without introducing high particulate loads.",
                    time_period="Midday (12–3:30 PM)",
                )
            )
    else:
        # Single or adult household
        if aqi > 150:
            recommendations.append(
                RecommendationItem(
                    id="rec_household_seal_entry",
                    title="Minimize infiltration of ambient smog into living quarters",
                    description=f"Outdoor particulate pollution is in the {category} tier. Infiltration through window crevices degrades indoor breathing zones.",
                    category="indoor_air_quality",
                    priority="high",
                    action="Close balcony doors and exterior windows; run exhaust fans only when cooking to prevent negative pressure drafts.",
                    reason="Inversion haze readily penetrates poorly sealed residential rooms.",
                    personalization="Tailored for individual household protection during acute pollution episodes.",
                    environmental_context=f"US AQI {aqi} ({category}), PM2.5: {pm25} µg/m³.",
                    difficulty="easy",
                    expected_benefit="Reduces indoor particulate accumulation by limiting outdoor draft infiltration.",
                    time_period="Today",
                )
            )

    # -------------------------------------------------------------
    # Rule 3: Indoor Air Quality & Purifier Configuration
    # -------------------------------------------------------------
    if has_purifier:
        if aqi > 100:
            recommendations.append(
                RecommendationItem(
                    id="rec_indoor_purifier_boost",
                    title="Run indoor HEPA air purifier on continuous medium mode",
                    description=f"High outdoor particulate count in {loc_name} requires proactive continuous indoor filtration.",
                    category="indoor_air_quality",
                    priority="medium",
                    action="Place your purifier centrally in the bedroom or main living room, keeping doors and windows shut to maintain CADR efficiency.",
                    reason="True HEPA filtration mechanically captures 99.97% of airborne particles down to 0.3 microns, rapidly lowering indoor PM2.5.",
                    personalization="You indicated having an air purifier equipped at home in your profile settings.",
                    environmental_context=f"US AQI {aqi} ({category}), PM2.5: {pm25} µg/m³.",
                    difficulty="easy",
                    expected_benefit="Maintains healthy indoor particulate levels (<15 µg/m³) despite severe outdoor ambient smog.",
                    time_period="Continuous while home",
                )
            )
        else:
            recommendations.append(
                RecommendationItem(
                    id="rec_indoor_purifier_maintenance",
                    title="Inspect and clean air purifier pre-filter",
                    description="With favorable outdoor air quality today, inspect your mechanical filtration setup before the next smog inversion cycle.",
                    category="indoor_air_quality",
                    priority="low",
                    action="Vacuum or rinse the washable mesh pre-filter to dislodge coarse pet dander and lint, extending HEPA cartridge life.",
                    reason="Clean pre-filters preserve airflow and reduce purifier motor strain.",
                    personalization="You have an active air purifier at home.",
                    environmental_context=f"US AQI {aqi} ({category}).",
                    difficulty="easy",
                    expected_benefit="Ensures peak particulate capture efficiency when pollution levels rise.",
                    time_period="This week",
                )
            )
    else:
        # No purifier equipped
        if aqi > 100:
            recommendations.append(
                RecommendationItem(
                    id="rec_indoor_no_purifier_advice",
                    title="Reduce indoor particulate generation sources",
                    description=f"Outdoor AQI is {category} and your residence is not equipped with a mechanical air purifier.",
                    category="indoor_air_quality",
                    priority="high" if aqi > 150 else "medium",
                    action="Avoid burning incense, mosquito coils, or candles indoors; use high-efficiency kitchen exhaust while cooking.",
                    reason="Without a mechanical HEPA purifier, indoor combustion sources generate hazardous ultrafine particles that linger for hours.",
                    personalization="You indicated in your profile that your home is not equipped with an air purifier.",
                    environmental_context=f"US AQI {aqi} ({category}), PM2.5: {pm25} µg/m³.",
                    difficulty="easy",
                    expected_benefit="Prevents dangerous indoor particulate buildup from domestic combustion sources.",
                    time_period="Today",
                )
            )

    # -------------------------------------------------------------
    # Rule 4: Outdoor Activity & Occupation
    # -------------------------------------------------------------
    if work_env == "Outdoor" or occupation == "Student":
        if aqi > 100:
            recommendations.append(
                RecommendationItem(
                    id="rec_outdoor_work_protection",
                    title="Schedule high-intensity outdoor tasks away from peak smog hours",
                    description=f"Your daily routine involves outdoor activities in {loc_name}. Heavy physical exertion multiplies respiratory intake of fine dust.",
                    category="outdoor_safety",
                    priority="high",
                    action="Reschedule strenuous physical outdoor labor or sports to midday hours when sunlight breaks thermal inversions.",
                    reason="Early morning inversion layers trap ground emissions, concentrating pollutants at head level.",
                    personalization=f"Profile indicates {work_env.lower()} environment and occupation as {occupation.lower()}.",
                    environmental_context=f"US AQI {aqi} ({category}), Temperature: {env.get('temperature', 25)}°C.",
                    difficulty="moderate",
                    expected_benefit="Reduces total volume of fine particulate inhaled deep into alveolar lung tissues.",
                    time_period="6:00 AM – 10:00 AM",
                )
            )
        else:
            recommendations.append(
                RecommendationItem(
                    id="rec_outdoor_safe_window",
                    title="Favorable window for outdoor activity and sports",
                    description=f"Atmospheric dispersion in {loc_name} is currently good. Outdoor exercise is safe for healthy individuals.",
                    category="outdoor_safety",
                    priority="low",
                    action="Conduct your regular outdoor workouts or campus activities with normal hydration.",
                    reason="Air quality is in the satisfactory range with low pollutant concentrations.",
                    personalization=f"Matches your regular outdoor routine ({outdoor_time}).",
                    environmental_context=f"US AQI {aqi} ({category}), Humidity: {env.get('humidity', 50)}%.",
                    difficulty="easy",
                    expected_benefit="Enables cardiovascular fitness without pollution-induced airway inflammation.",
                    time_period="Today",
                )
            )
    else:
        # Work from home or indoor professional
        if aqi > 120:
            recommendations.append(
                RecommendationItem(
                    id="rec_wfh_comfort",
                    title="Optimize indoor home workspace ergonomics & air circulation",
                    description="Working indoors during high smog periods requires balance between keeping particulate out and maintaining oxygen levels.",
                    category="daily_lifestyle",
                    priority="medium",
                    action="Keep windows shut facing busy streets; keep an oscillating fan on low for gentle internal room circulation.",
                    reason="Sealed rooms can produce drowsiness and poor concentration due to carbon dioxide buildup.",
                    personalization=f"You work as a {occupation.lower()} primarily in an {work_env.lower()} setting.",
                    environmental_context=f"US AQI {aqi} ({category}).",
                    difficulty="easy",
                    expected_benefit="Maintains mental alertness and reduces midday fatigue in sealed indoor environments.",
                    time_period="Working hours",
                )
            )

    # Ensure we return between 3 and 5 items
    if len(recommendations) < 3:
        recommendations.append(
            RecommendationItem(
                id="rec_general_sustainable_action",
                title="Support local clean air and low-emission practices",
                description=f"Collective urban choices directly impact seasonal smog formation across {loc_name}.",
                category="sustainable_living",
                priority="low",
                action="Opt for consolidated shopping trips, maintain vehicle tire pressure, and report visible open waste burning to municipal authorities.",
                reason="Diffuse localized sources account for up to 30% of winter urban particulate matter.",
                personalization="Aligned with your environmental interest in sustainable living.",
                environmental_context=f"US AQI {aqi} ({category}).",
                difficulty="easy",
                expected_benefit="Contributes directly to community emission mitigation.",
                time_period="This week",
            )
        )

    # Trim to max 5
    trimmed_recs = recommendations[:5]

    # Generate personalized 1-2 sentence summary
    summary_parts = [
        f"Air quality in {loc_name} is currently {category} (US AQI {aqi}) with PM2.5 at {pm25} µg/m³."
    ]
    if transport in ["Two-wheeler", "Walking", "Cycling"] and aqi > 100:
        summary_parts.append(
            f"Because you commute via {transport.lower()}, masking and route precautions are prioritized today."
        )
    elif has_vulnerable and aqi > 100:
        summary_parts.append(
            f"With children or elderly family members at home, keeping morning windows sealed is highly recommended."
        )
    elif aqi <= 50:
        summary_parts.append("Atmospheric dispersion is favorable—ideal for outdoor activities and natural room airing.")
    else:
        summary_parts.append("Review the tailored action checklist below to minimize exposure during your daily routine.")

    summary = " ".join(summary_parts)

    status_map = {
        "Good": "good",
        "Moderate": "moderate",
        "Unhealthy for Sensitive Groups": "sensitive",
        "Unhealthy": "unhealthy",
        "Very Unhealthy": "unhealthy",
        "Hazardous": "hazardous",
    }
    overall_status = status_map.get(category, "moderate")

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
        generated_at=datetime.now(timezone.utc).isoformat(),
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
