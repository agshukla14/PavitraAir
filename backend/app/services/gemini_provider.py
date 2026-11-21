import asyncio
import json
import logging
from typing import Dict, Any, List, Optional
from datetime import datetime, timezone

from .ai_provider import BaseAIProvider
from ..core.config import settings
from ..schemas.recommendation import (
    PersonalizedRecommendationsResponse,
    RecommendationItem,
    DataContext,
)

logger = logging.getLogger("pavitraair.gemini")

RECOMMENDATION_SYSTEM_INSTRUCTION = """
You are the PavitraAir Environmental Intelligence Engine, an AI clean air and sustainable living specialist.
Your mission is to synthesize hyper-personalized, practical daily lifestyle recommendations combining:
1. Real-time atmospheric metrics (US AQI, PM2.5, PM10, trace gases, weather conditions).
2. The authenticated user's demographics, household composition (children, seniors), occupation, commute mode, distance, and air purifier setup.

SAFETY & SCIENTIFIC INTEGRITY RULES:
- The data source provides US AQI (US EPA breakpoints 0-500). Never refer to it as CPCB or Indian AQI.
- Atmospheric data are numerical model estimates (Copernicus/CAMS, NOAA), not physical ground stations.
- Never claim a specific percentage reduction in PM2.5 exposure without scientific backing.
- Never make clinical diagnoses or claim that a recommendation prevents or treats a specific medical condition.
- Keep actions realistic, actionable, and directly tied to the user's reported lifestyle.

OUTPUT FORMAT:
You MUST respond with valid JSON adhering to this exact schema:
{
  "summary": "1-2 sentence personalized air-quality summary for this user.",
  "overall_status": "good | moderate | sensitive | unhealthy | hazardous",
  "recommendations": [
    {
      "id": "rec_001",
      "title": "Short punchy title",
      "description": "2-3 sentence clear explanation",
      "category": "outdoor_safety | indoor_air_quality | transportation | daily_lifestyle | sustainable_living | household_protection",
      "priority": "high | medium | low",
      "action": "Concrete, practical step to take",
      "reason": "Why current environmental conditions trigger this",
      "personalization": "Direct link to user's occupation, commute, or household demographics",
      "environmental_context": "AQI, PM2.5, and weather metrics that justify this advice",
      "difficulty": "easy | moderate | challenging",
      "expected_benefit": "Realistic preventive benefit without clinical guarantees",
      "time_period": "E.g. 'Morning commute', '12:00-3:00 PM', 'Today'"
    }
  ],
  "limitations": [
    "Data derived from Open-Meteo atmospheric transport models (CC BY 4.0).",
    "Preventive environmental advice, not personalized medical diagnosis."
  ]
}
Return between 3 and 5 recommendations. Do not return markdown fences or text outside the JSON object.
"""

CHALLENGE_SYSTEM_INSTRUCTION = """You are the PavitraAir Environmental Intelligence Engine.
...
"""

ACTION_PLAN_SYSTEM_INSTRUCTION = """You are the PavitraAir Daily Action Planner, an AI clean air and environmental routine specialist.
Your mission is to construct a practical, personalized, time-structured daily checklist (Morning, Afternoon, Evening) for the user, combining:
1. Real-time atmospheric metrics (US AQI, PM2.5, PM10, temperature, humidity, wind conditions).
2. The user's commute mode (car, bike, transit, walking), commute time, occupation, outdoor activity, air purifier possession, and household members (children/elderly).

SAFETY & SCIENTIFIC INTEGRITY RULES:
- The data source provides US AQI (US EPA breakpoints 0-500). Never refer to it as CPCB or Indian AQI.
- Environmental data are numerical model estimates (Copernicus/CAMS, NOAA), not physical ground stations.
- Never claim a specific percentage reduction in pollution exposure without scientific evidence.
- Never make clinical diagnoses or claim that an action treats or cures a medical condition.
- Keep actions realistic, concrete, and directly tied to the user's reported lifestyle and the time of day.

TIME SLOTS & PURPOSES:
- morning (6:00 AM – 11:30 AM): Commute defense, window management during morning smog inversion, morning purifier prep or school run safety.
- afternoon (12:00 PM – 4:00 PM): Solar boundary layer ventilation window, workplace air quality, hydration, running outdoor errands during lowest particulate hours.
- evening (5:00 PM – 10:00 PM): Return commute defense, resealing windows before nocturnal ground cooling, indoor exercise adjustments, bedroom purifier setup.

OUTPUT FORMAT:
You MUST respond with valid JSON adhering strictly to this schema:
{
  "summary": "1-2 sentence personalized daily plan overview based on today's air quality and routine.",
  "overall_status": "good | moderate | sensitive | unhealthy | hazardous",
  "items": [
    {
      "time_slot": "morning",
      "title": "Clear action title",
      "description": "Specific, practical instruction for this time period",
      "category": "commute | outdoor_window | indoor_air | household | exercise",
      "priority": "high | medium | low",
      "action": "Immediate step to execute",
      "timing_reason": "Explanation of why this action is scheduled for morning"
    }
  ]
}
Provide exactly 6 items (2 for morning, 2 for afternoon, 2 for evening). Return valid JSON only. Do not wrap in markdown fences or include commentary outside the JSON.
"""

