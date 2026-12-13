from typing import Any


def _kw(text: str) -> tuple[str, ...]:
    return tuple(p for p in text.split("|") if p)


_BUSY_ROAD_TERMS = _kw(
    "busy road|faces a busy road|facing a road|facing road|street outside|highway outside|traffic outside|facing traffic"
)
_WINDOW_TERMS = _kw(
    "opening my windows|open my window|open the window|opening windows|windows closed|keep windows|"
    "keep my windows|shut windows|air out|airing out|fresh air inside|खिड़कियां|બારીઓ"
)
_NO_PURIFIER_TERMS = _kw(
    "don't have an air purifier|no air purifier|dont have an air purifier|without an air purifier|"
    "without purifier|no purifier|alternative to an air purifier|alternatives do i have|cannot afford|purifier alternatives"
)
_GENERAL_INDOOR_TERMS = _kw(
    "maintain clean indoor|improve indoor air|clean indoor air|indoor air quality|indoor pollution"
)
_PURIFIER_OP_TERMS = _kw(
    "purifier setting|purifier settings|purifier speed|purifier mode|setting should i run|where should i place|place my|air purifier|hepa|cadr"
)
_WEATHER_TERMS = _kw(
    "weather|temperature|temp in|humidity|wind speed|wind in|forecast|climate|atmospheric dispersion|"
    "dispersion|meteorolog|wind direction|weather conditions|current weather|how hot|how cold|breeze"
)
_SELF_CARE_TERMS = _kw(
    "reduce|exposure|limit exposure|protect|precaution|safeguard|smog|haze|take care|stay safe|dhyan|"
    "dhyaan|khayal|khyal|rakhu|rakhvu|rakhavu|rakhna|bachav|bachao|surakshit|ધ્યાન|રાખું|રાખવું|સુરક્ષિત|"
    "બચાવ|સાવચેતી|ध्यान|ख्याल|रखूं|रखना|सुरक्षित|बचाव|सावधानी"
)


def _handle_outdoor_activity(
    effective_query: str, context: dict[str, Any], loc: str, clean_aqi_badge: str, env_context_block: str
) -> str:
    env = context.get("environmental") or {}
    ls = context.get("lifestyle") or {}
    aqi, cat = env.get("aqi"), env.get("aqi_category") or "Moderate"
    exercise_freq = ls.get("exercise_frequency") or "3–5 days/week"
    temp, wind_spd, wind_compass, pm25 = (
        env.get("temperature"),
        env.get("wind_speed"),
        env.get("wind_compass") or "N/A",
        env.get("pm25"),
    )
    is_evening = any(t in effective_query for t in ("evening", "night", "dusk", "after work"))
    is_morning = any(t in effective_query for t in ("morning", "dawn", "early"))
    pm25_str = f"{pm25} µg/m³" if pm25 is not None else "unavailable"
    weather_str = (
        f"{temp}°C, wind {wind_spd if wind_spd is not None else 'calm'} km/h {wind_compass}"
        if temp is not None
        else "live weather readings unavailable"
    )

    if aqi is None:
        direct_decision = f"**Live AQI telemetry for {loc} is currently unavailable, so treat vigorous outdoor exercise with caution until current readings load.**"
        timing_rationale = "Without verified live AQI and PM2.5 readings, avoid high-intensity roadside cardio during early-morning or evening inversion hours."
    elif aqi > 150:
        if is_evening:
            direct_decision = f"**No, going for outdoor exercise or cycling this evening in {loc} is not recommended ({clean_aqi_badge}, PM2.5: {pm25_str}).**"
            timing_rationale = f"Evening surface cooling triggers atmospheric thermal inversions that trap traffic exhaust near breathing height ({weather_str})."
        else:
            direct_decision = f"**No, strenuous outdoor exercise or jogging in {loc} is not advisable today ({clean_aqi_badge}, PM2.5: {pm25_str}).**"
            timing_rationale = "Vigorous aerobic exercise increases breathing volume 4–6x and shifts breathing to the mouth, bypassing nasal filtration and driving fine PM2.5 deep into the lungs."
    elif aqi > 100:
        direct_decision = f"**Outdoor exercise in {loc} carries elevated respiratory risk right now ({clean_aqi_badge}, PM2.5: {pm25_str}); keep sessions short and low-intensity or move indoors.**"
        timing_rationale = f"With {'evening cooling approaching' if is_evening else 'morning inversion risk' if is_morning else 'moderate-to-high particulate load'} ({weather_str}), heavy breathing increases inhaled particulate dose substantially."
    else:
        direct_decision = f"**Yes, light cycling or outdoor exercise is permissible in {loc} under {cat} conditions (US AQI {aqi}, PM2.5: {pm25_str}).**"
        timing_rationale = f"Current particulate levels and weather ({weather_str}) are relatively favorable, though avoiding busy traffic corridors remains good practice."

    return (
        f"{direct_decision}\n\n{timing_rationale}\n\n**Practical Guidance for Your Workout ({exercise_freq}):**\n\n"
        f"1. **Safer Alternatives Today**\n   - **Action**: {'Choose indoor strength training, stationary cycling, or yoga when AQI exceeds 100' if (aqi is None or aqi > 100) else 'Keep routes along low-traffic park paths rather than main roads'}.\n   - **Why it matters**: Reduces deep alveolar particle deposition during elevated cardio breathing.\n\n"
        f"2. **Safest Outdoor Window**\n   - **Action**: If exercising outdoors, target **12:00 PM – 4:00 PM** when daytime solar warming breaks surface inversions; avoid **6:00–10:00 AM** and **6:00–10:00 PM**.\n\n"
        f"3. **Location & Recovery Precautions**\n   - **Action**: Stay 200–300 m away from arterial roads, stay hydrated, and perform a saline nasal rinse afterward.\n\n"
        f"4. **When to Reconsider or Stop**\n   - **Precaution**: Cut the session short immediately if you notice throat irritation, coughing, wheezing, or if AQI rises above 150."
        f"{env_context_block}"
    )


