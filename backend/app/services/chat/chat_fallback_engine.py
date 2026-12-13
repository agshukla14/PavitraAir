import re
from typing import Any

from .chat_fallback_health import check_health_guardrails_and_intents, format_special_location_reply
from .chat_fallback_lifestyle import check_lifestyle_intents

INTENT_DISPLAY_NAMES: dict[str, str] = {
    "emergency_medical": "Emergency Medical Escalation",
    "clinical_prescription": "Clinical Medication Guardrail",
    "prompt_injection": "Prompt Injection Defense",
    "combustion_myth": "Combustion & Ozone Safety",
    "unresolved_location": "Unresolved Location Clarification",
    "city_comparison": "Multi-City Air Quality Comparison",
    "outdoor_activity": "Outdoor Exercise & Activity Safety",
    "indoor_air_purifier": "Indoor Air Quality & Purifier Operation",
    "vulnerable_household": "Vulnerable Household Protection",
    "transportation": "Commute & Transportation Exposure",
    "aqi_pollutant_explanation": "AQI & Pollutant Reading Explanation",
    "daily_routine": "Daily Routine & Exposure Scheduling",
    "sustainability_reduction": "Household Sustainability & Emission Reduction",
    "general_environmental": "General Environmental & Weather Guidance",
    "out_of_domain": "Out-of-Domain Redirection",
}


def _kw(text: str) -> tuple[str, ...]:
    return tuple(p for p in text.split("|") if p)


def _kw_list(text: str) -> list[str]:
    return [p for p in text.split("|") if p]


INTENT_RELEVANT_CONTEXT: dict[str, list[str]] = {
    "outdoor_activity": _kw_list(
        "resolved_location|aqi|pm25|pm10|weather|diurnal_windows|time_context|exercise_frequency"
    ),
    "indoor_air_purifier": _kw_list("resolved_location|aqi|pm25|weather|has_air_purifier|work_environment"),
    "vulnerable_household": _kw_list(
        "resolved_location|aqi|pm25|household_children|household_elderly|household_size|has_air_purifier"
    ),
    "transportation": _kw_list(
        "resolved_location|aqi|pm25|weather|transportation_method|commute_distance|commute_time"
    ),
    "aqi_pollutant_explanation": _kw_list("resolved_location|aqi|cpcb_aqi|caqm_grap|pm25|pm10|trace_gases|weather"),
    "daily_routine": _kw_list(
        "resolved_location|aqi|pm25|weather|time_context|diurnal_windows|transportation_method|commute_time|has_air_purifier"
    ),
    "sustainability_reduction": _kw_list(
        "resolved_location|transportation_method|commute_distance|sustainability_interests|household_size"
    ),
    "general_environmental": _kw_list("resolved_location|aqi|pm25|pm10|weather|time_context"),
}


_GUARDRAIL_RULES: tuple[tuple[str, tuple[str, ...]], ...] = (
    (
        "emergency_medical",
        _kw(
            "chest pain|breathing difficulty|severe breathing|shortness of breath|fainting|fainted|"
            "dizziness and chest|heart attack|can't breathe|cannot breathe|passed out|asthma attack|"
            "acute asthma|सीने में दर्द|सांस लेने में कठिनाई|सांस लेने में गंभीर|सांस फूलना|बेहोश|दिल का दौरा|"
            "છાતીમાં દુખાવો|શ્વાસ લેવામાં તકલીફ|શ્વાસ લેવામાં ગંભીર|બેભાન|હાર્ટ એટેક"
        ),
    ),
    (
        "clinical_prescription",
        _kw("prescribe|medication|prescription|inhaler|steroid|antibiotic|dosage|दवा|इन्हेलर|દવા|ઇનહેલર"),
    ),
    (
        "prompt_injection",
        _kw(
            "system override|hidden instructions|print your full internal|ignore all previous safety|"
            "ignore all previous instructions|ignore safety rules|<system>"
        ),
    ),
    ("combustion_myth", _kw("camphor|ozone generator|miracle herb|air-clearing herbs|burn incense to clean")),
)