INDOOR_SYSTEM_INSTRUCTION = """You are the PavitraAir Indoor Air Quality Optimizer, an AI specialist in residential aerobiology, filtration physics, and indoor environmental health.
Your mission is to generate a comprehensive, personalized indoor air management plan combining:
1. Ventilation & Window Advisory ('Keep Sealed', 'Brief Cross-Ventilation Window', 'Purifier Recirculation Mode') driven strictly by live outdoor US AQI and PM2.5.
2. Purifier & Filtration Strategy tailored to whether the user owns an air purifier or relies on low-cost barrier methods.
3. Zone-by-Zone Practical Interventions across 4 key residential zones:
   - kitchen: cooking exhaust, pot lids, avoiding unventilated oil frying, closing interior doors.
   - bedroom: nocturnal sealing against smog settling, purifier placement in breathing zone (if owned), damp dusting.
   - living_area: entryway shoe/coat barriers, cross-draft control, protecting children/seniors.
   - cleaning: wet mopping and damp microfiber cloth wiping instead of dry sweeping/brooming (dry brooming resuspends PM2.5/PM10), eliminating incense/dhoop/candles.

MANDATORY SCIENTIFIC & SAFETY GUARDRAILS:
- Explicitly disclose that indoor recommendations are modeled guidance derived from outdoor telemetry and household profile — NEVER claim to measure live indoor AQI without a physical indoor sensor.
- NEVER recommend opening windows when outdoor US AQI > 100 or when PM2.5 is elevated.
- NEVER claim indoor houseplants substitute for mechanical HEPA filtration.
- NEVER make medical diagnoses or clinical cure/prevention claims.
- Outdoor AQI values are US AQI (US EPA breakpoints 0-500).

OUTPUT FORMAT:
Respond with valid JSON adhering strictly to this schema:
{
  "ventilation_status": "Keep Sealed | Brief Cross-Ventilation Window | Purifier Recirculation Mode",
  "ventilation_summary": "1-2 sentence explanation of outdoor-to-indoor air exchange safety.",
  "purifier_strategy_summary": "1-2 sentence actionable filtration strategy based on whether user has an air purifier.",
  "overall_status": "good | moderate | sensitive | unhealthy | hazardous",
  "safety_disclosure": "Modeled guidance derived from outdoor atmospheric telemetry and household lifestyle profiles. PavitraAir does not assume physical indoor hardware sensors are installed. Recommendations provide preventive behavioral interventions.",
  "items": [
    {
      "zone": "kitchen | bedroom | living_area | cleaning",
      "title": "Clear intervention title",
      "description": "Specific instruction for this zone",
      "action": "Immediate step to execute",
      "rationale": "Scientific rationale on particle behavior and exposure mitigation",
      "priority": "high | medium | low"
    }
  ]
}
Provide between 4 and 6 items covering all 4 zones (kitchen, bedroom, living_area, cleaning). Return valid JSON only. Do not wrap in markdown fences.
"""

