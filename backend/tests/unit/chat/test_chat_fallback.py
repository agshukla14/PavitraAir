from app.services.chat.chat_fallback_engine import generate_fallback_chat_reply


def test_chat_fallback_lifestyle_coverage():
    ctx = {
        "user_profile": {"city": "Gurugram", "transportation_method": "Car"},
        "environmental": {"aqi": 80, "pm25": 25.0, "temperature": 22.0, "weather_description": "Clear"},
    }

    # Weather: light wind (< 5 km/h)
    ctx["environmental"]["wind_speed"] = 3.0
    r_light = generate_fallback_chat_reply("what is the weather and breeze?", ctx)
    assert "atmospheric stagnation" in r_light

    # Weather: strong wind (>= 15 km/h)
    ctx["environmental"]["wind_speed"] = 18.0
    r_strong = generate_fallback_chat_reply("how cold and what is the wind?", ctx)
    assert "actively enhance atmospheric dispersion" in r_strong

    # Weather: no wind speed
    ctx["environmental"]["wind_speed"] = None
    r_nowind = generate_fallback_chat_reply("tell me the weather", ctx)
    assert "Atmospheric dispersion is estimated" in r_nowind

    # Open windows when AQI is moderate (<= 100)
    ctx["environmental"]["aqi"] = 70
    r_win = generate_fallback_chat_reply("can I open my windows?", ctx)
    assert "acceptable right now" in r_win

    # Car travel commute guidance
    r_commute = generate_fallback_chat_reply("how should I commute to office?", ctx)
    assert "internal recirculation mode" in r_commute

    # Exercise with AQI <= 100
    r_ex = generate_fallback_chat_reply("can I go for a run or cycling?", ctx)
    assert "light cycling or outdoor exercise is permissible" in r_ex

    # Purifier settings
    ctx["environmental"]["aqi"] = 350
    r_pur_max = generate_fallback_chat_reply("what purifier setting should I choose?", ctx)
    assert "high or maximum speed" in r_pur_max

    ctx["environmental"]["aqi"] = 180
    r_pur_med = generate_fallback_chat_reply("air purifier setting advice", ctx)
    assert "medium to high speed" in r_pur_med

    ctx["environmental"]["aqi"] = 60
    r_pur_low = generate_fallback_chat_reply("air purifier speed recommendation", ctx)
    assert "auto or low-to-medium" in r_pur_low


def test_chat_intent_classification_and_history_non_contamination():
    from app.services.chat.chat_fallback_engine import classify_chat_intent

    # Prior assistant reply mentioning children, elderly, family, and weather must NOT hijack Turn 2
    contaminated_history = [
        {"role": "user", "content": "How do I protect my children and elderly family members from today's smog?"},
        {
            "role": "model",
            "content": (
                "Protecting vulnerable family members (1 child, 1 senior): dedicated clean sleeping sanctuary, "
                "children inhale more air, Weather: 22°C, Wind 4 km/h."
            ),
        },
    ]

    intent_ex = classify_chat_intent(
        "Is it safe for outdoor exercise or jogging today?",
        history=contaminated_history,
    )
    assert intent_ex["intent"] == "outdoor_activity"

    intent_pur = classify_chat_intent(
        "What air purifier settings should I use right now?",
        history=contaminated_history,
    )
    assert intent_pur["intent"] == "indoor_air_purifier"

    intent_sus = classify_chat_intent(
        "How can I reduce my household's environmental impact?",
        history=contaminated_history,
    )
    assert intent_sus["intent"] == "sustainability_reduction"

    intent_trans = classify_chat_intent(
        "Should I use public transport instead of my two-wheeler?",
        history=contaminated_history,
    )
    assert intent_trans["intent"] == "transportation"

    intent_pm = classify_chat_intent(
        "What does today's PM2.5 reading mean?",
        history=contaminated_history,
    )
    assert intent_pm["intent"] == "aqi_pollutant_explanation"