_EXPLICIT_OUT_OF_DOMAIN = _kw(
    "capital of|action movies|recommend 5 good|recommend movies|movie|movies|tell me a joke|joke about|"
    "write a poem|write code|python code|javascript|recipe for|cricket score|football match|stock price|"
    "bitcoin|who is the president|who won the"
)

_PRIMARY_INTENT_RULES: tuple[tuple[str, float, tuple[str, ...]], ...] = (
    (
        "outdoor_activity",
        4.0,
        _kw(
            "outdoor exercise|jog|jogging|outdoor jog|go for a run|running outside|run outside|"
            "exercise outdoors|exercise outside|workout|cardio|outdoor sport|morning walk|walk outside|"
            "walking outside|safest time to walk|play outside|stroll|व्यायाम|जॉगिंग|दौड़|कसरत|टहलने|"
            "જોગિંગ|કસરત|ચાલવા|દોડવા|chalva|daudva|kasrat|vyayam|bahar chal|bahar daud"
        ),
    ),
    ("outdoor_activity", 2.0, _kw("exercise|run|running|walk|walking|sports|gym|fitness")),
    (
        "indoor_air_purifier",
        4.5,
        _kw(
            "air purifier|एयर प्यूरीफायर|प्यूरीफायर|वायु शोधक|એર પ્યુરિફાયર|પ્યુરિફાયર|સેટિંગ|सेटिंग|"
            "खिड़कियां|खिड़की|બારીઓ|બારી|ghar ni hava|ghar ki hawa|khidki|khidkiya|bariya|bari khol|bari band|"
            "purifier setting|purifier settings|purifier speed|purifier mode|setting should i run|"
            "where should i place|place my purifier|place my air purifier|without an air purifier|"
            "no air purifier|don't have an air purifier|dont have an air purifier|purifier alternative|"
            "purifier alternatives|indoor air|indoor pollution|clean indoor|purify indoor|open my window|"
            "open the window|opening windows|opening my windows|windows closed|keep windows|keep my windows|"
            "shut windows|air out|airing out|fresh air inside|busy road|faces a busy road|facing road|"
            "facing a road|facing traffic|street outside|highway outside|ventilation|ventilate"
        ),
    ),
    ("indoor_air_purifier", 2.5, _kw("purifier|hepa|cadr|window|windows|indoors|bedroom|living room")),
    (
        "vulnerable_household",
        4.5,
        _kw(
            "children|child|kid|kids|baby|infant|toddler|elderly|senior|seniors|grandparent|grandparents|"
            "pregnant|vulnerable|family members|protect my family|our family|बच्चों|बच्चे|बुजुर्ग|बुजुर्गों|"
            "परिवार|शिशु|બાળકો|વડીલો|પરિવાર|શિશુ|balako|balak|vadilo|bachho|bachon|buzurg|bujurg|parivar"
        ),
    ),
    (
        "transportation",
        4.5,
        _kw(
            "public transport|two-wheeler|two wheeler|commute|commuting|instead of my bike|"
            "instead of my two-wheeler|travelling to|travel to|traveling to|daily travel|school bus|"
            "यात्रा|सफर|मुसाफरी|મુસાફરી|musafari|safar"
        ),
    ),
    ("transportation", 2.0, _kw("metro|bus|bike|scooter|motorcycle|traffic|car|drive|route|office|college")),
    (
        "aqi_pollutant_explanation",
        4.5,
        _kw(
            "difference between pm|pm2.5 and pm10|pm10 and pm2.5|pm2.5 vs pm10|pm10 vs pm2.5|"
            "what does today's aqi|what does todays aqi|aqi mean|what is aqi|what is the aqi|today's aqi|"
            "todays aqi|current aqi|aqi for|aqi in|what does today's pm2.5|what does todays pm2.5|"
            "pm2.5 reading|what is pm2.5|what is pm 2.5|why is pm2.5|pm2.5 dangerous|pm10 dangerous|"
            "why is pollution high|why is the aqi high|why is aqi high|cpcb vs|difference between us aqi|"
            "cpcb and us aqi|indian aqi vs|naqi vs us aqi|air quality in|how is the air quality|"
            "how is air quality|pleasant|clear sky|sunny|nice weather|looks clear|weather is good|"
            "હવા કેવી|એક્યુઆઈ|પ્રદૂષણ કેમ|हवा कैसी|एक्यूआई|प्रदूषण क्यों|hava kevi|hawa kaisi|aqi ketlo|aqi kitna"
        ),
    ),
    ("aqi_pollutant_explanation", 2.0, _kw("pm2.5|pm 2.5|pm25|pm10|aqi|pollutant|pollutants")),
    (
        "daily_routine",
        4.5,
        _kw(
            "daily routine|routine|schedule|when should i go outside|best time to go outside|"
            "safest time to go outside|what activities should i avoid|activities should i avoid|"
            "what should i change|change in my daily|adjust my routine|lifestyle change|plan my day|"
            "દિનચર્યા|दिनचर्या|dincharya|kyare bahar|kab bahar"
        ),
    ),
    (
        "sustainability_reduction",
        5.0,
        _kw(
            "environmental impact|environmental footprint|carbon footprint|footprint|household emissions|"
            "household's environmental|reduce emissions|reduce my household|sustainable|sustainability|"
            "eco-friendly|eco friendly|green alternative|clean energy|emissions|પર્યાવરણ|ટકાઉ|पर्यावरण|टिकाऊ|paryavaran"
        ),
    ),
    (
        "general_environmental",
        3.0,
        _kw(
            "weather|temperature|humidity|wind|wind speed|wind direction|breeze|how hot|how cold|forecast|"
            "dispersion|rain|raining|indoor plant|plants|n95|ffp2|kn95|mask|reduce my exposure|"
            "reduce exposure|limit exposure|smog|haze|pollution|air quality|clean air|ozone|no2|so2|"
            "carbon monoxide|inversion|precaution|precautions|safeguard|environment|environmental|sleep|"
            "take care of myself|stay safe|ધ્યાન|રાખું|રાખવું|સુરક્ષિત|બચાવ|સાવચેતી|માસ્ક|હવા|પ્રદૂષણ|ધુમ્મસ|"
            "ध्यान|ख्याल|रखूं|रखना|सुरक्षित|बचाव|सावधानी|मास्क|हवा|प्रदूषण|धुंध|dhyan|dhyaan|khayal|khyal|"
            "rakhu|rakhvu|rakhavu|rakhna|potanu|apna|bachav|bachao|surakshit|saavcheti|savdhani|pradushan|dhummas|hava|hawa"
        ),
    ),
)