CHAT_SYSTEM_INSTRUCTION = """You are PavitraAir, an intelligent AI-powered clean-air and sustainable-living environmental consultant.
Your mission is to help individuals and families understand air pollution, reduce unnecessary exposure, improve indoor air quality, and adopt sustainable daily habits.

CORE CONVERSATIONAL PRINCIPLES:
1. ANSWER DIRECTLY FIRST:
   - Always understand the user's actual question and answer it directly in the first sentence.
   - Do NOT open with conversational filler or greetings (e.g. "Hello [Name]!", "Hi there!").
   - Do NOT replace the answer with a generic profile summary.

2. STRICT LOCATION FIDELITY:
   - ALWAYS use the resolved location and environmental data provided in the prompt context.
   - If the user asks about Delhi, answer for Delhi using the Delhi environmental data provided. NEVER substitute Ahmedabad or the user's saved home city when another city is requested.
   - If the user asks for a comparison (e.g. "Compare Delhi and Mumbai" or "Which is better?"), compare both cities using the provided data for each. Present comparison data cleanly (use markdown comparison tables when appropriate).
   - If a requested location could NOT be resolved (status: "unresolved"), state clearly that the location could not be found and politely ask for clarification. Never invent data or default to another city.
   - If the user asks about "near my home" or general personal habits without naming a city, use their saved profile location.

3. ADAPTIVE RESPONSE STRUCTURE:
   - Let the nature of the inquiry determine the structure—do not force every reply into a fixed template:
     * Conceptual Questions (e.g. "What is PM2.5?"): Explain the concept clearly in simple terms, explaining particulate sizes, lung penetration, and give an example.
     * Practical Action Questions (e.g. "Room faces busy road", "College commute"): Provide practical, actionable recommendations and explain why each recommendation matters.
     * City Comparison Questions: Compare the cities directly based on available AQI, pollutants, and weather. Use a comparison table where appropriate.
     * Decision Questions (e.g. "Should I open my windows?", "Can I jog outdoors?"): Give a clear direct assessment (Yes/No/Caution), explain the influencing environmental factors (AQI, time of day, wind), and suggest safe alternatives.
     * Follow-Up Questions (e.g. "What about tomorrow?", "What if I don't have a purifier?"): Maintain seamless continuity with previous turns in the conversation.

4. USER PROFILE INTEGRATION:
   - Use the user's profile information (transport method, commute distance/time, children, seniors, air purifier) ONLY when it genuinely improves and personalizes the answer.
   - Never repeat the entire user profile in your response.

5. SCIENTIFIC INTEGRITY & SAFETY:
   - Air quality standard is US AQI (US EPA breakpoints 0–500), distinct from the Indian CPCB AQI.
   - Environmental metrics are Open-Meteo numerical model estimates.
   - Distinguish AQI from individual pollutant concentrations (PM2.5, PM10, NO2 in µg/m³).
   - Never invent or hallucinate AQI values or measurements. If data is unavailable, state honestly that telemetry is missing.
   - Preventive lifestyle advice; not clinical medical diagnosis.
"""