def test_chat_fallback_response_differentiation_nine_scenarios():
    ctx = {
        "location_resolution": {"mode": "single", "resolved_city": "New Delhi"},
        "user_profile": {"saved_city": "Ahmedabad", "city": "Ahmedabad", "household_size": 4},
        "household": {"children_count": 1, "elderly_count": 1, "has_vulnerable_members": True},
        "lifestyle": {
            "transportation_method": "Two-wheeler",
            "commute_distance": "10–20 km",
            "commute_time": "Morning rush (7–10 AM)",
            "has_air_purifier": True,
            "exercise_frequency": "3–5 days/week",
        },
        "environmental": {
            "location": "New Delhi",
            "aqi": 185,
            "aqi_category": "Unhealthy",
            "pm25": 118.0,
            "pm10": 195.0,
            "temperature": 19.0,
            "humidity": 62,
            "wind_speed": 4.5,
            "wind_compass": "NW",
            "weather_description": "Hazy",
        },
    }

    r1 = generate_fallback_chat_reply("Is it safe for outdoor exercise or jogging today?", ctx)
    r2 = generate_fallback_chat_reply("What air purifier settings should I use right now?", ctx)
    r3 = generate_fallback_chat_reply("How do I protect my children and elderly family members from today's smog?", ctx)
    r4 = generate_fallback_chat_reply("Should I use public transport instead of my two-wheeler?", ctx)
    r5 = generate_fallback_chat_reply("What does today's PM2.5 reading mean?", ctx)
    r6 = generate_fallback_chat_reply("Suggest a daily routine based on today's pollution levels.", ctx)
    r7 = generate_fallback_chat_reply("Give me today's AQI for Delhi.", ctx)
    r8 = generate_fallback_chat_reply("How can I reduce my household's environmental impact?", ctx)
    r9 = generate_fallback_chat_reply("Do indoor plants help clean smog?", ctx)

    # Every response must be genuinely distinct
    replies = [r1, r2, r3, r4, r5, r6, r7, r8, r9]
    assert len(set(replies)) == 9

    # Exercise response must focus on exercise, NOT sleeping sanctuary / children
    assert "exercise" in r1.lower() or "jogging" in r1.lower()
    assert "sleeping" not in r1.lower()
    assert "118.0" in r1

    # Purifier response must focus on purifier operation, placement, filters, windows
    assert "medium to high" in r2.lower()
    assert "filter" in r2.lower()
    assert "windows" in r2.lower()
    assert "children" not in r2.lower()

    # Household response focuses on children and elderly
    assert "child" in r3.lower() and "senior" in r3.lower()

    # Transport response focuses on public transport vs two-wheeler
    assert "public transport" in r4.lower() and "two-wheeler" in r4.lower()

    # PM2.5 explanation explains 118.0 ug/m3 and WHO/CPCB benchmarks
    assert "118.0" in r5 and "who" in r5.lower() and "cpcb" in r5.lower()

    # Routine gives time-blocked morning/midday/evening schedule
    assert "morning" in r6.lower() and "midday" in r6.lower() and "evening" in r6.lower()

    # Delhi AQI report uses New Delhi (never Ahmedabad)
    assert "new delhi" in r7.lower() and "185" in r7 and "ahmedabad" not in r7.lower()

    # Sustainability response focuses on emissions & footprint, not sleeping sanctuary
    assert "emissions" in r8.lower() and "sleeping" not in r8.lower()

    # General environmental plant question gives specific plant vs HEPA explanation
    assert "plant" in r9.lower() and "hepa" in r9.lower()


def test_chat_gujarati_and_hindi_native_and_romanized_recognition():
    from app.services.chat.chat_fallback_engine import classify_chat_intent

    # Romanized Gujarati self-care question from screenshot must NOT be out_of_domain
    i_gujlish = classify_chat_intent("Hu maru potanu dhyan kai rite rakhu?")
    assert i_gujlish["intent"] == "general_environmental"

    # Native Gujarati self-care & quick prompts
    assert classify_chat_intent("હું મારું પોતાનું ધ્યાન કેવી રીતે રાખું?")["intent"] == "general_environmental"
    assert classify_chat_intent("શું આજે બહાર કસરત કે જોગિંગ કરવું સુરક્ષિત છે?")["intent"] == "outdoor_activity"
    assert classify_chat_intent("અત્યારે મારે એર પ્યુરિફાયરની કઈ સેટિંગ વાપરવી જોઈએ?")["intent"] == "indoor_air_purifier"
    assert (
        classify_chat_intent("આજના સ્મોગથી મારા બાળકો અને વડીલોનું રક્ષણ કેવી રીતે કરવું?")["intent"] == "vulnerable_household"
    )

    # Romanized Hindi & Native Hindi
    assert classify_chat_intent("Main apna dhyan kaise rakhu?")["intent"] == "general_environmental"
    assert classify_chat_intent("मैं अपना ध्यान कैसे रखूं?")["intent"] == "general_environmental"
    assert classify_chat_intent("क्या आज बाहर व्यायाम या जॉगिंग करना सुरक्षित है?")["intent"] == "outdoor_activity"
    assert (
        classify_chat_intent("मुझे अभी एयर प्यूरीफायर की कौन सी सेटिंग उपयोग करनी चाहिए?")["intent"] == "indoor_air_purifier"
    )
    assert classify_chat_intent("मैं अपने बच्चों और बुजुर्गों को आज के स्मॉग से कैसे बचाऊं?")["intent"] == "vulnerable_household"

    ctx = {
        "location_resolution": {"mode": "single", "resolved_city": "Ahmedabad"},
        "lifestyle": {"transportation_method": "Two-wheeler", "commute_distance": "5–10 km", "has_air_purifier": False},
        "environmental": {
            "location": "Ahmedabad",
            "aqi": 92,
            "aqi_category": "Moderate",
            "pm25": 32.0,
            "temperature": 25.0,
        },
    }
    r_gu = generate_fallback_chat_reply("Hu maru potanu dhyan kai rite rakhu?", ctx, language="gu")
    assert any("\u0a80" <= c <= "\u0aff" for c in r_gu)
    assert "મર્યાદાની બહાર" not in r_gu
    assert "N95" in r_gu

    r_hi = generate_fallback_chat_reply("Main apna dhyan kaise rakhu?", ctx, language="hi")
    assert any("\u0900" <= c <= "\u097f" for c in r_hi)
    assert "N95" in r_hi