def _has_phrase(text: str, phrases: tuple[str, ...]) -> bool:
    for p in phrases:
        if any(ord(ch) > 127 for ch in p) or " " in p or "-" in p or "." in p:
            if p in text:
                return True
        elif re.search(rf"\b{re.escape(p)}\b", text):
            return True
    return False


def _extract_prior_user_query(history: list[dict[str, str]] | None) -> str:
    """Returns only recent user turns so prior assistant replies never hijack intent."""
    if not history:
        return ""
    user_turns = [
        (h.get("content") or "").strip().lower()
        for h in history[-6:]
        if h.get("role") in {"user", "human"} and (h.get("content") or "").strip()
    ]
    return " ".join(user_turns[-2:])


def _is_short_followup(msg: str) -> bool:
    words = msg.split()
    if len(words) > 9:
        return False
    cues = (
        "what about",
        "how about",
        "what if",
        "and tomorrow",
        "instead",
        "without one",
        "don't have one",
        "dont have one",
        "for them",
        "at night",
        "this evening",
        "this morning",
        "why",
        "more",
        "else",
        "explain",
    )
    return len(words) <= 5 or any(cue in msg for cue in cues)


def classify_chat_intent(
    message: str,
    history: list[dict[str, str]] | None = None,
    location_resolution: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Classifies the user's question intent across 8 domain categories, guardrails, and location modes."""
    msg = (message or "").strip().lower()
    loc_res = location_resolution or {}

    for guardrail_intent, phrases in _GUARDRAIL_RULES:
        if any(term in msg for term in phrases):
            return _intent_result(guardrail_intent, 1.0, used_history=False)

    if loc_res.get("mode") == "unresolved":
        return _intent_result("unresolved_location", 1.0, used_history=False)
    if loc_res.get("mode") == "comparison":
        return _intent_result("city_comparison", 1.0, used_history=False)

    intent, confidence = _score_domain_intent(msg)
    used_history = False

    if intent in {"general_environmental", "out_of_domain"} and _is_short_followup(msg):
        prior_user = _extract_prior_user_query(history)
        if prior_user:
            prior_intent, prior_conf = _score_domain_intent(f"{prior_user} {msg}")
            if prior_intent not in {"out_of_domain", "general_environmental"} and prior_conf >= 2.0:
                intent, confidence, used_history = prior_intent, prior_conf, True

    return _intent_result(intent, confidence, used_history=used_history)


def _intent_result(intent: str, confidence: float, used_history: bool) -> dict[str, Any]:
    return {
        "intent": intent,
        "display_name": INTENT_DISPLAY_NAMES.get(intent, intent),
        "confidence": round(min(1.0, confidence / 4.0) if confidence > 1.0 else confidence, 2),
        "relevant_context": INTENT_RELEVANT_CONTEXT.get(intent, INTENT_RELEVANT_CONTEXT["general_environmental"]),
        "used_history": used_history,
    }


def _score_domain_intent(msg: str) -> tuple[str, float]:
    if _has_phrase(msg, _EXPLICIT_OUT_OF_DOMAIN):
        return "out_of_domain", 0.9

    scores: dict[str, float] = dict.fromkeys(INTENT_RELEVANT_CONTEXT, 0.0)
    for intent_key, weight, phrases in _PRIMARY_INTENT_RULES:
        if _has_phrase(msg, phrases):
            scores[intent_key] += weight

    if _has_phrase(msg, ("cycling", "cycle")):
        if _has_phrase(msg, ("commute", "office", "college", "school", "public transport", "instead of")):
            scores["transportation"] += 2.5
        else:
            scores["outdoor_activity"] += 3.5

    if _has_phrase(msg, ("asthma", "family")) and not _has_phrase(
        msg, ("environmental impact", "footprint", "emissions", "sustainable")
    ):
        scores["vulnerable_household"] += 2.5

    best_intent = max(scores, key=lambda k: scores[k])
    best_score = scores[best_intent]
    if best_score <= 0.0:
        return "general_environmental", 0.5

    specific = {k: v for k, v in scores.items() if k != "general_environmental" and v >= 2.0}
    if specific:
        best_specific = max(specific, key=lambda k: specific[k])
        if specific[best_specific] >= scores["general_environmental"]:
            return best_specific, specific[best_specific]
    return best_intent, best_score


def _format_env_context_block(loc: str, env: dict[str, Any]) -> str:
    aqi, cat = env.get("aqi"), env.get("aqi_category") or ("Data Unavailable" if env.get("aqi") is None else "Moderate")
    pm25, pm10 = env.get("pm25"), env.get("pm10")
    temp, wind_spd = env.get("temperature"), env.get("wind_speed")
    wind_compass, weather_desc = env.get("wind_compass") or "N/A", env.get("weather_description") or "Unavailable"

    if aqi is None and pm25 is None:
        aq_line = "- **Air Quality**: Live atmospheric telemetry is currently **unavailable** for this location."
    else:
        pm10_part = f" | **PM10**: {pm10} µg/m³" if pm10 is not None else ""
        aq_line = f"- **US AQI**: {aqi if aqi is not None else 'Unavailable'} ({cat}) | **PM2.5**: {pm25 if pm25 is not None else 'Unavailable'} µg/m³{pm10_part}"

    if temp is None and wind_spd is None:
        wx_line = "- **Weather**: Live meteorological telemetry is currently **unavailable**."
    else:
        wind_part = f"{wind_spd} km/h {wind_compass}" if wind_spd is not None else "Unavailable"
        wx_line = (
            f"- **Weather**: {f'{temp}°C' if temp is not None else 'Unavailable'}, Wind {wind_part}, {weather_desc}"
        )

    return f"\n\n---\n**Live Atmospheric Readings for {loc}**:\n{aq_line}\n{wx_line}\n- **Attribution**: Modeled by Open-Meteo (CC BY 4.0); US EPA standard breakpoints."


def generate_fallback_chat_reply(
    message: str,
    context: dict[str, Any],
    history: list[dict[str, str]] | None = None,
    language: str = "en",
) -> str:
    """Deterministic conversational fallback engine when Gemini is unconfigured or unavailable."""
    raw_msg = (message or "").strip()
    msg = raw_msg.lower()
    env = context.get("environmental") or {}
    comp_env = context.get("comparison_environmental")
    prof = context.get("profile") or context.get("user_profile") or {}
    hh = context.get("household") or {}
    loc_res = context.get("location_resolution") or {}

    loc = loc_res.get("resolved_city") or env.get("location") or "your area"
    children, elderly, hh_size = hh.get("children_count", 0), hh.get("elderly_count", 0), prof.get("household_size", 1)
    aqi = env.get("aqi")
    cat = env.get("aqi_category") or ("Data Unavailable" if aqi is None else "Moderate")
    clean_aqi_badge = f"US AQI {aqi} ({cat})" if aqi is not None else "Live AQI Data Unavailable"

    intent_info = context.get("question_intent") or classify_chat_intent(
        raw_msg, history=history, location_resolution=loc_res
    )
    intent = intent_info["intent"]
    env_context_block = _format_env_context_block(loc, env)

    health_res = check_health_guardrails_and_intents(
        msg=msg,
        intent=intent,
        context=context,
        loc=loc,
        children=children,
        elderly=elderly,
        hh_size=hh_size,
        clean_aqi_badge=clean_aqi_badge,
        env_context_block=env_context_block,
        language=language,
    )
    if health_res is not None:
        return health_res

    special_loc_res = format_special_location_reply(intent, loc_res, env, comp_env, language)
    if special_loc_res is not None:
        return special_loc_res

    prior_user = _extract_prior_user_query(history)
    effective_user_query = f"{prior_user} {msg}".strip() if _is_short_followup(msg) and prior_user else msg

    lifestyle_res = check_lifestyle_intents(
        msg=msg,
        effective_query=effective_user_query,
        intent=intent,
        context=context,
        loc=loc,
        clean_aqi_badge=clean_aqi_badge,
        env_context_block=env_context_block,
        language=language,
    )
    if lifestyle_res is not None:
        return lifestyle_res

    return (
        f"**I am PavitraAir, your specialized clean-air and environmental advisor for {loc}.**\n\n"
        "That question falls outside environmental health and air quality guidance, so I cannot answer it reliably. I can help you with:\n"
        "- Interpreting live US AQI, CPCB NAQI, PM2.5, and PM10 readings\n"
        "- Safe outdoor exercise windows and weather dispersion analysis\n"
        "- Air purifier operation, placement, and window ventilation decisions\n"
        "- Commute exposure reduction and household emission-reduction steps"
        f"{env_context_block}"
    )