def _handle_indoor_purifier(
    effective_query: str, context: dict[str, Any], loc: str, clean_aqi_badge: str, env_context_block: str
) -> str:
    env = context.get("environmental") or {}
    ls = context.get("lifestyle") or {}
    pm25, aqi = env.get("pm25"), env.get("aqi")
    cat = env.get("aqi_category") or ("Data Unavailable" if aqi is None else "Moderate")
    commute_time = ls.get("commute_time") or "Morning rush (8:00 AM – 10:00 AM)"
    has_purifier = bool(ls.get("has_air_purifier"))
    if any(w in effective_query for w in _BUSY_ROAD_TERMS):
        return (
            f"**Living in a room facing a busy roadway in {loc} exposes you directly to concentrated roadside exhaust, black carbon, and tire wear dust.**\n\n"
            f"Particulate concentrations drop steeply even 30–50 meters inside a building. Focus on blocking street-side infiltration:\n\n"
            f"1. **Weatherstrip and Seal Window Seams**\n   - **Action**: Apply silicone or dense foam weatherstripping along window sashes, frame joints, and door thresholds facing the road.\n"
            f"2. **Use Dense Barrier Curtains & Rearrange Sleeping Zones**\n   - **Action**: Hang tightly woven curtains over street-facing windows and move your bed or desk toward an interior wall.\n"
            f"3. **Filtration & Damp Cleaning**\n   - **Action**: {'Place your HEPA air purifier along an interior wall to circulate clean air across the room' if has_purifier else 'Damp-wipe window sills daily with microfiber cloths (avoid dry sweeping) and use door draft stoppers'}.\n"
            f"4. **Peak Traffic Sealing**\n   - **Action**: Keep road-facing windows shut during rush hours ({commute_time})."
            f"{env_context_block}"
        )

    if any(w in effective_query for w in _WINDOW_TERMS):
        if aqi is None:
            direct_decision = f"**Live AQI for {loc} is currently unavailable, so keep windows mostly closed until live readings confirm safe outdoor air.**"
            status_explanation = "If you need brief fresh-air exchange for CO2 comfort, keep it short (10–15 minutes) during midday and away from traffic."
        elif aqi > 100:
            direct_decision = f"**No, keep your windows closed and sealed in {loc} right now ({clean_aqi_badge}).**"
            status_explanation = f"With outdoor PM2.5 at {pm25 if pm25 is not None else 'elevated'} µg/m³, opening windows pulls fine outdoor particulates indoors."
        else:
            direct_decision = (
                f"**Yes, opening your windows briefly in {loc} is acceptable right now ({clean_aqi_badge}).**"
            )
            status_explanation = "Current outdoor air quality permits short natural cross-ventilation to refresh indoor oxygen and flush CO2."
        return (
            f"{direct_decision}\n\n{status_explanation}\n\n**Practical Ventilation Guidelines:**\n"
            f"- **Best Airing Window**: If outdoor AQI is below 100 or you need CO2 relief, open opposing windows briefly for 10–15 minutes between **1:00 PM and 3:30 PM**.\n"
            f"- **Avoid Inversion Hours**: Keep windows shut between **9:00 PM and 10:00 AM** and during rush hours ({commute_time}).\n"
            f"- **After Closing**: {'Resume continuous HEPA purifier recirculation' if has_purifier else 'Use kitchen/bath exhaust fans briefly only when generating steam or smoke, then shut them off'}."
            f"{env_context_block}"
        )

    explicit_no_purifier = any(w in effective_query for w in _NO_PURIFIER_TERMS)
    asks_general_indoor = any(w in effective_query for w in _GENERAL_INDOOR_TERMS)
    asks_purifier_op = any(w in effective_query for w in _PURIFIER_OP_TERMS)

    if explicit_no_purifier or (asks_general_indoor and not has_purifier and not asks_purifier_op):
        return (
            f"**Because your profile shows no air purifier currently configured, you can protect indoor air in {loc} ({clean_aqi_badge}) through source control, sealing, and low-cost filtration.**\n\n"
            f"**Practical Indoor Air Steps (No Purifier Needed):**\n\n"
            f"1. **Eliminate All Indoor Combustion**\n   - **Action**: Avoid burning incense, mosquito coils, dhoop, or candles indoors.\n   - **Why it matters**: Indoor smoke generates intense fine particulate spikes that linger indoors for hours.\n\n"
            f"2. **Ventilate Cooking Fumes at the Source**\n   - **Action**: Run your kitchen exhaust fan on high during frying or tadka and keep the kitchen door closed.\n\n"
            f"3. **Build a Low-Cost Box-Fan Filter (Optional DIY HEPA/MERV-13)**\n   - **Action**: Tape a MERV-13 or true HEPA filter snugly to the intake side of a standard box fan to create an effective particulate scrubber.\n\n"
            f"4. **Damp-Mop Instead of Dry Sweeping & Seal Drafts**\n   - **Action**: Use damp microfiber mops/cloths daily so settled dust is not resuspended, and place draft stoppers under exterior doors."
            f"{env_context_block}"
        )

    if aqi is None:
        speed_rec, aqi_note = (
            "Auto mode or medium continuous speed (live outdoor AQI is currently unavailable)",
            f"Live outdoor AQI for {loc} is currently unavailable",
        )
    elif aqi >= 300:
        speed_rec, aqi_note = (
            "high or maximum speed continuously in recirculation mode",
            f"Current air quality in {loc} is **{cat}** (US AQI {aqi}, PM2.5: {pm25 if pm25 is not None else 'N/A'} µg/m³)",
        )
    elif aqi >= 150:
        speed_rec, aqi_note = (
            "medium to high speed continuously",
            f"Current air quality in {loc} is **{cat}** (US AQI {aqi}, PM2.5: {pm25 if pm25 is not None else 'N/A'} µg/m³)",
        )
    else:
        speed_rec, aqi_note = (
            "auto or low-to-medium continuous speed",
            f"Current air quality in {loc} is **{cat}** (US AQI {aqi}, PM2.5: {pm25 if pm25 is not None else 'N/A'} µg/m³)",
        )

    profile_note = (
        "Your profile indicates you have an air purifier at home."
        if has_purifier
        else "Note: Your profile indicates you do not currently have an air purifier saved—if you are using or setting one up, apply the general CADR principles below (exact mode names vary by model)."
    )
    return (
        f"**Run your air purifier on {speed_rec}.**\n\n{aqi_note}. {profile_note}\n\n**Operating & Maintenance Guidance:**\n"
        f"1. **Continuous Operation vs Cycling**: Keep the purifier running continuously in occupied rooms—switching it off lets outdoor PM2.5 infiltrate back through door and window micro-gaps.\n"
        f"2. **Seal Windows & Doors**: Close exterior windows and keep the room door mostly shut so the unit cleans a bounded room volume effectively (avoid running it next to an open window).\n"
        f"3. **Placement**: Position the purifier **1–2 feet (30–60 cm) away from walls, furniture, and curtains** so air intake and top outflow are unobstructed.\n"
        f"4. **Filter & Maintenance**: Gently vacuum the outer mesh pre-filter every 2–4 weeks to preserve airflow, never wash true HEPA paper media with water, and replace HEPA/carbon cartridges per the manufacturer's indicator.\n"
        f"5. **Ventilation Balance**: Only crack windows briefly (10–15 min) around midday if indoor air feels stale and outdoor AQI permits, then reseal."
        f"{env_context_block}"
    )


