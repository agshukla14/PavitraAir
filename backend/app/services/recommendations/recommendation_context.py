import json
import logging
from datetime import UTC, datetime, timedelta, timezone
from typing import Any

from app.models.user import User
from app.services.air import (
    AirQualityService,
    LocationResolutionResult,
    LocationResolver,
    ResolvedLocation,
    WeatherService,
)

logger = logging.getLogger("pavitraair.context")


async def _fetch_city_environmental_data(loc: ResolvedLocation) -> dict[str, Any]:
    """
    Retrieves full environmental data (AQI, pollutants, meteorology) for a resolved location.
    """
    aq_data = None
    weather_data = None

    try:
        aq_data = await AirQualityService.get_current_air_quality(
            latitude=loc.latitude,
            longitude=loc.longitude,
            location_name=loc.name,
        )
    except Exception as e:
        logger.warning(f"Could not retrieve live AQ for {loc.name}: {e}")
        aq_data = {
            "location": loc.name,
            "latitude": loc.latitude,
            "longitude": loc.longitude,
            "aqi": None,
            "aqi_system": "US AQI",
            "category": "Data Unavailable",
            "pm25": None,
            "pm10": None,
            "co": None,
            "no2": None,
            "so2": None,
            "ozone": None,
            "data_source": "Open-Meteo Air Quality Model",
            "recorded_at": datetime.now(UTC).isoformat(),
        }

    try:
        weather_data = await WeatherService.get_current_weather(
            latitude=loc.latitude,
            longitude=loc.longitude,
        )
    except Exception as e:
        logger.warning(f"Could not retrieve live weather for {loc.name}: {e}")
        weather_data = {
            "temperature": None,
            "apparent_temperature": None,
            "humidity": None,
            "wind_speed": None,
            "wind_direction": None,
            "wind_compass": "N/A",
            "weather_description": "Unknown",
        }

    return {
        "location": loc.name,
        "display_name": loc.display_name,
        "latitude": loc.latitude,
        "longitude": loc.longitude,
        "state": loc.state,
        "country": loc.country,
        "aqi": aq_data.get("aqi"),
        "aqi_category": aq_data.get("category", "Data Unavailable" if aq_data.get("aqi") is None else "Moderate"),
        "aqi_system": aq_data.get("aqi_system", "US AQI"),
        "cpcb_aqi": aq_data.get("cpcb_aqi"),
        "cpcb_meta": aq_data.get("cpcb_meta"),
        "caqm_grap": aq_data.get("caqm_grap"),
        "diurnal_windows": aq_data.get("diurnal_windows"),
        "pm25": aq_data.get("pm25"),
        "pm10": aq_data.get("pm10"),
        "co": aq_data.get("co"),
        "no2": aq_data.get("no2"),
        "so2": aq_data.get("so2"),
        "ozone": aq_data.get("ozone"),
        "temperature": weather_data.get("temperature"),
        "apparent_temperature": weather_data.get("apparent_temperature"),
        "humidity": weather_data.get("humidity"),
        "wind_speed": weather_data.get("wind_speed"),
        "wind_direction": weather_data.get("wind_direction"),
        "wind_compass": weather_data.get("wind_compass", "N/A"),
        "weather_description": weather_data.get("weather_description", "Unknown"),
        "data_available": bool(aq_data.get("aqi") is not None or aq_data.get("pm25") is not None),
        "weather_available": bool(
            weather_data.get("temperature") is not None or weather_data.get("wind_speed") is not None
        ),
        "data_source": aq_data.get("data_source", "Open-Meteo Air Quality API (CC BY 4.0)"),
        "recorded_at": aq_data.get("recorded_at", datetime.now(UTC).isoformat()),
        "hourly_forecast": aq_data.get("hourly_forecast", []),
    }


def _parse_json_list(raw_val: str | None) -> list[str]:
    if not raw_val:
        return []
    try:
        parsed = json.loads(raw_val)
        return parsed if isinstance(parsed, list) else []
    except Exception:
        return [item.strip() for item in raw_val.split(",") if item.strip()]


