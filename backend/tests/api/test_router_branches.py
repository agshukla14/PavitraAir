from unittest.mock import AsyncMock, patch

import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client


class TestRoutersCoverage:
    """Targeted coverage tests for air quality, weather, locations, and simulator routers."""

    def test_air_quality_current_demo_scenario(self, client):
        resp = client.get("/api/air-quality/current?latitude=28.61&longitude=77.20&demo=true")
        assert resp.status_code == 200
        payload = resp.json()
        assert payload["success"] is True
        data = payload["data"]
        assert data["aqi"] == 385
        assert data["category"] == "Hazardous"

    def test_air_quality_current_invalid_coordinates(self, client):
        resp = client.get("/api/air-quality/current?latitude=100.0&longitude=77.20")
        assert resp.status_code == 400
        assert "Invalid latitude" in resp.json()["detail"]

    @patch("app.services.air.air_quality_service.AirQualityService.get_air_quality_forecast", new_callable=AsyncMock)
    def test_air_quality_forecast_endpoint(self, mock_fc, client):
        mock_fc.return_value = {
            "latitude": 28.61,
            "longitude": 77.20,
            "forecast_days": 3,
            "hourly": [
                {
                    "time": "2026-11-22T00:00",
                    "us_aqi": 180,
                    "category": "Unhealthy",
                    "color": "#ef4444",
                    "pm25": 110.0,
                    "pm10": 160.0,
                }
            ],
            "aqi_system": "US AQI",
            "data_source": "Open-Meteo Air Quality API",
            "data_type": "atmospheric_forecast_model",
        }

        resp = client.get("/api/air-quality/forecast?latitude=28.61&longitude=77.20&forecast_days=3")
        assert resp.status_code == 200
        data = resp.json()["data"]
        assert data["forecast_days"] == 3
        assert len(data["hourly"]) == 1

    @patch("app.services.air.air_quality_service.AirQualityService.get_air_quality_history", new_callable=AsyncMock)
    def test_air_quality_history_endpoint(self, mock_hist, client):
        mock_hist.return_value = {
            "latitude": 28.61,
            "longitude": 77.20,
            "past_days": 5,
            "hourly": [
                {
                    "time": "2026-11-18T00:00",
                    "us_aqi": 210,
                    "category": "Very Unhealthy",
                    "color": "#8b5cf6",
                    "pm25": 160.0,
                    "pm10": 240.0,
                }
            ],
            "aqi_system": "US AQI",
            "data_source": "Open-Meteo Air Quality API",
            "data_type": "historical_reanalysis_model",
        }

        resp = client.get("/api/air-quality/history?latitude=28.61&longitude=77.20&past_days=5")
        assert resp.status_code == 200
        data = resp.json()["data"]
        assert data["past_days"] == 5

    @patch("app.services.air.weather_service.WeatherService.get_current_weather", new_callable=AsyncMock)
    def test_weather_current_endpoint(self, mock_w, client):
        mock_w.return_value = {
            "latitude": 28.61,
            "longitude": 77.20,
            "temperature": 18.5,
            "apparent_temperature": 17.0,
            "humidity": 60.0,
            "wind_speed": 5.0,
            "wind_direction": 120.0,
            "wind_compass": "ESE",
            "weather_code": 2,
            "weather_description": "Partly Cloudy",
            "weather_icon": "cloud-sun",
            "recorded_at": "2026-11-22T12:00:00",
            "data_source": "Open-Meteo Weather Forecast API",
            "data_type": "atmospheric_forecast_model",
        }

        resp = client.get("/api/weather/current?latitude=28.61&longitude=77.20")
        assert resp.status_code == 200
        data = resp.json()["data"]
        assert data["temperature"] == 18.5
        assert data["wind_compass"] == "ESE"

    @patch("app.services.air.weather_service.WeatherService.get_weather_forecast", new_callable=AsyncMock)
    def test_weather_forecast_endpoint(self, mock_w_fc, client):
        mock_w_fc.return_value = {
            "latitude": 28.61,
            "longitude": 77.20,
            "forecast_days": 2,
            "hourly": [
                {
                    "time": "2026-11-22T00:00",
                    "temperature": 15.0,
                    "humidity": 70.0,
                    "wind_speed": 4.0,
                    "wind_direction": 90.0,
                    "wind_compass": "E",
                    "weather_code": 0,
                    "weather_description": "Clear Sky",
                }
            ],
            "data_source": "Open-Meteo Weather Forecast API",
            "data_type": "atmospheric_forecast_model",
        }

        resp = client.get("/api/weather/forecast?latitude=28.61&longitude=77.20&forecast_days=2")
        assert resp.status_code == 200
        data = resp.json()["data"]
        assert data["forecast_days"] == 2

    def test_locations_curated_and_search(self, client):
        resp_curated = client.get("/api/locations/default")
        assert resp_curated.status_code == 200
        curated_list = resp_curated.json()["data"]
        assert len(curated_list) >= 5
        assert any(c["name"] == "New Delhi" for c in curated_list)

        resp_search = client.get("/api/locations/search?query=Bengaluru")
        assert resp_search.status_code == 200
        search_res = resp_search.json()["data"]
        assert search_res["count"] > 0
        assert any("Bengaluru" in item["name"] for item in search_res["results"])
