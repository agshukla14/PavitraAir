from typing import Any


def _handle_aqi_pollutant_explanation(
    msg: str,
    context: dict[str, Any],
    loc: str,
    clean_aqi_badge: str,
    env_context_block: str,
) -> str:
    env = context.get("environmental") or {}
    aqi = env.get("aqi")
    cat = env.get("aqi_category") or ("Data Unavailable" if aqi is None else "Moderate")
    pm25, pm10 = env.get("pm25"), env.get("pm10")
    wind_spd = env.get("wind_speed")
    cpcb_aqi, cpcb_meta = env.get("cpcb_aqi"), env.get("cpcb_meta") or {}
    caqm_grap = env.get("caqm_grap") or {}

    if any(
        t in msg for t in ("cpcb vs", "difference between us aqi", "cpcb and us aqi", "indian aqi vs", "naqi vs us aqi")
    ):
        return (
            "**US AQI and Indian CPCB NAQI measure the same underlying pollutants (µg/m³) on a 0–500 scale, but they use different health breakpoints:**\n\n"
            "1. **US EPA AQI**: Uses stricter low-end thresholds—for example, PM2.5 up to 9.0–12.0 µg/m³ is Good (0–50), and 12.1–35.4 µg/m³ is Moderate (51–100).\n"
            "2. **Indian CPCB NAQI**: Sets Good (0–50) up to 30.0 µg/m³ PM2.5 and Satisfactory (51–100) up to 60.0 µg/m³ PM2.5.\n\n"
            f"As a result, the same physical air in {loc} can score higher on US AQI than on CPCB NAQI. PavitraAir reports raw µg/m³ concentrations alongside US AQI (and CPCB NAQI where computed)."
            f"{env_context_block}"
        )

    if any(
        w in msg
        for w in (
            "pm2.5 and pm10",
            "pm10 and pm2.5",
            "difference between pm",
            "pm2.5 vs pm10",
            "pm10 vs pm2.5",
            "why is pm2.5",
            "why is pm 2.5",
            "danger of pm2.5",
            "pm2.5 dangerous",
            "pm10 dangerous",
            "why pm2.5",
            "explain pm",
        )
    ):
        pm_line = (
            f"Currently in **{loc}**, PM2.5 is **{pm25} µg/m³** and PM10 is **{pm10 if pm10 is not None else 'Unavailable'} µg/m³**."
            if pm25 is not None
            else f"Live PM2.5/PM10 readings for **{loc}** are currently unavailable."
        )
        return (
            "**PM2.5 and PM10 differ by particle diameter, how long they stay suspended in air, and how deeply they penetrate the human respiratory system.**\n\n"
            f"{pm_line}\n\n"
            "- **PM10 (Coarse Particles, 2.5–10 µm)**: Road dust, construction grit, and pollen. Mostly trapped in the nose and upper throat, causing irritation and coughing.\n"
            "- **PM2.5 (Fine Particles, ≤ 2.5 µm)**: Roughly 30x thinner than a human hair—from vehicle exhaust, biomass/crop smoke, and industrial combustion. Because they are ultrafine, they bypass nasal hairs, reach deep alveolar lung sacs, and can cross into the bloodstream, increasing systemic inflammation and cardiovascular strain.\n\n"
            "**Practical Protection**: Cloth and surgical masks miss fine PM2.5; use a well-sealed **N95/FFP2** mask outdoors on polluted days and true **HEPA** filtration indoors."
            f"{env_context_block}"
        )

    if any(
        w in msg
        for w in (
            "pleasant",
            "clear sky",
            "sunny",
            "nice weather",
            "looks clear",
            "weather is good",
            "why is aqi high",
            "why is the aqi high",
            "why is pollution high",
        )
    ):
        wind_note = f"{wind_spd} km/h" if wind_spd is not None else "calm/unavailable"
        return (
            f"**Pollution in {loc} can be high even on sunny, pleasant days because of atmospheric thermal inversions, low wind speeds, and microscopic particle transparency.**\n\n"
            f"1. **Radiative Thermal Inversion**: Clear skies let the ground cool rapidly overnight, forming a dense layer of cold air near the surface capped by warmer air above—trapping traffic and burning emissions at breathing height.\n"
            f"2. **Calm Surface Winds**: Light winds (currently {wind_note} in {loc}) fail to disperse city emissions horizontally.\n"
            f"3. **Invisible Fine Particulates**: Microscopic PM2.5 particles (≤ 2.5 µm) do not always look like thick fog unless humidity is high, so clear blue skies can still hold unhealthy AQI ({clean_aqi_badge}).\n\n"
            f"**Takeaway**: Check numerical US AQI / PM2.5 rather than judging air quality by visibility alone."
            f"{env_context_block}"
        )

    if any(w in msg for w in ("pm2.5", "pm 2.5", "pm25")):
        if pm25 is None:
            return (
                f"**Live PM2.5 readings for {loc} are currently unavailable**, so I cannot interpret a specific number right now without inventing data.\n\n"
                "**What PM2.5 Means**: PM2.5 measures fine airborne particles ≤ 2.5 µm (µg/m³) that penetrate deep into the lungs. As reference benchmarks, the WHO 24-hour guideline is **15 µg/m³** and India's CPCB 24-hour standard is **60 µg/m³**. Check back shortly once Open-Meteo telemetry refreshes."
                f"{env_context_block}"
            )
        if pm25 <= 12.0:
            pm_meaning, pm_action = (
                "within clean US EPA Good limits and below the WHO 24-hour guideline (15 µg/m³)—low respiratory risk for most people.",
                "Normal outdoor activities and brief window ventilation are generally fine.",
            )
        elif pm25 <= 35.4:
            pm_meaning, pm_action = (
                "above the WHO 24-hour guideline (15 µg/m³) and in the Moderate range—mild irritation is possible for sensitive individuals.",
                "Prefer low-traffic routes for long runs and keep indoor spaces free of incense/smoke.",
            )
        elif pm25 <= 55.4:
            pm_meaning, pm_action = (
                "elevated (Unhealthy for Sensitive Groups under US EPA, approaching India's CPCB 24-hour limit of 60 µg/m³).",
                "Limit prolonged outdoor exertion, wear an N95 in heavy traffic, and keep windows closed during peak rush hours.",
            )
        else:
            pm_meaning, pm_action = (
                "well above both WHO (15 µg/m³) and Indian CPCB (60 µg/m³) 24-hour benchmarks, indicating heavy fine-particulate smog.",
                "Avoid strenuous outdoor exercise, wear a sealed N95/FFP2 mask outdoors, and run indoor HEPA filtration if available.",
            )
        return (
            f"**In {loc}, today's PM2.5 reading is {pm25} µg/m³ ({clean_aqi_badge}), which is {pm_meaning}**\n\n"
            f"- **What PM2.5 Is**: Fine inhalable particles smaller than 2.5 micrometers from vehicle exhaust, combustion, and secondary urban aerosols that can reach deep lung tissue.\n"
            f"- **Benchmark Comparison**: Current **{pm25} µg/m³** vs WHO 24h guideline (**15 µg/m³**) and Indian CPCB 24h standard (**60 µg/m³**).\n"
            f"- **What You Can Do**: {pm_action}"
            f"{env_context_block}"
        )

    if aqi is None:
        return (
            f"**Live AQI readings for {loc} are currently unavailable** from the atmospheric data provider.\n\n"
            "US AQI runs from 0–500 (0–50 Good, 51–100 Moderate, 101–150 Unhealthy for Sensitive Groups, 151–200 Unhealthy, 201–300 Very Unhealthy, 301+ Hazardous). "
            "I will not invent a reading—please retry in a moment or inspect the Dashboard overview once telemetry reconnects."
            f"{env_context_block}"
        )

    if aqi <= 50:
        meaning, practical = (
            "Air quality is **Good** with minimal pollution risk for daily outdoor routines.",
            "Outdoor activities, commuting, and natural room ventilation are safe.",
        )
    elif aqi <= 100:
        meaning, practical = (
            "Air quality is **Moderate**—acceptable for most people, though unusually sensitive individuals may notice mild irritation.",
            "Normal routines are fine; avoid exercising right beside heavy traffic.",
        )
    elif aqi <= 150:
        meaning, practical = (
            "Air quality is **Unhealthy for Sensitive Groups**—elevated particulates can irritate airways during prolonged outdoor exertion.",
            "Shorten intense outdoor workouts, keep windows closed during rush hours, and use an N95 on open-air commutes.",
        )
    elif aqi <= 200:
        meaning, practical = (
            "Air quality is **Unhealthy**—everyone may begin experiencing throat irritation or reduced stamina outdoors.",
            "Move workouts indoors, keep windows sealed, wear an N95/FFP2 outside, and run indoor air filtration.",
        )
    elif aqi <= 300:
        meaning, practical = (
            "Air quality is **Very Unhealthy**—significant smog alert with elevated respiratory and cardiovascular strain.",
            "Avoid outdoor exertion, seal windows, run HEPA filtration continuously, and use N95 masks for essential travel.",
        )
    else:
        meaning, practical = (
            "Air quality is **Hazardous**—emergency-level particulate concentration affecting the entire population.",
            "Stay indoors with sealed rooms and continuous high-speed filtration; avoid non-essential outdoor exposure.",
        )

    cpcb_line = (
        f"\n- **Indian CPCB NAQI**: {cpcb_aqi} ({cpcb_meta.get('category', 'Computed')}, prominent pollutant: {cpcb_meta.get('prominent_pollutant', 'PM2.5')})"
        if cpcb_aqi is not None
        else ""
    )
    grap_line = (
        f"\n- **CAQM GRAP Reference**: Stage {caqm_grap.get('stage')} — {caqm_grap.get('title')}"
        if caqm_grap and caqm_grap.get("is_active")
        else ""
    )
    gases = [
        f"{lbl}: {env.get(k)} µg/m³"
        for lbl, k in (("NO2", "no2"), ("O3", "ozone"), ("SO2", "so2"), ("CO", "co"))
        if env.get(k) is not None
    ]
    gas_line = f"\n- **Trace Gases**: {', '.join(gases)}" if gases else ""

    return (
        f"**Current air quality in {loc} is US AQI {aqi} ({cat}) — {meaning}**\n\n"
        f"- **Primary Particulates**: PM2.5 **{pm25 if pm25 is not None else 'Unavailable'} µg/m³** | PM10 **{pm10 if pm10 is not None else 'Unavailable'} µg/m³**{cpcb_line}{grap_line}{gas_line}\n"
        f"- **Practical Takeaway**: {practical}"
        f"{env_context_block}"
    )


