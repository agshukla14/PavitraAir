from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from fastapi import HTTPException

from app.core.rate_limiter import InMemoryRateLimiter
from app.services.air.air_quality_service import AirQualityService
from app.services.air.geocoding_service import GeocodingService
from app.services.air.weather_service import WeatherService


class TestServicesCoverage:
    """Targeted coverage tests for external telemetry services and rate limiting."""

    # --- AirQualityService Tests ---

    @pytest.mark.anyio
    async def test_air_quality_coordinate_validation(self):
        with pytest.raises(ValueError, match="Invalid latitude"):
            await AirQualityService.get_current_air_quality(latitude=120.0, longitude=77.0)

        with pytest.raises(ValueError, match="Invalid longitude"):
            await AirQualityService.get_current_air_quality(latitude=28.0, longitude=200.0)

    @pytest.mark.anyio
    async def test_air_quality_forecast_success_and_cache(self):
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {
            "hourly": {
                "time": ["2026-11-22T00:00", "2026-11-22T01:00"],
                "us_aqi": [120, 150],
                "pm2_5": [45.0, 55.0],
                "pm10": [80.0, 95.0],
            }
        }

        mock_client = AsyncMock()
        mock_client.get.return_value = mock_response

        with patch("app.services.air.air_quality_service.get_http_client", return_value=mock_client):
            res1 = await AirQualityService.get_air_quality_forecast(28.61, 77.20, forecast_days=2)
            assert res1["forecast_days"] == 2
            assert len(res1["hourly"]) == 2
            assert res1["hourly"][0]["us_aqi"] == 120

            # Second call should hit in-memory cache
            res2 = await AirQualityService.get_air_quality_forecast(28.61, 77.20, forecast_days=2)
            assert res2["hourly"][0]["us_aqi"] == 120
            # Mock get was called once because second was cached
            assert mock_client.get.call_count == 1

    @pytest.mark.anyio
    async def test_air_quality_forecast_api_error(self):
        mock_response = MagicMock()
        mock_response.status_code = 500
        mock_client = AsyncMock()
        mock_client.get.return_value = mock_response

        with (
            patch("app.services.air.air_quality_service.get_http_client", return_value=mock_client),
            pytest.raises(RuntimeError, match="Unable to retrieve air quality forecast"),
        ):
            await AirQualityService.get_air_quality_forecast(19.07, 72.87, forecast_days=3)

    @pytest.mark.anyio
    async def test_air_quality_history_success_and_cache(self):
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {
            "hourly": {
                "time": ["2026-11-20T00:00", "2026-11-21T00:00"],
                "us_aqi": [210, 260],
                "pm2_5": [160.0, 210.0],
                "pm10": [250.0, 310.0],
            }
        }

        mock_client = AsyncMock()
        mock_client.get.return_value = mock_response

        with patch("app.services.air.air_quality_service.get_http_client", return_value=mock_client):
            res = await AirQualityService.get_air_quality_history(28.61, 77.20, past_days=3)
            assert res["past_days"] == 3
            assert len(res["hourly"]) == 2
            assert res["hourly"][0]["category"] == "Very Unhealthy"

    @pytest.mark.anyio
    async def test_air_quality_history_api_error(self):
        mock_response = MagicMock()
        mock_response.status_code = 503
        mock_client = AsyncMock()
        mock_client.get.return_value = mock_response

        with (
            patch("app.services.air.air_quality_service.get_http_client", return_value=mock_client),
            pytest.raises(RuntimeError, match="Unable to retrieve air quality history"),
        ):
            await AirQualityService.get_air_quality_history(12.97, 77.59, past_days=2)

    # --- WeatherService Tests ---

    @pytest.mark.anyio
    async def test_weather_coordinate_validation(self):
        with pytest.raises(ValueError, match="Invalid latitude"):
            await WeatherService.get_current_weather(latitude=-95.0, longitude=77.0)

        with pytest.raises(ValueError, match="Invalid longitude"):
            await WeatherService.get_current_weather(latitude=28.0, longitude=-190.0)

    @pytest.mark.anyio
    async def test_weather_current_success_and_cache(self):
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {
            "current": {
                "temperature_2m": 22.5,
                "apparent_temperature": 21.0,
                "relative_humidity_2m": 65.0,
                "weather_code": 1,
                "wind_speed_10m": 12.0,
                "wind_direction_10m": 180.0,
                "time": "2026-11-22T12:00",
            }
        }

        mock_client = AsyncMock()
        mock_client.get.return_value = mock_response

        with patch("app.services.air.weather_service.get_http_client", return_value=mock_client):
            data1 = await WeatherService.get_current_weather(28.61, 77.20)
            assert data1["temperature"] == 22.5
            assert data1["wind_compass"] == "S"

            # Cache hit
            data2 = await WeatherService.get_current_weather(28.61, 77.20)
            assert data2["temperature"] == 22.5
            assert mock_client.get.call_count == 1

    @pytest.mark.anyio
    async def test_weather_forecast_success_and_cache(self):
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {
            "hourly": {
                "time": ["2026-11-22T00:00"],
                "temperature_2m": [18.0],
                "relative_humidity_2m": [70.0],
                "apparent_temperature": [17.5],
                "weather_code": [0],
                "wind_speed_10m": [8.0],
                "wind_direction_10m": [90.0],
            }
        }

        mock_client = AsyncMock()
        mock_client.get.return_value = mock_response

        with patch("app.services.air.weather_service.get_http_client", return_value=mock_client):
            fc = await WeatherService.get_weather_forecast(19.07, 72.87, forecast_days=2)
            assert fc["forecast_days"] == 2
            assert len(fc["hourly"]) == 1
            assert fc["hourly"][0]["weather_description"] == "Clear Sky"

    @pytest.mark.anyio
    async def test_weather_api_failure(self):
        mock_response = MagicMock()
        mock_response.status_code = 500
        mock_response.text = "Internal error"
        mock_client = AsyncMock()
        mock_client.get.return_value = mock_response

        with (
            patch("app.services.air.weather_service.get_http_client", return_value=mock_client),
            pytest.raises(RuntimeError, match="Unable to retrieve real-time weather"),
        ):
            await WeatherService.get_current_weather(13.08, 80.27)

    # --- GeocodingService Tests ---

    @pytest.mark.anyio
    async def test_geocoding_short_query_fallback(self):
        results = await GeocodingService.search("a", count=5)
        assert len(results) <= 5
        assert any(r["name"] == "New Delhi" for r in results)

    @pytest.mark.anyio
    async def test_geocoding_live_api_and_indian_priority(self):
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {
            "results": [
                {
                    "name": "Delhi",
                    "admin1": "Delhi",
                    "country": "India",
                    "country_code": "IN",
                    "latitude": 28.65,
                    "longitude": 77.23,
                },
                {
                    "name": "Delhi",
                    "admin1": "Ontario",
                    "country": "Canada",
                    "country_code": "CA",
                    "latitude": 42.85,
                    "longitude": -80.50,
                },
            ]
        }
        mock_client = AsyncMock()
        mock_client.get.return_value = mock_response

        with patch("app.services.air.geocoding_service.get_http_client", return_value=mock_client):
            results = await GeocodingService.search("Delhi", count=5)
            assert len(results) == 2
            # Indian result must be sorted first
            assert results[0]["country_code"] == "IN"

    @pytest.mark.anyio
    async def test_geocoding_offline_fallback_to_curated(self):
        mock_client = AsyncMock()
        mock_client.get.side_effect = Exception("Network unreachable")

        with patch("app.services.air.geocoding_service.get_http_client", return_value=mock_client):
            results = await GeocodingService.search("Mumbai", count=5)
            assert len(results) > 0
            assert results[0]["name"] == "Mumbai"

    # --- InMemoryRateLimiter Tests ---

    def test_rate_limiter_pruning_and_capacity_bound(self):
        limiter = InMemoryRateLimiter(requests_per_minute=5)
        limiter.MAX_TRACKED_KEYS = 50

        # Flood with 70 distinct keys
        for i in range(70):
            limiter.check(f"user_{i}")

        # Stale eviction helper check
        limiter._evict_stale_keys(window_start=float("inf"))
        assert len(limiter.history) == 0

    def test_rate_limiter_exceed_limit_raises_429(self):
        limiter = InMemoryRateLimiter(requests_per_minute=2)
        limiter.check("client_test")
        limiter.check("client_test")

        with pytest.raises(HTTPException) as exc_info:
            limiter.check("client_test")

        assert exc_info.value.status_code == 429
        assert "Retry-After" in exc_info.value.headers