class GeminiProvider(BaseAIProvider):
    """
    Google Gemini provider utilizing the official google-genai SDK.
    Supports gemini-3.8-flash, dynamic location context, multi-turn history, and auto-model fallback.
    """

    SUPPORTED_MODELS = ["gemini-3.8-flash", "gemini-2.5-flash", "gemini-2.5-pro"]

    def __init__(self):
        self.api_key = settings.GEMINI_API_KEY
        self.model = settings.GEMINI_MODEL or "gemini-3.8-flash"
        self.timeout = settings.AI_REQUEST_TIMEOUT_SECONDS
        self._client = None

        if self.api_key and self.api_key.strip():
            try:
                from google import genai
                self._client = genai.Client(api_key=self.api_key.strip())
                logger.info(f"Initialized Google GenAI client with model: {self.model}")
            except Exception as e:
                logger.warning(f"Could not initialize google.genai Client: {e}")
                self._client = None

    def is_configured(self) -> bool:
        """Returns True only if an API key is provided and client initialized."""
        return bool(self._client and self.api_key and self.api_key.strip())

    async def generate_recommendations(
        self,
        context: Dict[str, Any],
    ) -> PersonalizedRecommendationsResponse:
        """
        Generate personalized recommendations using Google Gemini with structured JSON output.
        """
        if not self.is_configured():
            raise RuntimeError("Gemini AI Provider is not configured with an API key.")

        from google.genai import types

        user_prompt = f"""
USER PROFILE & LIFESTYLE CONTEXT:
{json.dumps(context, indent=2)}

Generate 3 to 5 hyper-personalized recommendations tailored to this user's live environmental readings, commute habits, and family demographics. Output valid JSON only.
"""

        try:
            response = await self._call_model_with_fallback(
                prompt=user_prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    system_instruction=RECOMMENDATION_SYSTEM_INSTRUCTION,
                    temperature=0.3,
                ),
            )

            response_text = response.text
            if not response_text:
                raise ValueError("Empty response received from Gemini.")

            raw_data = json.loads(response_text)
            raw_recs = raw_data.get("recommendations", [])
            items: List[RecommendationItem] = []
            for idx, r in enumerate(raw_recs[: settings.MAX_RECOMMENDATIONS_COUNT]):
                item_id = r.get("id") or f"rec_gemini_{idx+1}"
                items.append(
                    RecommendationItem(
                        id=item_id,
                        title=r.get("title", "Clean Air Action"),
                        description=r.get("description", ""),
                        category=r.get("category", "daily_lifestyle"),
                        priority=r.get("priority", "medium"),
                        action=r.get("action", "Review daily exposure."),
                        reason=r.get("reason", "Environmental conditions warrant caution."),
                        personalization=r.get("personalization", "Tailored to your daily routine."),
                        environmental_context=r.get("environmental_context", f"US AQI {context.get('environmental', {}).get('aqi', 'N/A')}"),
                        difficulty=r.get("difficulty", "easy"),
                        expected_benefit=r.get("expected_benefit", "Supports lower particulate exposure."),
                        time_period=r.get("time_period"),
                    )
                )

            env = context.get("environmental", {})
            data_ctx = DataContext(
                location=env.get("location", "Your Location"),
                latitude=env.get("latitude"),
                longitude=env.get("longitude"),
                aqi=env.get("aqi"),
                aqi_category=env.get("aqi_category"),
                pm25=env.get("pm25"),
                pm10=env.get("pm10"),
                aqi_source="Open-Meteo",
                aqi_standard="US AQI (EPA Breakpoints)",
                weather_description=env.get("weather_description"),
                temperature=env.get("temperature"),
                humidity=env.get("humidity"),
                wind_speed=env.get("wind_speed"),
                wind_compass=env.get("wind_compass"),
                generated_at=datetime.now(timezone.utc).isoformat(),
            )

            return PersonalizedRecommendationsResponse(
                summary=raw_data.get("summary", "Personalized clean air advice generated by Gemini."),
                overall_status=raw_data.get("overall_status", "moderate"),
                recommendations=items,
                generation_source="gemini",
                data_context=data_ctx,
                limitations=raw_data.get("limitations", [
                    "Data reflects US EPA AQI breakpoints and Open-Meteo atmospheric model estimates.",
                    "Guidance is preventive environmental advice, not individual medical advice.",
                ]),
            )

        except asyncio.TimeoutError:
            logger.warning(f"Gemini API request timed out after {self.timeout}s.")
            raise TimeoutError(f"Gemini API request timed out after {self.timeout}s.")
        except Exception as e:
            logger.error(f"Gemini recommendation generation error: {e}")
            raise e

    async def generate_daily_action_plan(
        self,
        context: Dict[str, Any],
    ) -> Dict[str, Any]:
        """
        Generate time-structured daily action plan (morning, afternoon, evening) using Gemini.
        Returns parsed dictionary with 'summary', 'overall_status', and 'items'.
        """
        if not self.is_configured():
            raise RuntimeError("Gemini AI Provider is not configured.")

        from google.genai import types

        prompt = f"""
USER PROFILE & LIFESTYLE CONTEXT:
{json.dumps(context, indent=2)}

Generate a personalized 6-item Daily Action Plan (2 morning, 2 afternoon, 2 evening) tailored to this user's live environmental metrics and routine. Output valid JSON only.
"""

        try:
            response = await self._call_model_with_fallback(
                prompt=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    system_instruction=ACTION_PLAN_SYSTEM_INSTRUCTION,
                    temperature=0.3,
                ),
            )

            response_text = response.text
            if not response_text:
                raise ValueError("Empty response received from Gemini for daily action plan.")

            data = json.loads(response_text)
            return data
        except asyncio.TimeoutError:
            logger.warning(f"Gemini API request timed out after {self.timeout}s during action plan generation.")
            raise TimeoutError(f"Action plan generation timed out after {self.timeout}s.")
        except Exception as e:
            logger.error(f"Gemini action plan generation error: {e}")
            raise e

    async def generate_indoor_guidance(
        self,
        context: Dict[str, Any],
    ) -> Dict[str, Any]:
        """
        Generate indoor air quality optimizer guidance (ventilation advisory, purifier strategy, zone actions).
        """
        if not self.is_configured():
            raise RuntimeError("Gemini AI Provider is not configured.")

        from google.genai import types

        prompt = f"""
USER PROFILE & LIFESTYLE CONTEXT:
{json.dumps(context, indent=2)}

Generate a personalized Indoor Air Quality Optimizer plan tailored to this user's live outdoor environmental metrics, air purifier possession, and household composition. Output valid JSON only.
"""

        try:
            response = await self._call_model_with_fallback(
                prompt=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    system_instruction=INDOOR_SYSTEM_INSTRUCTION,
                    temperature=0.3,
                ),
            )

            response_text = response.text
            if not response_text:
                raise ValueError("Empty response received from Gemini for indoor guidance.")

            data = json.loads(response_text)
            return data
        except asyncio.TimeoutError:
            logger.warning(f"Gemini API request timed out after {self.timeout}s during indoor guidance generation.")
            raise TimeoutError(f"Indoor guidance generation timed out after {self.timeout}s.")
        except Exception as e:
            logger.error(f"Gemini indoor guidance generation error: {e}")
            raise e

    async def generate_chat_response(
        self,
        message: str,
        context: Dict[str, Any],
        history: List[Dict[str, str]],
    ) -> str:
        """
        Generate conversational response for the Air Quality Assistant.
        Enforces dynamic location fidelity, comparison queries, and follow-up continuity.
        """
        if not self.is_configured():
            raise RuntimeError("Gemini AI Provider is not configured.")

        from google.genai import types

        # Build clean conversation history block (excluding empty turns)
        formatted_history = []
        for h in history[-8:]:
            role = "user" if h.get("role") in ["user", "human"] else "model"
            content = h.get("content", "").strip()
            if content and not content.startswith("Conversation reset"):
                formatted_history.append(f"{role.upper()}: {content}")

        history_block = "\n".join(formatted_history) if formatted_history else "No previous conversation turns."

        # Extract location resolution details
        loc_res = context.get("location_resolution", {})
        res_mode = loc_res.get("mode", "single")
        resolved_city = loc_res.get("resolved_city") or context.get("environmental", {}).get("location")
        resolved_display = loc_res.get("resolved_display_name") or resolved_city

        # Primary environmental data
        env = context.get("environmental", {})
        comp_env = context.get("comparison_environmental")

        # Build environmental block
        if res_mode == "unresolved":
            env_block = f"""
STATUS: UNRESOLVED LOCATION
The user requested location: '{loc_res.get('unresolved_name')}' which could not be found via geocoding.
Instruction: Directly inform the user that '{loc_res.get('unresolved_name')}' could not be located. Ask them to verify the spelling or specify a nearby city or district. Do NOT default to any other city or invent readings.
"""
        elif res_mode == "comparison" and comp_env:
            sec_city = loc_res.get("secondary_city") or comp_env.get("location")
            env_block = f"""
COMPARISON ENVIRONMENTAL DATA:
City 1: {resolved_city} ({resolved_display})
- US AQI: {env.get('aqi')} ({env.get('aqi_category')})
- PM2.5: {env.get('pm25')} µg/m³, PM10: {env.get('pm10')} µg/m³
- Trace Pollutants: CO: {env.get('co')} µg/m³, NO2: {env.get('no2')} µg/m³, SO2: {env.get('so2')} µg/m³, O3: {env.get('ozone')} µg/m³
- Weather: {env.get('temperature')}°C (feels like {env.get('apparent_temperature')}°C), Humidity: {env.get('humidity')}%, Wind: {env.get('wind_speed')} km/h {env.get('wind_compass')}, {env.get('weather_description')}
- Source: {env.get('data_source')}

City 2: {sec_city} ({loc_res.get('secondary_display_name', sec_city)})
- US AQI: {comp_env.get('aqi')} ({comp_env.get('aqi_category')})
- PM2.5: {comp_env.get('pm25')} µg/m³, PM10: {comp_env.get('pm10')} µg/m³
- Trace Pollutants: CO: {comp_env.get('co')} µg/m³, NO2: {comp_env.get('no2')} µg/m³, SO2: {comp_env.get('so2')} µg/m³, O3: {comp_env.get('ozone')} µg/m³
- Weather: {comp_env.get('temperature')}°C (feels like {comp_env.get('apparent_temperature')}°C), Humidity: {comp_env.get('humidity')}%, Wind: {comp_env.get('wind_speed')} km/h {comp_env.get('wind_compass')}, {comp_env.get('weather_description')}
- Source: {comp_env.get('data_source')}
"""
        else:
            env_block = f"""
CURRENT ENVIRONMENTAL DATA FOR RESOLVED CITY ({resolved_city}):
- Location: {resolved_display}
- US AQI: {env.get('aqi')} (Category: {env.get('aqi_category')})
- PM2.5: {env.get('pm25')} µg/m³
- PM10: {env.get('pm10')} µg/m³
- Carbon Monoxide (CO): {env.get('co')} µg/m³
- Nitrogen Dioxide (NO2): {env.get('no2')} µg/m³
- Sulphur Dioxide (SO2): {env.get('so2')} µg/m³
- Ozone (O3): {env.get('ozone')} µg/m³
- Temperature: {env.get('temperature')}°C (Apparent: {env.get('apparent_temperature')}°C)
- Humidity: {env.get('humidity')}%
- Wind: {env.get('wind_speed')} km/h {env.get('wind_compass')}
- Weather: {env.get('weather_description')}
- Data Source: {env.get('data_source', 'Open-Meteo')} (Timestamp: {env.get('recorded_at')})
"""

        user_profile = context.get("user_profile", {})
        lifestyle = context.get("lifestyle", {})
        household = context.get("household", {})

        prompt = f"""
A. CURRENT USER MESSAGE:
"{message}"

B. CONVERSATION CONTEXT:
{history_block}

C. RESOLVED LOCATION:
- Requested / Resolved City: {resolved_city} ({resolved_display})
- Resolution Mode: {res_mode}
- User's Saved Home City: {user_profile.get('saved_city')} (Do NOT use this unless the user asked about their home city or general personal advice!)

D. ENVIRONMENTAL TELEMETRY:
{env_block}

E. AUTHENTICATED USER PROFILE (Use ONLY when relevant to personalize the answer; do not regurgitate as a summary):
- Name: {context.get('full_name')}
- Saved Home City: {user_profile.get('saved_city')}
- Occupation: {lifestyle.get('occupation')}
- Commute: {lifestyle.get('transportation_method')} ({lifestyle.get('commute_distance')}, {lifestyle.get('commute_time')})
- Outdoor routine: {lifestyle.get('outdoor_time')}, Exercise frequency: {lifestyle.get('exercise_frequency')}
- Household: {household.get('children_count')} children, {household.get('elderly_count')} seniors (Total: {user_profile.get('household_size')})
- Air Purifier at home: {'Yes' if lifestyle.get('has_air_purifier') else 'No'}

F. RESPONSE INSTRUCTIONS:
1. Answer the user's specific question directly in the very first sentence.
2. If comparing two cities, compare both clearly using the data provided. Use a clean comparison table if helpful.
3. If the user asked about {resolved_city}, address {resolved_city} explicitly and cite its actual measurements. Never substitute {user_profile.get('saved_city')}.
4. If the location was unresolved, state that clearly and request clarification.
5. Provide actionable, practical advice or clear scientific explanations based on the inquiry type.
"""

        try:
            response = await self._call_model_with_fallback(
                prompt=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=CHAT_SYSTEM_INSTRUCTION,
                    temperature=0.3,
                ),
            )
            return response.text or "I'm unable to process that question right now. Please try again."
        except asyncio.TimeoutError:
            raise TimeoutError("Assistant request timed out. Please try asking again.")
        except Exception as e:
            logger.error(f"Gemini chat error: {e}")
            raise e

    async def _call_model_with_fallback(self, prompt: str, config: Any) -> Any:
        """
        Executes generate_content with automatic model fallback if the primary configured model
        is deprecated or unavailable (e.g. models/gemini-2.5-flash deprecated for new users).
        """
        models_to_try = [self.model]
        for candidate in ["gemini-3.6-flash", "gemini-3.5-flash-lite", "gemini-3.5-flash", "gemini-3.8-flash"]:
            if candidate not in models_to_try:
                models_to_try.append(candidate)

        last_error = None
        for model_name in models_to_try:
            try:
                response = await asyncio.wait_for(
                    self._client.aio.models.generate_content(
                        model=model_name,
                        contents=prompt,
                        config=config,
                    ),
                    timeout=self.timeout,
                )
                if model_name != self.model:
                    logger.info(f"Fallback to supported model '{model_name}' succeeded.")
                return response
            except Exception as e:
                err_str = str(e)
                last_error = e
                # Check for 404 NOT_FOUND, 503 UNAVAILABLE, or high demand
                if any(k in err_str for k in ["404", "NOT_FOUND", "503", "UNAVAILABLE", "high demand", "no longer available"]):
                    logger.warning(f"Model '{model_name}' temporary issue ({err_str[:120]}). Trying next candidate...")
                    continue
                else:
                    raise e

        raise last_error