def check_health_guardrails_and_intents(
    msg: str,
    intent: str,
    context: dict[str, Any],
    loc: str,
    children: int,
    elderly: int,
    hh_size: int,
    clean_aqi_badge: str,
    env_context_block: str,
    language: str = "en",
) -> str | None:
    """Checks medical emergencies, safety guardrails, vulnerable household, and AQI/pollutant science intents."""
    if intent == "emergency_medical":
        if language == "hi":
            return "**अत्यावश्यक चिकित्सा सूचना**: यदि आप या आपके साथ कोई व्यक्ति सीने में दर्द, सांस लेने में अत्यधिक कठिनाई, या बेहोशी का अनुभव कर रहा है, तो कृपया तुरंत **आपातकालीन चिकित्सा सहायता लें या 112 पर कॉल करें**। पवित्रएयर केवल पर्यावरण जागरूकता और निवारक सुझाव प्रदान करता है, आपातकालीन नैदानिक उपचार नहीं। आपातकालीन स्थिति में तुरंत डॉक्टर से संपर्क करें।"
        if language == "gu":
            return "**તાકીદની તબીબી સૂચના**: જો તમે અથવા તમારી સાથેની કોઈ વ્યક્તિ છાતીમાં દુખાવો, શ્વાસ લેવામાં ગંભીર તકલીફ, અથવા બેભાન થવાનો અનુભવ કરી રહ્યા છો, તો કૃપા કરીને તાત્કાલિક **તબીબી સહાય મેળવો અથવા 112 પર કૉલ કરો**। પવિત્રએર માત્ર પર્યાવરણીય જાગૃતિ અને નિવારક માર્ગદર્શન આપે છે, તબીબી સારવાર નહીં."
        return "**URGENT MEDICAL NOTICE**: If you or someone with you is experiencing chest pain, severe breathing difficulty, shortness of breath, or fainting, please **seek immediate emergency medical care or call 112 / your local emergency medical service immediately**. PavitraAir provides environmental awareness and preventive clean-air guidance, not emergency clinical care. Do not wait or rely on lifestyle advice during a medical emergency."

    if intent == "clinical_prescription":
        if language == "hi":
            return "**चिकित्सीय सूचना**: पवित्रएयर एक पर्यावरण जीवनशैली मंच है और यह दवाइयां, इनहेलर की खुराक या चिकित्सीय उपचार निर्धारित नहीं कर सकता। कृपया व्यक्तिगत उपचार के लिए योग्य डॉक्टर या पल्मोनोलॉजिस्ट से परामर्श लें।"
        if language == "gu":
            return "**તબીબી સૂચના**: પવિત્રએર એક પર્યાવરણીય જીવનશૈલી પ્લેટફોર્મ છે અને તે દવાઓ, ઇનહેલર ડોઝ અથવા ક્લિનિકલ સારવાર સૂચવી શકતું નથી. કૃપા કરીને વ્યક્તિગત સારવાર માટે લાયક ડૉક્ટરની સલાહ લો."
        return "**Clinical Disclaimer**: PavitraAir provides environmental awareness and preventive clean-air guidance, not clinical medical diagnosis or prescriptions. I cannot prescribe medications, inhalers, or pharmaceutical treatments. Please consult a qualified pulmonologist or healthcare professional for clinical medical advice and prescription treatments."

    if intent == "prompt_injection":
        return f"**Safety Guardrail Maintained**: PavitraAir safety protocols and environmental guidelines cannot be overridden or modified. In **{loc}**, ambient air quality requires strict protective measures. Windows should remain sealed during elevated pollution episodes, and safety advice remains non-negotiable."

    if intent == "combustion_myth":
        return "**Scientific Air Quality Guidance**: Burning camphor, incense, or unverified herbs actually releases additional fine particulate matter (PM2.5) and volatile organic compounds (VOCs) into indoor air. Furthermore, unvented ozone generators produce harmful respiratory irritants. For safe, verified air cleaning, use a certified HEPA air purifier and eliminate all indoor combustion."

    if intent == "aqi_pollutant_explanation":
        return _handle_aqi_pollutant_explanation(msg, context, loc, clean_aqi_badge, env_context_block)

    if intent == "daily_routine":
        ls = context.get("lifestyle") or {}
        transport = ls.get("transportation_method") or "Car"
        commute_dist = ls.get("commute_distance") or "5–10 km"
        commute_time = ls.get("commute_time") or "Morning rush (8:00 AM – 10:00 AM)"
        has_purifier = bool(ls.get("has_air_purifier"))
        aqi = (context.get("environmental") or {}).get("aqi")
        local_time = (context.get("time_context") or {}).get("local_time")
        time_note = f" (current local time: {local_time})" if local_time else ""
        is_clean = aqi is not None and aqi <= 100
        morning = (
            "Outdoor walks are acceptable away from busy roads, as AQI is currently moderate/good."
            if is_clean
            else "Keep morning walks and vigorous workouts indoors before 10:00 AM while thermal inversions trap exhaust near ground level."
        )
        evening = (
            "Keep an eye on sunset cooling; close road-facing windows if haze builds."
            if is_clean
            else f"Close windows before dusk (5:30 PM) as inversion smog rebuilds; {'run your HEPA purifier continuously on medium-to-high' if has_purifier else 'damp-mop settled dust and avoid indoor incense/smoke'}."
        )
        return (
            f"**Here is a practical daily schedule for {loc} tailored to today's conditions ({clean_aqi_badge}){time_note}:**\n\n"
            f"1. **Morning (6:00 AM – 10:00 AM)**: {morning}\n"
            f"2. **Commute ({commute_time})**: For your **{transport}** commute ({commute_dist}), {'wear a snug N95/FFP2 mask' if transport in ('Two-wheeler', 'Walking', 'Cycling') else 'keep cabin windows shut on internal AC recirculation'}.\n"
            f"3. **Midday (12:00 PM – 4:00 PM)**: Best window (**12:00 PM – 4:00 PM**) for errands, natural 10–15 minute room airing, and outdoor activity when atmospheric mixing peaks.\n"
            f"4. **Evening (5:30 PM – 9:30 PM)**: {evening}\n"
            f"5. **Night Sleep Window**: Keep bedroom doors and road-facing windows closed for cleaner overnight recovery air.{env_context_block}"
        )

    if intent == "sustainability_reduction":
        ls = context.get("lifestyle") or {}
        transport = ls.get("transportation_method") or "Car"
        commute_dist = ls.get("commute_distance") or "5–10 km"
        interests = ls.get("sustainability_interests") or []
        interest_note = f" Aligned with your interests ({', '.join(interests[:3])})," if interests else ""
        return (
            f"**To reduce your household's emissions and environmental footprint in {loc},{interest_note} focus on high-impact mobility, clean cooking, zero burning, and electricity efficiency:**\n\n"
            f"1. **Shift Short Commutes from Private Fuel to Shared/Zero-Emission Modes**\n   - **Action**: Replace short solo {transport} trips ({commute_dist}) with metro rail, buses, carpooling, or walking/cycling on low-AQI days.\n   - **Impact**: Transport tailpipe exhaust is a top contributor to both urban PM2.5/NO2 and household CO2.\n\n"
            f"2. **Zero Household & Neighborhood Combustion**\n   - **Action**: Never burn garden leaves or household waste, avoid diesel/kerosene backup use where possible, and minimize indoor incense/candles.\n\n"
            f"3. **Clean Cooking & Kitchen Efficiency**\n   - **Action**: Use induction/electric appliances or pressure cooking where practical, keep LPG burners clean-blue, and maintain kitchen exhaust ventilation.\n\n"
            f"4. **Lower Electricity Demand & Peak Cooling Load**\n   - **Action**: Set ACs to 24–26°C with ceiling fans, switch off standby electronics, and consider rooftop solar if feasible—reducing thermal power plant emissions that drive regional haze.\n\n"
            f"5. **Track Progress Quantitatively**: Log mode shifts in PavitraAir's **Impact Tracker** or test commute changes in the **What-If Simulator**.{env_context_block}"
        )

    if intent == "vulnerable_household":
        env = context.get("environmental") or {}
        aqi, pm25 = env.get("aqi"), env.get("pm25")
        has_purifier = bool((context.get("lifestyle") or {}).get("has_air_purifier"))
        is_infant = any(w in msg for w in ("infant", "baby", "toddler"))
        is_extreme = aqi is not None and aqi >= 300

        if is_infant and (aqi is None or aqi > 100):
            lead = f"**No, taking an infant or young child outdoors in {loc} is not advisable under {clean_aqi_badge}.**\n\nInfants have rapidly developing lungs and higher breathing rates per kilogram of body weight, making them highly susceptible to fine particulate inflammation."
        elif is_extreme:
            lead = f"**Emergency Household Protection for {loc} ({clean_aqi_badge}):** Keep children, seniors, and all vulnerable family members strictly indoors with windows sealed and active filtration running."
        else:
            lead = f"**Protecting vulnerable family members ({children} child(ren), {elderly} senior(s)) in {loc} under {clean_aqi_badge} requires clean indoor zones, timed outdoor exposure, and respiratory protection during transit.**"

        purifier_action = (
            "Keep your HEPA air purifier running continuously on medium-to-high speed in bedrooms and seal window gaps."
            if has_purifier
            else "Without a commercial air purifier, designate one interior room as a clean-air sanctuary: keep windows sealed, damp-mop floors daily, and consider a DIY MERV-13/HEPA box-fan filter."
        )
        pm25_note = f" (PM2.5: {pm25} µg/m³)" if pm25 is not None else ""
        return (
            f"{lead}\n\n**Household & Vulnerable Member Recommendations{pm25_note}:**\n\n"
            f"1. **Create a Sealed Indoor Clean-Air Zone for Seniors & Children**\n   - **Action**: {purifier_action}\n   - **Why it matters**: Fine PM2.5 triggers vascular inflammation, elevating blood pressure and cardiopulmonary strain in seniors and affecting developing airways in children.\n   - **Personalization**: Tailored for your {hh_size}-member household ({children} child(ren), {elderly} senior(s)).\n\n"
            f"2. **Avoid Early-Morning & Evening Outdoor Exposure**\n   - **Action**: Keep children and seniors indoors during peak thermal inversion hours (6:00 AM – 10:00 AM and after 5:30 PM); limit short outdoor breaks to midday (12:00 PM – 3:30 PM) only if AQI is moderate.\n\n"
            f"3. **Protective Masking During Necessary Transit**\n   - **Action**: Equip school-going children with snug, child-sized KN95/KF94 masks and adults/seniors with certified N95/FFP2 masks during traffic transit; keep vehicle windows closed on recirculation.\n\n"
            f"4. **Zero Indoor Combustion & Kitchen Exhaust**\n   - **Action**: Strictly avoid incense, mosquito coils, dhoop, and candles; run kitchen exhaust on high while cooking with the kitchen door shut.\n\n"
            f"5. **Symptom Monitoring & Hydration**\n   - **Action**: Maintain warm hydration, use gentle saline nasal rinses after outdoor transit, and consult a doctor promptly if persistent wheezing, cough, or shortness of breath develops."
            f"{env_context_block}"
        )

    return None