def _extract_user_context(user: User) -> tuple[str, int, dict[str, Any], dict[str, Any]]:
    """Extracts shared household and lifestyle context dicts without duplicating logic."""
    profile = user.profile
    household = user.household
    children_count = (household.children_count or 0) if household else 0
    teenagers_count = (household.teenagers_count or 0) if household else 0
    adults_count = (household.adults_count or 1) if household else 1
    elderly_count = (household.elderly_count or 0) if household else 0
    household_size = (
        profile.household_size
        if (profile and profile.household_size)
        else (children_count + teenagers_count + adults_count + elderly_count)
    )

    lifestyle = user.lifestyle
    household_dict = {
        "children_count": children_count,
        "teenagers_count": teenagers_count,
        "adults_count": adults_count,
        "elderly_count": elderly_count,
        "has_vulnerable_members": bool(children_count > 0 or elderly_count > 0),
    }
    lifestyle_dict = {
        "occupation": lifestyle.occupation if lifestyle else "Working professional",
        "transportation_method": lifestyle.transportation_method if lifestyle else "Car",
        "commute_distance": lifestyle.commute_distance if lifestyle else "5–10 km",
        "commute_time": lifestyle.commute_time if lifestyle else "Morning rush (7–10 AM)",
        "outdoor_time": lifestyle.outdoor_time if lifestyle else "1–2 hours",
        "exercise_frequency": lifestyle.exercise_frequency if lifestyle else "3–5 days/week",
        "work_environment": lifestyle.work_environment if lifestyle else "Indoor",
        "has_air_purifier": bool(lifestyle.has_air_purifier) if lifestyle else False,
        "sustainability_interests": _parse_json_list(lifestyle.sustainability_interests if lifestyle else None),
        "environmental_concerns": _parse_json_list(lifestyle.environmental_concerns if lifestyle else None),
    }
    first_name = user.full_name.split()[0] if user.full_name else "User"
    return first_name, household_size, household_dict, lifestyle_dict


