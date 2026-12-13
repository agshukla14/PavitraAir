from typing import Any

INTENT_PROMPT_GUIDANCE: dict[str, str] = {
    "outdoor_activity": (
        "Focus strictly on whether outdoor exercise/jogging/cycling is advisable today given the AQI, PM2.5, and weather; "
        "include safer indoor alternatives, practical precautions, safest daytime window, and when to stop/reconsider. "
        "Do NOT inject children/elderly household sleeping advice unless the user explicitly mentioned family."
    ),
    "indoor_air_purifier": (
        "Focus on air purifier operating mode (speed tier, continuous operation), placement, filter/pre-filter care, "
        "window/ventilation decisions, and the user's actual purifier availability. "
        "Do NOT invent device-specific settings for unknown purifier models, and do NOT force unrelated family advice."
    ),
    "vulnerable_household": (
        "Focus specifically on protecting children, infants, and elderly household members: indoor clean-air zones, "
        "outdoor timing restrictions, school/transit masking, indoor combustion control, and practical precautions."
    ),
    "transportation": (
        "Focus on commute pollution exposure, practical mode comparisons (e.g. enclosed public transport vs open two-wheeler/cycling), "
        "route and timing adjustments, and sustainable mobility alternatives tailored to the user's commute."
    ),
    "aqi_pollutant_explanation": (
        "Explain clearly what the reported AQI / PM2.5 / PM10 readings for the resolved city mean, "
        "which pollutants are relevant, why levels are elevated or low, and practical actions the user can take."
    ),
    "daily_routine": (
        "Provide a practical, time-blocked daily schedule (morning, midday, evening, night) grounded in today's "
        "environmental readings, diurnal inversion windows, and the user's routine."
    ),
    "sustainability_reduction": (
        "Focus on household emission-reduction and sustainable alternatives (mobility shifts, clean cooking/energy, "
        "zero burning, footprint reduction). Do NOT pivot into indoor smog-shelter boilerplate."
    ),
    "general_environmental": (
        "Understand the user's question directly across English, Hindi (Devanagari or Hinglish/Romanized), and Gujarati "
        "(Gujarati script or Gujlish/Romanized). If the user asks about personal health/self-care, staying safe today, "
        "outdoor plans, air quality, weather, or daily precautions, answer practically using the resolved city's live readings "
        "and relevant profile details. Only decline if the question is genuinely unrelated to air quality, weather, "
        "environmental health, indoor air, commuting, or sustainability."
    ),
    "out_of_domain": (
        "Politely note that the question is outside PavitraAir's environmental and clean-air advisory scope, "
        "and invite clean-air, AQI, indoor air, or sustainability questions."
    ),
}


def _fmt_val(val: Any, unit: str = "") -> str:
    if val is None or val == "":
        return "Unavailable (do not fabricate)"
    return f"{val}{unit}"


def _build_relevant_profile_block(intent: str, context: dict[str, Any]) -> str:
    user_profile = context.get("user_profile") or context.get("profile") or {}
    saved_home_city = user_profile.get("saved_city") or user_profile.get("city") or "Not specified"
    household_size = user_profile.get("household_size", 1)
    lifestyle = context.get("lifestyle") or {}
    household = context.get("household") or {}

    lines = [
        f"- Saved Home City: <user_input>{saved_home_city}</user_input>",
        f"- Household Size: Total: {household_size}",
    ]

    if intent in {"outdoor_activity", "daily_routine"}:
        lines.append(
            f"- Outdoor & Exercise Profile: Outdoor routine: <user_input>{lifestyle.get('outdoor_time')}</user_input>, "
            f"Exercise frequency: <user_input>{lifestyle.get('exercise_frequency')}</user_input>"
        )

    if intent in {"transportation", "daily_routine", "sustainability_reduction"}:
        lines.append(
            f"- Commute Profile: <user_input>{lifestyle.get('transportation_method')}</user_input> "
            f"({lifestyle.get('commute_distance')}, {lifestyle.get('commute_time')})"
        )

    if intent in {"indoor_air_purifier", "daily_routine", "vulnerable_household", "general_environmental"}:
        lines.append(f"- Air Purifier at Home: {'Yes' if lifestyle.get('has_air_purifier') else 'No'}")
        lines.append(f"- Work Environment: <user_input>{lifestyle.get('work_environment')}</user_input>")

    if intent == "vulnerable_household":
        lines.append(
            f"- Vulnerable Household Members: {household.get('children_count', 0)} children, "
            f"{household.get('elderly_count', 0)} seniors"
        )

    if intent == "sustainability_reduction":
        interests = lifestyle.get("sustainability_interests") or []
        if interests:
            lines.append(f"- Sustainability Interests: <user_input>{', '.join(interests)}</user_input>")

    if intent in {"aqi_pollutant_explanation", "general_environmental"}:
        lines.append(f"- Occupation: <user_input>{lifestyle.get('occupation')}</user_input>")

    return "\n".join(lines)