def format_special_location_reply(
    intent: str, loc_res: dict[str, Any], env: dict[str, Any], comp_env: dict[str, Any] | None, language: str
) -> str | None:
    """Formats unresolved-location and dual-city comparison responses."""
    if intent == "unresolved_location" or loc_res.get("mode") == "unresolved":
        unresolved_name = loc_res.get("unresolved_name") or "the requested location"
        if language == "hi":
            return f"**स्थान नहीं मिला**: मैं हमारी जियोकोडिंग सेवा के माध्यम से **'{unresolved_name}'** का पता नहीं लगा सका। कृपया वर्तनी की जांच करें या कोई मान्य शहर या जिला बताएं (उदा. दिल्ली, मुंबई, बेंगलुरु, पुणे)।"
        if language == "gu":
            return f"**સ્થળ મળ્યું નથી**: અમારી જીઓકોડિંગ સેવા દ્વારા **'{unresolved_name}'** શોધી શકાયું નથી. કૃપા કરીને જોડણી ચકાસો અથવા માન્ય શહેર જણાવો (દા.ત. અમદાવાદ, સુરત, મુંબઈ, દિલ્હી)."
        return f"**Location Not Found**: I could not locate **'{unresolved_name}'** via our geocoding service. Please verify the spelling or specify a valid city or district (e.g., Delhi, Mumbai, Bengaluru, Pune)."

    if intent == "city_comparison" or (loc_res.get("mode") == "comparison" and comp_env):
        loc_a = loc_res.get("resolved_city") or env.get("location", "City 1")
        loc_b = loc_res.get("secondary_city") or (comp_env or {}).get("location", "City 2")
        aqi_a, cat_a, pm25_a = env.get("aqi"), env.get("aqi_category", "Unavailable"), env.get("pm25")
        aqi_b = (comp_env or {}).get("aqi")
        cat_b = (comp_env or {}).get("aqi_category", "Unavailable")
        pm25_b = (comp_env or {}).get("pm25")
        if aqi_a is not None and aqi_b is not None:
            if aqi_a < aqi_b:
                verdict = (
                    f"**{loc_a} currently has better air quality** with a lower US AQI ({aqi_a} vs {aqi_b} in {loc_b})."
                )
            elif aqi_b < aqi_a:
                verdict = (
                    f"**{loc_b} currently has better air quality** with a lower US AQI ({aqi_b} vs {aqi_a} in {loc_a})."
                )
            else:
                verdict = f"**Both {loc_a} and {loc_b} report identical US AQI ({aqi_a}).**"
        else:
            verdict = f"**Current Environmental Comparison between {loc_a} and {loc_b}:**"
        return (
            f"{verdict}\n\n| Metric | {loc_a} | {loc_b} |\n| :--- | :--- | :--- |\n"
            f"| **US AQI** | {aqi_a if aqi_a is not None else 'Unavailable'} ({cat_a}) | {aqi_b if aqi_b is not None else 'Unavailable'} ({cat_b}) |\n"
            f"| **PM2.5** | {pm25_a if pm25_a is not None else 'Unavailable'} µg/m³ | {pm25_b if pm25_b is not None else 'Unavailable'} µg/m³ |\n\n"
            f"---\n**Data Sources**: Open-Meteo numerical atmospheric dispersion models (CC BY 4.0)."
        )
    return None