def _handle_general_environmental(
    msg: str,
    effective_query: str,
    context: dict[str, Any],
    loc: str,
    clean_aqi_badge: str,
    env_context_block: str,
    language: str,
) -> str:
    env = context.get("environmental") or {}
    ls = context.get("lifestyle") or {}
    aqi = env.get("aqi")
    cat = env.get("aqi_category") or ("Data Unavailable" if aqi is None else "Moderate")
    transport = ls.get("transportation_method") or "Car"
    commute_dist = ls.get("commute_distance") or "5–10 km"
    commute_time = ls.get("commute_time") or "Morning rush (8:00 AM – 10:00 AM)"
    has_purifier = bool(ls.get("has_air_purifier"))
    temp, apparent_temp, humidity = env.get("temperature"), env.get("apparent_temperature"), env.get("humidity")
    weather_desc, wind_spd, wind_compass, pm25 = (
        env.get("weather_description") or "Unavailable",
        env.get("wind_speed"),
        env.get("wind_compass") or "N/A",
        env.get("pm25"),
    )

    if any(w in effective_query for w in _WEATHER_TERMS):
        if wind_spd is not None:
            if wind_spd < 5:
                disp = f"Surface winds are very light ({wind_spd} km/h {wind_compass}), indicating atmospheric stagnation. Calm conditions hinder vertical and horizontal air mixing, causing fine particulates (PM2.5) and traffic fumes to accumulate near breathing level."
            elif wind_spd < 15:
                disp = f"Moderate surface breeze ({wind_spd} km/h {wind_compass}) provides gradual horizontal ventilation, though urban canyons and dense traffic arteries may still experience localized particulate traps."
            else:
                disp = f"Brisk surface winds ({wind_spd} km/h {wind_compass}) actively enhance atmospheric dispersion, helping ventilate ground-level emissions and prevent particulate accumulation."
        else:
            disp = "Atmospheric dispersion is estimated from regional meteorological models; observe peak morning and evening inversion hours."
        feels_str = f" (feels like {apparent_temp}°C)" if apparent_temp is not None else ""
        hum_line = f"\n- **Relative Humidity**: {humidity}%" if humidity is not None else ""
        advice = (
            "Cooler temperatures and calm surface winds increase the likelihood of ground-level thermal inversions trapping pollutants."
            if (temp is not None and temp < 20) or (wind_spd is not None and wind_spd < 8)
            else "Continue monitoring wind patterns and ambient AQI before scheduling extended outdoor cardio or strenuous physical work."
        )
        return (
            f"**The current weather in {loc} is {weather_desc} with a temperature of {temp if temp is not None else 'Unavailable'}°C{feels_str}.**\n\n"
            f"- **Temperature**: {temp if temp is not None else 'Unavailable'}°C{feels_str}\n- **Conditions**: {weather_desc}\n"
            f"- **Wind Speed & Direction**: {wind_spd if wind_spd is not None else 'Unavailable'} km/h {wind_compass}{hum_line}\n"
            f"- **Air Quality Context**: {clean_aqi_badge} • PM2.5: {pm25 if pm25 is not None else 'Unavailable'} µg/m³\n\n"
            f"**Atmospheric Dispersion & Ventilation Analysis**:\n{disp}\n\n**Environmental Health Advice**:\n{advice}{env_context_block}"
        )

    if any(w in msg for w in ("rain", "raining", "monsoon", "wash away")):
        return (
            f"**Rainfall temporarily lowers airborne dust and PM10 through wet scavenging, though fine PM2.5 can rebound once rain stops if winds remain calm.**\n\n"
            f"- **During Steady Rain**: Raindrops capture coarse dust (PM10) and some soluble gases, typically improving visibility and short-term AQI.\n"
            f"- **After Rain**: High humidity with calm winds can still trap fresh vehicle exhaust near ground level, so verify {loc}'s live AQI ({clean_aqi_badge}) before opening windows or exercising."
            f"{env_context_block}"
        )

    if any(w in msg for w in ("plant", "plants", "houseplant")):
        return (
            f"**Indoor plants add comfort and modest humidity, but they cannot meaningfully remove PM2.5 smog in a typical home.**\n\n"
            f"- **What Science Shows**: Lab studies on VOCs required unrealistically high plant densities, and leaves do not actively filter microscopic PM2.5.\n"
            f"- **What Actually Works in {loc} ({clean_aqi_badge})**: Keep exterior windows sealed during high pollution, avoid indoor combustion, and use {'your HEPA air purifier' if has_purifier else 'a HEPA/MERV-13 purifier or damp-mopping'} for real particulate removal."
            f"{env_context_block}"
        )

    if any(w in msg for w in ("mask", "n95", "ffp2", "kn95", "respirator")) and "reduce" not in msg:
        return (
            f"**For air pollution in {loc} ({clean_aqi_badge}), use a certified, tight-fitting N95, FFP2, or KN95 respirator rather than a cloth or surgical mask.**\n\n"
            f"- **Why N95/FFP2 Works**: Electrostatic melt-blown filter layers capture ≥ 95% of fine PM2.5 particles when sealed properly over the nose and chin.\n"
            f"- **Fit & Replacement**: Pinch the nose clip snugly so air does not leak around the cheeks, and replace the mask once breathing resistance increases or the seal loosens (typically after ~20–40 hours of smoky transit)."
            f"{env_context_block}"
        )

    aqi_txt = (
        f"US AQI {aqi} ({cat})"
        if aqi is not None
        else ("લાઇવ AQI ઉપલબ્ધ નથી" if language == "gu" else "लाइव AQI उपलब्ध नहीं")
    )
    pm_txt = f"{pm25} µg/m³" if pm25 is not None else ("ઉપલબ્ધ નથી" if language == "gu" else "उपलब्ध नहीं")
    if any(w in msg for w in _SELF_CARE_TERMS):
        if language == "gu":
            c_gu = (
                f"તમારી {transport} મુસાફરી ({commute_dist}) દરમિયાન ચુસ્ત N95/FFP2 માસ્ક પહેરો."
                if transport in ("Two-wheeler", "Walking", "Cycling")
                else "વાહનની બારીઓ બંધ રાખો અને AC ઇન્ટરનલ રિસર્ક્યુલેશન મોડ પર રાખો."
            )
            i_gu = (
                "રૂમમાં બારીઓ બંધ રાખીને HEPA એર પ્યુરિફાયર મીડિયમ/હાઈ સ્પીડ પર ચલાવો."
                if has_purifier
                else "ઘરની અંદર ધૂપ, અગરબત્તી કે મચ્છરની કોઇલ બાળવાનું ટાળો અને ભીના પોતાથી સફાઈ કરો."
            )
            return f"**{loc} માં આજના વાતાવરણ ({aqi_txt}, PM2.5: {pm_txt}) મુજબ તમારી સંભાળ રાખવા માટે નીચેના પગલાં અનુસરો:**\n\n1. **મુસાફરી દરમિયાન શ્વાસનું રક્ષણ**: {c_gu}\n2. **બહાર જવાનો સુરક્ષિત સમય**: સવારે 6–10 અને સાંજે 6 વાગ્યા પછી ભારે કસરત ટાળો; જરૂરી કામ બપોરે 12:00 થી 4:00 વચ્ચે રાખો.\n3. **ઘરની અંદરની હવા**: {i_gu}\n4. **પાણી અને સ્વચ્છતા**: પૂરતું પાણી પીઓ અને બહારથી આવ્યા પછી ચહેરો તથા આંખો સ્વચ્છ પાણીથી ધુઓ.\n\n*(સાવચેતી સૂચના: આ માહિતી નિવારક પર્યાવરણીય માર્ગદર્શન માટે છે, તબીબી સારવારનો વિકલ્પ નથી.)*"
        if language == "hi":
            c_hi = (
                f"अपनी {transport} यात्रा ({commute_dist}) के दौरान फिटेड N95/FFP2 मास्क पहनें।"
                if transport in ("Two-wheeler", "Walking", "Cycling")
                else "वाहन की खिड़कियां बंद रखें और AC को रीसर्क्युलेशन मोड पर चलाएं।"
            )
            i_hi = (
                "कमरे की खिड़कियां बंद रखकर HEPA एयर प्यूरीफायर चलाएं।"
                if has_purifier
                else "घर में धूप, अगरबत्ती या मच्छर कॉइल न जलाएं और सूखी झाड़ू के बजाय गीले पोंछे का उपयोग करें।"
            )
            return f"**{loc} में आज की वायु गुणवत्ता ({aqi_txt}, PM2.5: {pm_txt}) के अनुसार अपना ध्यान रखने के लिए ये उपाय अपनाएं:**\n\n1. **यात्रा सुरक्षा**: {c_hi}\n2. **बाहर जाने का समय**: सुबह 6–10 बजे और शाम 6 बजे के बाद भारी व्यायाम टालें; आवश्यक बाहर के काम दोपहर 12:00 से 4:00 बजे के बीच करें।\n3. **घर के अंदर की हवा**: {i_hi}\n4. **हाइड्रेशन और स्वच्छता**: पर्याप्त पानी पिएं और बाहर से आने के बाद चेहरे व आंखों को साफ पानी से धोएं।\n\n*(सुरक्षा सूचना: यह निवारक पर्यावरणीय मार्गदर्शन है, चिकित्सा उपचार का विकल्प नहीं।)*"

        commute_action = (
            f"Wear a snug certified N95/FFP2 respirator throughout your {commute_time} commute."
            if transport in ("Two-wheeler", "Walking", "Cycling")
            else "Keep vehicle windows closed and set air conditioning to internal cabin recirculation mode."
        )
        commute_why = (
            "Open transit exposes your respiratory tract directly to coarse roadside dust and toxic diesel exhaust plumes."
            if transport in ("Two-wheeler", "Walking", "Cycling")
            else "Cabin recirculation prevents external road-level vehicle exhaust from entering passenger compartments."
        )
        indoor_action = (
            "Run your HEPA air purifier continuously on medium/high speed in occupied rooms."
            if has_purifier
            else "Damp-mop floors daily and eliminate incense or mosquito coils to prevent indoor particulate buildup."
        )
        indoor_why = (
            "Active mechanical HEPA filtration captures fine airborne particulate matter."
            if has_purifier
            else "Without a mechanical purifier, domestic combustion produces fine particulate that lingers indoors for hours."
        )
        avail_note = (
            f"Current atmospheric readings for {loc}: {clean_aqi_badge}."
            if aqi is not None
            else f"Live atmospheric readings for {loc} are currently unavailable; apply conservative precautionary protection."
        )
        return (
            f"**To effectively reduce your exposure to air pollution in {loc}, prioritize transit shielding, indoor air control, and timing outdoor errands outside peak inversion hours.**\n\n{avail_note}\n\n**Key Recommendations:**\n\n"
            f"1. **Respiratory In-Transit Defense**\n   - **Action**: {commute_action}\n   - **Why it matters**: {commute_why}\n   - **Personalization**: Tailored for your {transport} commute ({commute_dist}) during {commute_time}.\n\n"
            f"2. **Indoor Clean Air Management**\n   - **Action**: {indoor_action}\n   - **Why it matters**: {indoor_why}\n   - **Personalization**: Configured for your home setup ({'active air purifier' if has_purifier else 'no air purifier saved'}).\n\n"
            f"3. **Shift High-Exposure Outdoor Hours**\n   - **Action**: Schedule errands and outdoor movement between 12:00 PM and 4:00 PM rather than early morning (6:00–9:30 AM) or late evening.\n   - **Why it matters**: Midday solar warming helps break surface thermal inversions and disperse trapped particulates.\n\n"
            f"**Safety Notice**: This guidance provides preventive lifestyle advice and does not replace medical consultation.{env_context_block}"
        )

    if language == "gu":
        return f"**{loc} માટે પર્યાવરણીય માર્ગદર્શન ({aqi_txt}, PM2.5: {pm_txt}):**\n\nહાલની પરિસ્થિતિ મુજબ ({temp if temp is not None else 'N/A'}°C), {'હવાની ગુણવત્તા સામાન્ય પ્રવૃત્તિઓ માટે અનુકૂળ છે, છતાં વધુ ટ્રાફિકવાળા રસ્તાઓ ટાળો.' if (aqi is not None and aqi <= 100) else 'ભારે ટ્રાફિક વિસ્તારમાં લાંબો સમય રહેવાનું ટાળો, સવાર-સાંજ બારીઓ બંધ રાખો અને બહાર મુસાફરીમાં N95 માસ્ક વાપરો.'}\n\nતમે બહાર કસરત, એર પ્યુરિફાયર સેટિંગ્સ, મુસાફરી અથવા AQI વિગતો વિશે સીધો પ્રશ્ન પૂછી શકો છો."
    if language == "hi":
        return f"**{loc} के लिए पर्यावरणीय मार्गदर्शन ({aqi_txt}, PM2.5: {pm_txt}):**\n\nवर्तमान मौसम ({temp if temp is not None else 'N/A'}°C) और वायु गुणवत्ता के अनुसार, {'सामान्य बाहरी गतिविधियां ठीक हैं, हालांकि व्यस्त सड़कों से दूरी बनाए रखें।' if (aqi is not None and aqi <= 100) else 'व्यस्त ट्रैफिक के पास अधिक समय बिताने से बचें, सुबह-शाम खिड़कियां बंद रखें और बाहर निकलते समय N95 मास्क का उपयोग करें।'}\n\nआप बाहरी व्यायाम, एयर प्यूरीफायर सेटिंग्स, यात्रा या AQI के बारे में कोई भी प्रश्न पूछ सकते हैं।"
    return (
        f"**Environmental Guidance for {loc} ({clean_aqi_badge}):**\n\nBased on {loc}'s current conditions (PM2.5: {pm25 if pm25 is not None else 'Unavailable'} µg/m³, Weather: {weather_desc}, {temp if temp is not None else 'Unavailable'}°C), "
        f"{'ambient air quality is within acceptable bounds for normal activities while staying mindful of traffic corridors.' if (aqi is not None and aqi <= 100) else 'limit prolonged exposure near heavy traffic, keep windows sealed during peak morning/evening inversions, and use N95 protection if commuting outdoors.'}\n\n"
        f"If you would like tailored specifics—such as outdoor workout timing, air purifier operation, commute tradeoffs, or pollutant breakdowns—ask directly and I will focus on that topic.{env_context_block}"
    )