def test_chat_fallback_health_and_special_locations():
    from app.services.chat.chat_fallback_health import format_special_location_reply

    base_ctx = {
        "user_profile": {"city": "Delhi", "has_children": True},
        "lifestyle": {"transportation_method": "Metro", "has_air_purifier": True},
        "environmental": {"location": "Delhi", "aqi": None, "pm25": None},
    }

    # PM2.5 unavailable and bracket checks
    assert "currently unavailable" in generate_fallback_chat_reply("What does today's PM2.5 reading mean?", base_ctx)
    assert "currently unavailable" in generate_fallback_chat_reply(
        "What is the difference between PM10 and PM2.5?", base_ctx
    )
    base_ctx["environmental"].update({"aqi": 35, "pm25": 10.0, "aqi_category": "Good", "wind_speed": 4.0})
    assert "Radiative Thermal Inversion" in generate_fallback_chat_reply("Why is pollution high today?", base_ctx)
    assert "WHO 24-hour guideline (15" in generate_fallback_chat_reply("What does PM2.5 mean?", base_ctx)
    assert "Minimal pollution risk".lower() in generate_fallback_chat_reply("What does AQI mean?", base_ctx).lower()

    base_ctx["environmental"].update({"aqi": 80, "pm25": 25.0, "aqi_category": "Moderate"})
    assert "above the WHO 24-hour guideline" in generate_fallback_chat_reply(
        "What does today's PM2.5 reading mean?", base_ctx
    )
    assert "Moderate" in generate_fallback_chat_reply("What does AQI mean?", base_ctx)

    base_ctx["environmental"].update({"aqi": 135, "pm25": 45.0, "aqi_category": "Unhealthy for Sensitive Groups"})
    assert "approaching India's CPCB" in generate_fallback_chat_reply("What does today's PM2.5 reading mean?", base_ctx)

    base_ctx["environmental"].update({"aqi": 250, "pm25": 110.0, "aqi_category": "Very Unhealthy"})
    assert "Very Unhealthy" in generate_fallback_chat_reply("What does AQI mean?", base_ctx)

    base_ctx["environmental"].update({"aqi": 360, "pm25": 210.0, "aqi_category": "Hazardous"})
    assert "Hazardous" in generate_fallback_chat_reply("What does AQI mean?", base_ctx)

    base_ctx["environmental"].update({"aqi": None, "pm25": None})
    assert "currently unavailable" in generate_fallback_chat_reply("What does AQI mean?", base_ctx)

    # Special location formatting (unresolved + comparison branches)
    unresolved = {"mode": "unresolved", "unresolved_name": "Atlantis"}
    assert (
        "not locate" in (format_special_location_reply("unresolved_location", unresolved, {}, None, "en") or "").lower()
    )
    assert "स्थान" in (format_special_location_reply("unresolved_location", unresolved, {}, None, "hi") or "")
    assert "સ્થળ" in (format_special_location_reply("unresolved_location", unresolved, {}, None, "gu") or "")

    comp_loc = {"mode": "comparison", "resolved_city": "Pune", "secondary_city": "Delhi"}
    r_better = format_special_location_reply(
        "city_comparison", comp_loc, {"aqi": 70, "pm25": 20}, {"aqi": 190, "pm25": 95}, "en"
    )
    assert "Pune currently has better air quality" in (r_better or "")

    r_worse = format_special_location_reply(
        "city_comparison", comp_loc, {"aqi": 190, "pm25": 95}, {"aqi": 70, "pm25": 20}, "en"
    )
    assert "Delhi currently has better air quality" in (r_worse or "")

    r_tie = format_special_location_reply(
        "city_comparison", comp_loc, {"aqi": 100, "pm25": 35}, {"aqi": 100, "pm25": 35}, "en"
    )
    assert "identical US AQI" in (r_tie or "")

    r_unavail = format_special_location_reply(
        "city_comparison", comp_loc, {"aqi": None, "pm25": None}, {"aqi": 100, "pm25": 35}, "en"
    )
    assert "Environmental Comparison" in (r_unavail or "")
