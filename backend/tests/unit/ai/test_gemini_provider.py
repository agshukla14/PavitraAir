import json
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.services.ai.gemini_provider import GeminiProvider


@pytest.mark.anyio
async def test_gemini_provider_unconfigured():
    provider = GeminiProvider()
    provider.api_key = ""
    provider._client = None
    assert not provider.is_configured()

    with pytest.raises(RuntimeError, match="not configured"):
        await provider.generate_recommendations({})

    with pytest.raises(RuntimeError, match="not configured"):
        await provider.generate_daily_action_plan({})

    with pytest.raises(RuntimeError, match="not configured"):
        await provider.generate_indoor_guidance({})

    with pytest.raises(RuntimeError, match="not configured"):
        await provider.generate_chat_response("hi", {}, [])


@pytest.mark.anyio
async def test_gemini_provider_model_fallback_and_errors():
    provider = GeminiProvider()
    provider.api_key = "fake-test-key"
    mock_client = MagicMock()
    provider._client = mock_client

    # Case 1: Primary fails with 503, fallback succeeds
    resp_success = MagicMock(text=json.dumps({"summary": "test", "items": []}))
    mock_client.aio.models.generate_content = AsyncMock(side_effect=[Exception("503 UNAVAILABLE"), resp_success])

    res = await provider._call_model_with_fallback("prompt", None)
    assert res == resp_success

    # Case 2: Non-retryable error raises immediately
    mock_client.aio.models.generate_content = AsyncMock(side_effect=ValueError("Bad prompt"))
    with pytest.raises(ValueError, match="Bad prompt"):
        await provider._call_model_with_fallback("prompt", None)


@pytest.mark.anyio
async def test_gemini_provider_generate_recommendations_success():
    provider = GeminiProvider()
    provider.api_key = "fake-key"
    provider._client = MagicMock()

    sample_json = {
        "summary": "Great air advice",
        "overall_status": "good",
        "recommendations": [
            {
                "id": "rec_custom_1",
                "title": "Use Metro",
                "description": "Reduces smog",
                "category": "transportation",
                "priority": "high",
                "action": "Board metro",
                "reason": "Lower emissions",
                "personalization": "Daily commuter",
                "difficulty": "easy",
                "expected_benefit": "Zero exposure",
                "time_period": "Morning",
            }
        ],
        "limitations": ["Model prediction only"],
    }
    mock_resp = MagicMock(text=json.dumps(sample_json))

    with patch.object(provider, "_call_model_with_fallback", new=AsyncMock(return_value=mock_resp)):
        res = await provider.generate_recommendations({"environmental": {"aqi": 80, "pm25": 25.0}})
        assert res.summary == "Great air advice"
        assert len(res.recommendations) == 1
        assert res.recommendations[0].title == "Use Metro"


@pytest.mark.anyio
async def test_gemini_provider_empty_and_timeout():
    provider = GeminiProvider()
    provider.api_key = "fake-key"
    provider._client = MagicMock()

    # Empty text
    with patch.object(provider, "_call_model_with_fallback", new=AsyncMock(return_value=MagicMock(text=""))):
        with pytest.raises(ValueError, match="Empty response"):
            await provider.generate_recommendations({})
        with pytest.raises(ValueError, match="Empty response"):
            await provider.generate_daily_action_plan({})
        with pytest.raises(ValueError, match="Empty response"):
            await provider.generate_indoor_guidance({})

    # Timeout
    with patch.object(provider, "_call_model_with_fallback", new=AsyncMock(side_effect=TimeoutError("Timed out"))):
        with pytest.raises(TimeoutError):
            await provider.generate_recommendations({})
        with pytest.raises(TimeoutError):
            await provider.generate_daily_action_plan({})
        with pytest.raises(TimeoutError):
            await provider.generate_indoor_guidance({})
        with pytest.raises(TimeoutError):
            await provider.generate_chat_response("hello", {}, [])


@pytest.mark.anyio
async def test_gemini_chat_response_empty_text():
    provider = GeminiProvider()
    provider.api_key = "fake-key"
    provider._client = MagicMock()

    with patch.object(provider, "_call_model_with_fallback", new=AsyncMock(return_value=MagicMock(text=None))):
        reply = await provider.generate_chat_response("What is AQI?", {}, [])
        assert "unable to process" in reply
