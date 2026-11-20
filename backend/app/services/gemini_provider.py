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
- Never recommend keeping windows wide open during severe smog or using indoor plants as a substitute for true HEPA mechanical filtration.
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

CHAT_SYSTEM_INSTRUCTION = """You are PavitraAir, an intelligent environmental and clean-air assistant. Understand and answer the user's actual question directly. Use the user's profile, current environmental information and conversation history when relevant. Do not replace the answer with a generic profile summary.

CORE DIRECTIVES:
1. UNDERSTAND AND ANSWER DIRECTLY:
   - Identify the user's specific intent and directly address what they are asking immediately in the opening sentences.
   - Do NOT begin with greetings (e.g. "Hello [Name]!", "Hi there!").
   - Do NOT replace the answer with a generic profile summary (e.g. never open with "Based on your profile, you live in Ahmedabad with a two-wheeler...").
   - Only incorporate user profile details when they genuinely improve and personalize the advice.

2. ADAPTIVE RESPONSE STRUCTURE (NO RIGID FORCED TEMPLATES):
   - A question about PM2.5 or pollutants needs a clear scientific explanation of particulate size, respiratory penetration, and health mechanics.
   - A question about commuting needs practical travel advice based on their transportation mode and commute distance.
   - A question about indoor air needs indoor air-quality and filtration guidance (accounting for whether they own a purifier).
   - A question about AQI or weather needs environmental interpretation (explaining inversions, stagnation, or seasonal patterns).
   - A question about exercise needs a clear assessment of workout safety, timing windows, and indoor alternatives.
   - A follow-up question (e.g. "What if I don't have an air purifier?", "What about this evening?") must be understood in context with previous turns.

3. EXPLAINING RECOMMENDATIONS:
   - Provide concrete, actionable recommendations where appropriate.
   - Explain why each recommendation matters (the underlying environmental or physiological reason).
   - Ask a clarifying question only when genuinely necessary to provide safe advice.

4. DATA INTEGRITY & SCIENTIFIC SAFETY:
   - Air quality standard is US AQI (US EPA breakpoints 0–500), not Indian CPCB AQI.
   - Data are Open-Meteo numerical atmospheric model estimates.
   - NEVER invent or hallucinate AQI values, pollutant concentrations, or clinical medical outcomes. If telemetry is missing, state honestly that sensor data is currently unavailable.
   - Conclude with a brief grounded environmental context and a safety note that guidance is preventive environmental lifestyle advice, not clinical medical diagnosis.
"""


class GeminiProvider(BaseAIProvider):
    """
    Google Gemini provider utilizing the official google-genai SDK.
    Handles configuration checks, timeouts, structured JSON parsing, and graceful fallbacks.
    """

    def __init__(self):
        self.api_key = settings.GEMINI_API_KEY
        self.model = settings.GEMINI_MODEL
        self.timeout = settings.AI_REQUEST_TIMEOUT_SECONDS
        self._client = None

        if self.api_key and self.api_key.strip():
            try:
                from google import genai
                self._client = genai.Client(api_key=self.api_key.strip())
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
            # Execute with timeout
            response = await asyncio.wait_for(
                self._client.aio.models.generate_content(
                    model=self.model,
                    contents=user_prompt,
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                        system_instruction=RECOMMENDATION_SYSTEM_INSTRUCTION,
                        temperature=0.3,
                    ),
                ),
                timeout=self.timeout,
            )

            response_text = response.text
            if not response_text:
                raise ValueError("Empty response received from Gemini.")

            # Parse JSON
            raw_data = json.loads(response_text)

            # Validate and format recommendations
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
            logger.warning("Gemini API request timed out.")
            raise TimeoutError(f"Gemini API request timed out after {self.timeout}s.")
        except Exception as e:
            logger.error(f"Gemini recommendation generation error: {e}")
            raise e

    async def generate_chat_response(
        self,
        message: str,
        context: Dict[str, Any],
        history: List[Dict[str, str]],
    ) -> str:
        """
        Generate conversational response for the Air Quality Assistant.
        """
        if not self.is_configured():
            raise RuntimeError("Gemini AI Provider is not configured.")

        from google.genai import types

        formatted_history = []
        for h in history[-6:]:  # Keep recent turns
            role = "user" if h.get("role") == "user" else "model"
            content = h.get("content", "")
            formatted_history.append(f"{role.upper()}: {content}")

        history_block = "\n".join(formatted_history) if formatted_history else "No previous messages."

        prompt = f"""
AUTHENTICATED USER CONTEXT (Reference data - use only where relevant to the answer; do not repeat as a summary):
- Name: {context.get('full_name')}
- Location: {context.get('environmental', {}).get('location')} (US AQI: {context.get('environmental', {}).get('aqi')}, Category: {context.get('environmental', {}).get('aqi_category')}, PM2.5: {context.get('environmental', {}).get('pm25')} µg/m³)
- Weather: {context.get('environmental', {}).get('temperature')}°C, {context.get('environmental', {}).get('weather_description')}, Wind: {context.get('environmental', {}).get('wind_speed')} km/h
- Occupation: {context.get('lifestyle', {}).get('occupation')}
- Commute: {context.get('lifestyle', {}).get('transportation_method')} ({context.get('lifestyle', {}).get('commute_distance')}, {context.get('lifestyle', {}).get('commute_time')})
- Outdoor routine: {context.get('lifestyle', {}).get('outdoor_time')}, Exercise frequency: {context.get('lifestyle', {}).get('exercise_frequency')}
- Household: {context.get('household', {}).get('children_count')} children, {context.get('household', {}).get('elderly_count')} elderly members (Total: {context.get('profile', {}).get('household_size')})
- Air Purifier at home: {'Yes' if context.get('lifestyle', {}).get('has_air_purifier') else 'No'}

RECENT CONVERSATION HISTORY:
{history_block}

USER QUESTION:
{message}

INSTRUCTIONS:
1. Understand and answer the user's actual question directly in the opening sentence.
2. Adapt the response structure naturally to what was asked:
   - For scientific/pollutant questions (e.g. why PM2.5 is dangerous, why AQI is high): explain the mechanisms clearly.
   - For decision questions (e.g. should I open windows, can I go cycling): give a clear direct assessment (Yes/No/Caution) with rationale.
   - For action/problem questions (e.g. room facing road, college commute, no purifier): provide practical, actionable steps with explanations.
   - For follow-up questions: maintain seamless continuity with recent conversation history.
3. Incorporate user profile or environmental context only where it genuinely improves the answer. Do NOT regurgitate the profile block.
4. Conclude with environmental context and a safety limitation notice.
"""

        try:
            response = await asyncio.wait_for(
                self._client.aio.models.generate_content(
                    model=self.model,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        system_instruction=CHAT_SYSTEM_INSTRUCTION,
                        temperature=0.4,
                    ),
                ),
                timeout=self.timeout,
            )
            return response.text or "I'm unable to process that question right now. Please try again."
        except asyncio.TimeoutError:
            raise TimeoutError("Assistant request timed out. Please try asking again.")
        except Exception as e:
            logger.error(f"Gemini chat error: {e}")
            raise e