def check_lifestyle_intents(
    msg: str,
    effective_query: str,
    intent: str,
    context: dict[str, Any],
    loc: str,
    clean_aqi_badge: str,
    env_context_block: str,
    language: str = "en",
) -> str | None:
    """Dispatches lifestyle, outdoor, indoor purifier, transport, and general environmental intents."""
    ls = context.get("lifestyle") or {}
    transport = ls.get("transportation_method") or "Car"
    commute_dist = ls.get("commute_distance") or "5–10 km"
    commute_time = ls.get("commute_time") or "Morning rush (8:00 AM – 10:00 AM)"

    if intent == "outdoor_activity":
        return _handle_outdoor_activity(effective_query, context, loc, clean_aqi_badge, env_context_block)
    if intent == "indoor_air_purifier":
        return _handle_indoor_purifier(effective_query, context, loc, clean_aqi_badge, env_context_block)

    if intent == "transportation":
        asks_public = any(
            w in effective_query for w in ("public transport", "instead of", "metro", "bus", "better to take")
        )
        is_open = transport in ("Two-wheeler", "Walking", "Cycling") or any(
            t in effective_query for t in ("bike", "walk", "two-wheeler", "two wheeler", "cycling", "scooter")
        )
        if asks_public:
            return (
                f"**Yes, switching from a two-wheeler or open commute to enclosed public transport (metro rail or an air-conditioned bus) is a smart choice in {loc} under {clean_aqi_badge}.**\n\n"
                f"On an open two-wheeler, you breathe unfiltered tailpipe exhaust directly at street level; enclosed metro cars and AC buses cut inhaled PM2.5 substantially while also reducing per-passenger emissions across your {commute_dist} commute.\n\n"
                f"**Practical Commute & Sustainable Mobility Steps ({transport}, {commute_time}):**\n"
                f"1. **Prioritize Metro Rail or AC Buses**: Metro systems keep you away from ground-level diesel plumes; in buses, choose AC/closed-window services when AQI exceeds 100.\n"
                f"2. **Protect the First/Last Mile**: Wear a snug, certified **N95 or FFP2** mask while walking to stations, waiting at traffic junctions, or if you must ride a two-wheeler.\n"
                f"3. **Shift Travel Timing When Possible**: Leaving after 9:30 AM avoids peak morning inversion trapping.\n"
                f"4. **If Driving or Carpooling**: Keep car windows closed and AC set to **internal recirculation mode** so road exhaust does not enter the cabin.{env_context_block}"
            )
        m_act = (
            "Wear a snug, certified N95 or FFP2 respirator with a tight nose-bridge seal throughout transit."
            if is_open
            else "Keep vehicle windows completely closed and set cabin air conditioning to internal recirculation mode."
        )
        m_why = (
            "Cloth and surgical masks leak around edges, whereas certified N95 media captures sub-micron diesel soot and fine road dust."
            if is_open
            else "Internal recirculation prevents exterior exhaust fumes from entering the cabin, cutting passenger PM2.5 exposure significantly."
        )
        return (
            f"**To cut pollution exposure during your commute in {loc} ({clean_aqi_badge}), combine in-transit shielding, route selection, and off-peak timing.**\n\n"
            f"**Commute Protection Plan ({transport}, {commute_dist}, {commute_time}):**\n1. **In-Transit Shielding**: {m_act} ({m_why})\n"
            f"2. **Keep Distance from Diesel Exhaust**: Leave a 2–3 vehicle buffer behind heavy buses, trucks, and smoky auto-rickshaws at red lights.\n"
            f"3. **Choose Wider or Secondary Routes**: Prefer open avenues or tree-lined secondary roads over narrow, congested street canyons where fumes stagnate.\n"
            f"4. **Sustainable Alternative**: Whenever feasible on high-AQI days, shift trips to metro rail or carpooling to lower both personal exposure and street emissions.\n"
            f"5. **Arrival Hygiene**: Rinse your face and eyes with clean water and wipe helmet visors or glasses upon arrival.{env_context_block}"
        )

    if intent == "general_environmental":
        return _handle_general_environmental(
            msg, effective_query, context, loc, clean_aqi_badge, env_context_block, language
        )

    return None