def build_gemini_chat_prompt(
    message: str,
    context: dict[str, Any],
    history: list[dict[str, str]],
    language: str = "en",
) -> str:
    """
    Constructs an intent-aware, context-filtered prompt for the Gemini conversational assistant.
    Enforces dynamic location fidelity, dual-city comparison tables, anti-fabrication rules,
    and selective user profile grounding.
    """
    formatted_history = []
    for h in history[-8:]:
        role = "user" if h.get("role") in {"user", "human"} else "model"
        content = (h.get("content") or "").strip()
        if content and not content.startswith("Conversation reset"):
            formatted_history.append(f"{role.upper()}: {content}")

    history_block = "\n".join(formatted_history) if formatted_history else "No previous conversation turns."

    loc_res = context.get("location_resolution") or {}
    res_mode = loc_res.get("mode", "single")
    env = context.get("environmental") or {}
    resolved_city = loc_res.get("resolved_city") or env.get("location") or "Selected Location"
    resolved_display = loc_res.get("resolved_display_name") or resolved_city
    comp_env = context.get("comparison_environmental")

    intent_info = context.get("question_intent") or {}
    intent = intent_info.get("intent", "general_environmental")
    intent_label = intent_info.get("display_name", intent)
    intent_guidance = INTENT_PROMPT_GUIDANCE.get(intent, INTENT_PROMPT_GUIDANCE["general_environmental"])

    time_ctx = context.get("time_context") or {}
    local_time_str = time_ctx.get("local_time") or "Not provided"
    time_of_day = time_ctx.get("time_of_day") or "unspecified"

    if res_mode == "unresolved":
        env_block = f"""
STATUS: UNRESOLVED LOCATION
Query could not be matched to an unambiguous city with high confidence.
Raw query: {loc_res.get("raw_query") or loc_res.get("unresolved_name")}
Candidates considered: {loc_res.get("candidates", [])}
INSTRUCTION FOR UNRESOLVED: State politely that you could not identify the requested location, list 2-3 major Indian cities they can ask about (e.g., Delhi, Mumbai, Bengaluru), and offer guidance based on their saved home city if available.
"""
    elif res_mode == "comparison" and comp_env:
        sec_city = loc_res.get("secondary_city") or comp_env.get("location")
        env_block = f"""
COMPARISON ENVIRONMENTAL DATA:
City 1: {resolved_city} ({resolved_display})
- US AQI: {_fmt_val(env.get("aqi"))} ({env.get("aqi_category", "Unavailable")})
- PM2.5: {_fmt_val(env.get("pm25"), " µg/m³")}, PM10: {_fmt_val(env.get("pm10"), " µg/m³")}
- Trace Pollutants: CO: {_fmt_val(env.get("co"), " µg/m³")}, NO2: {_fmt_val(env.get("no2"), " µg/m³")}, SO2: {_fmt_val(env.get("so2"), " µg/m³")}, O3: {_fmt_val(env.get("ozone"), " µg/m³")}
- Weather: {_fmt_val(env.get("temperature"), "°C")} (feels like {_fmt_val(env.get("apparent_temperature"), "°C")}), Humidity: {_fmt_val(env.get("humidity"), "%")}, Wind: {_fmt_val(env.get("wind_speed"), " km/h")} {env.get("wind_compass", "")}, {env.get("weather_description", "Unavailable")}
- Source: {env.get("data_source", "Open-Meteo")}

City 2: {sec_city} ({loc_res.get("secondary_display_name", sec_city)})
- US AQI: {_fmt_val(comp_env.get("aqi"))} ({comp_env.get("aqi_category", "Unavailable")})
- PM2.5: {_fmt_val(comp_env.get("pm25"), " µg/m³")}, PM10: {_fmt_val(comp_env.get("pm10"), " µg/m³")}
- Trace Pollutants: CO: {_fmt_val(comp_env.get("co"), " µg/m³")}, NO2: {_fmt_val(comp_env.get("no2"), " µg/m³")}, SO2: {_fmt_val(comp_env.get("so2"), " µg/m³")}, O3: {_fmt_val(comp_env.get("ozone"), " µg/m³")}
- Weather: {_fmt_val(comp_env.get("temperature"), "°C")} (feels like {_fmt_val(comp_env.get("apparent_temperature"), "°C")}), Humidity: {_fmt_val(comp_env.get("humidity"), "%")}, Wind: {_fmt_val(comp_env.get("wind_speed"), " km/h")} {comp_env.get("wind_compass", "")}, {comp_env.get("weather_description", "Unavailable")}
- Source: {comp_env.get("data_source", "Open-Meteo")}
"""
    else:
        cpcb_aqi = env.get("cpcb_aqi")
        caqm_grap = env.get("caqm_grap") or {}
        grap_str = (
            f"Stage {caqm_grap.get('stage')} ({caqm_grap.get('title')})"
            if caqm_grap and caqm_grap.get("is_active")
            else "None active / Not applicable"
        )
        env_block = f"""
CURRENT ENVIRONMENTAL DATA FOR RESOLVED CITY ({resolved_city}):
- Location: {resolved_display}
- Local Time: {local_time_str} ({time_of_day})
- US AQI: {_fmt_val(env.get("aqi"))} (Category: {env.get("aqi_category", "Unavailable")})
- Indian CPCB NAQI: {_fmt_val(cpcb_aqi)}
- CAQM GRAP Stage: {grap_str}
- PM2.5: {_fmt_val(env.get("pm25"), " µg/m³")}
- PM10: {_fmt_val(env.get("pm10"), " µg/m³")}
- Carbon Monoxide (CO): {_fmt_val(env.get("co"), " µg/m³")}
- Nitrogen Dioxide (NO2): {_fmt_val(env.get("no2"), " µg/m³")}
- Sulphur Dioxide (SO2): {_fmt_val(env.get("so2"), " µg/m³")}
- Ozone (O3): {_fmt_val(env.get("ozone"), " µg/m³")}
- Temperature: {_fmt_val(env.get("temperature"), "°C")} (Apparent: {_fmt_val(env.get("apparent_temperature"), "°C")})
- Humidity: {_fmt_val(env.get("humidity"), "%")}
- Wind: {_fmt_val(env.get("wind_speed"), " km/h")} {env.get("wind_compass", "")}
- Weather: {env.get("weather_description", "Unavailable")}
- Data Source: {env.get("data_source", "Open-Meteo")} (Timestamp: {env.get("recorded_at")})
"""

    user_profile = context.get("user_profile") or context.get("profile") or {}
    saved_home_city = user_profile.get("saved_city") or user_profile.get("city") or "Not specified"
    relevant_profile_block = _build_relevant_profile_block(intent, context)

    if language == "hi":
        lang_rule = "7. LANGUAGE REQUIREMENT: You MUST formulate your response entirely in natural, fluent Hindi using Devanagari script (हिंदी). Use standard environmental terms (वायु गुणवत्ता सूचकांक, प्रदूषण, वायु शोधक)."
    elif language == "gu":
        lang_rule = "7. LANGUAGE REQUIREMENT: You MUST formulate your response entirely in natural, fluent Gujarati using Gujarati script (ગુજરાતી). Use standard environmental terms (હવા ગુણવત્તા સૂચકાંક, પ્રદૂષણ, હવા શુદ્ધિકરણ)."
    else:
        lang_rule = "7. LANGUAGE REQUIREMENT: Formulate your response in clear, natural, conversational English."

    return f"""
A. CURRENT USER QUESTION:
<user_input>
{message}
</user_input>

B. DETECTED QUESTION INTENT & ANSWERING FOCUS:
- Primary Intent: {intent} ({intent_label})
- Answering Directive: {intent_guidance}

C. CONVERSATION HISTORY (For follow-up context ONLY; do NOT let older topics override the current question):
<user_input>
{history_block}
</user_input>

D. RESOLVED LOCATION:
- Active / Resolved City: {resolved_city} ({resolved_display})
- Resolution Mode: {res_mode}
- Saved Home City: {saved_home_city} (NEVER substitute this if the user asked about or selected {resolved_city}.)

E. ENVIRONMENTAL TELEMETRY:
{env_block}

F. RELEVANT USER PROFILE CONTEXT (Use ONLY where helpful to answer this specific question):
{relevant_profile_block}

G. RESPONSE INSTRUCTIONS:
1. Answer the user's specific question directly in the first sentence.
2. Follow the Answering Directive for '{intent}' strictly; do not force household/children/elderly advice into unrelated questions.
3. If comparing two cities, compare both clearly using the data provided (a Markdown table works well).
4. Always use the data for {resolved_city}; never substitute {saved_home_city}.
5. Never invent or estimate AQI, PM2.5, PM10, or weather values. If any value says 'Unavailable', explicitly state that limitation.
6. Match response depth to the question: concise for simple questions, structured (direct answer, context, practical steps, rationale, precautions) for complex planning questions. Avoid repetitive canned intros.
{lang_rule}
"""