async def collect_chat_context(
    user: User,
    message: str,
    history: list[dict[str, str]] | None = None,
    fallback_location: str | None = None,
    fallback_latitude: float | None = None,
    fallback_longitude: float | None = None,
) -> dict[str, Any]:
    """
    Intelligent context aggregator for the conversational Air Quality Assistant.
    Enforces dynamic location resolution:
    - Resolves location mentioned in the user message.
    - If user asks to compare two cities, resolves and fetches data for BOTH independently.
    - Retains previously established city from conversational history for follow-ups.
    - Falls back to saved user profile city ONLY when no specific location is mentioned.
    - NEVER silently substitutes the profile city when an unknown or different city is asked.
    """
    profile = user.profile
    saved_profile_loc_dict = (
        {
            "city": profile.city,
            "state": profile.state,
            "latitude": profile.latitude,
            "longitude": profile.longitude,
        }
        if profile and profile.city
        else None
    )

    # Respect the dashboard's currently selected location/coordinates when provided
    selected_loc_dict = None
    if fallback_location or (fallback_latitude is not None and fallback_longitude is not None):
        same_as_profile = bool(
            profile
            and profile.city
            and fallback_location
            and fallback_location.strip().lower() == profile.city.strip().lower()
        )
        selected_loc_dict = {
            "city": fallback_location or (profile.city if profile else None),
            "state": profile.state if (same_as_profile and profile) else None,
            "latitude": fallback_latitude
            if fallback_latitude is not None
            else (profile.latitude if (same_as_profile and profile) else None),
            "longitude": fallback_longitude
            if fallback_longitude is not None
            else (profile.longitude if (same_as_profile and profile) else None),
        }

    active_profile_loc = selected_loc_dict or saved_profile_loc_dict

    # 1. Resolve Location(s)
    resolution: LocationResolutionResult = await LocationResolver.resolve(
        message=message,
        history=history,
        profile_location=active_profile_loc,
        saved_profile_location=saved_profile_loc_dict,
    )

    # 2. Fetch Environmental Data for Resolved Location(s)
    primary_env = None
    secondary_env = None

    if resolution.mode == "unresolved":
        # Location explicitly requested but could not be geocoded
        primary_env = {
            "location": resolution.unresolved_name or "Unknown Location",
            "latitude": None,
            "longitude": None,
            "aqi": None,
            "aqi_category": "Unresolved",
            "pm25": None,
            "pm10": None,
            "status": "unresolved",
            "error_message": resolution.error_message,
        }
    elif resolution.is_comparison:
        # Comparison query: Fetch data for both cities independently
        primary_env = await _fetch_city_environmental_data(resolution.primary)
        secondary_env = await _fetch_city_environmental_data(resolution.secondary)
    elif resolution.primary:
        # Single resolved city (explicit, history, or profile)
        primary_env = await _fetch_city_environmental_data(resolution.primary)

    # 3. Extract User Demographics & Lifestyle
    first_name, household_size, household_dict, lifestyle_dict = _extract_user_context(user)
    ist_tz = timezone(timedelta(hours=5, minutes=30))
    now_ist = datetime.now(ist_tz)
    hour_ist = now_ist.hour
    if 5 <= hour_ist < 11:
        time_of_day = "morning"
    elif 11 <= hour_ist < 16:
        time_of_day = "midday"
    elif 16 <= hour_ist < 20:
        time_of_day = "evening"
    else:
        time_of_day = "night"

    saved_city_val = profile.city if profile and profile.city else (fallback_location or "Not specified")
    saved_state_val = profile.state if profile and profile.state else ""
    saved_country_val = profile.country if profile and profile.country else "India"
    profile_payload = {
        "saved_city": saved_city_val,
        "city": saved_city_val,
        "state": saved_state_val,
        "country": saved_country_val,
        "latitude": profile.latitude if profile else None,
        "longitude": profile.longitude if profile else None,
        "age_group": profile.age_group if profile else "18–35",
        "household_size": household_size,
        "onboarding_completed": bool(profile.onboarding_completed) if profile else False,
    }

    return {
        "first_name": first_name,
        "time_context": {
            "local_time": now_ist.strftime("%I:%M %p IST"),
            "hour": hour_ist,
            "time_of_day": time_of_day,
            "date": now_ist.strftime("%Y-%m-%d"),
        },
        "location_resolution": {
            "mode": resolution.mode,
            "resolved_city": resolution.primary.name if resolution.primary else None,
            "resolved_display_name": resolution.primary.display_name if resolution.primary else None,
            "secondary_city": resolution.secondary.name if resolution.secondary else None,
            "secondary_display_name": resolution.secondary.display_name if resolution.secondary else None,
            "source": resolution.primary.source if resolution.primary else "unresolved",
            "unresolved_name": resolution.unresolved_name,
            "error_message": resolution.error_message,
        },
        "user_profile": dict(profile_payload),
        "profile": dict(profile_payload),
        "household": household_dict,
        "lifestyle": lifestyle_dict,
        "environmental": primary_env,
        "comparison_environmental": secondary_env,
    }


async def collect_recommendation_context(
    user: User,
    latitude: float | None = None,
    longitude: float | None = None,
    location_name: str | None = None,
) -> dict[str, Any]:
    """
    Context aggregator for personalized recommendation cards (Dashboard).
    Uses the user's selected dashboard location or profile coordinates.
    """
    profile = user.profile
    lat = latitude if latitude is not None else (profile.latitude if profile else None)
    lon = longitude if longitude is not None else (profile.longitude if profile else None)
    loc_name = location_name or (profile.city if profile and profile.city else "Ahmedabad")

    if lat is None or lon is None:
        lat = 23.0225
        lon = 72.5714
        loc_name = loc_name or "Ahmedabad"

    loc = ResolvedLocation(
        name=loc_name,
        display_name=f"{loc_name}, India",
        latitude=lat,
        longitude=lon,
        source="dashboard",
    )

    env_data = await _fetch_city_environmental_data(loc)
    first_name, household_size, household_dict, lifestyle_dict = _extract_user_context(user)
    profile_payload = {
        "saved_city": profile.city if profile and profile.city else loc_name,
        "city": profile.city if profile and profile.city else loc_name,
        "state": profile.state if profile else "",
        "country": profile.country if profile else "India",
        "latitude": lat,
        "longitude": lon,
        "age_group": profile.age_group if profile else "18–35",
        "household_size": household_size,
        "onboarding_completed": bool(profile.onboarding_completed) if profile else False,
    }

    return {
        "first_name": first_name,
        "profile": dict(profile_payload),
        "user_profile": dict(profile_payload),
        "household": household_dict,
        "lifestyle": lifestyle_dict,
        "environmental": env_data,
    }
