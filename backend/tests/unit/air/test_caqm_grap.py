"""
Tests for Commission for Air Quality Management (CAQM) Graded Response Action Plan (GRAP)
and diurnal smog ground inversion risk window calculations.
"""

import pytest

from app.schemas.air_quality import AirQualitySummary
from app.services.air.air_quality_service import AirQualityService
from app.utils.aqi import compute_diurnal_smog_windows, get_caqm_grap_stage


class TestCaqmGrapAndDiurnalWindows:
    """Test suite for CAQM GRAP stages, diurnal smog inversions, and telemetry integration."""

    def test_caqm_grap_stage_none(self):
        res = get_caqm_grap_stage(None)
        assert res["stage"] == 0
        assert not res["is_active"]
        assert res["category"] == "Unavailable"

    def test_caqm_grap_stage_baseline(self):
        # 0 - 200: Normal baseline
        res_50 = get_caqm_grap_stage(50)
        assert res_50["stage"] == 0
        assert not res_50["is_active"]

        res_200 = get_caqm_grap_stage(200)
        assert res_200["stage"] == 0
        assert not res_200["is_active"]

    def test_caqm_grap_stage_one_poor(self):
        # 201 - 300: Stage I (Poor)
        res = get_caqm_grap_stage(250)
        assert res["stage"] == 1
        assert res["stage_name"] == "Stage I"
        assert res["category"] == "Poor"
        assert res["is_active"]
        assert any("anti-smog guns" in r.lower() or "dust" in r.lower() for r in res["key_restrictions"])

    def test_caqm_grap_stage_two_very_poor(self):
        # 301 - 400: Stage II (Very Poor)
        res = get_caqm_grap_stage(350)
        assert res["stage"] == 2
        assert res["stage_name"] == "Stage II"
        assert res["category"] == "Very Poor"
        assert res["is_active"]
        assert any("diesel generator" in r.lower() for r in res["key_restrictions"])
        assert any("parking" in r.lower() or "metro" in r.lower() for r in res["key_restrictions"])

    def test_caqm_grap_stage_three_severe(self):
        # 401 - 450: Stage III (Severe)
        res = get_caqm_grap_stage(420)
        assert res["stage"] == 3
        assert res["stage_name"] == "Stage III"
        assert res["category"] == "Severe"
        assert res["is_active"]
        assert any("bs-iii" in r.lower() or "bs-iv" in r.lower() for r in res["key_restrictions"])

    def test_caqm_grap_stage_four_severe_plus(self):
        # > 450: Stage IV (Severe+)
        res = get_caqm_grap_stage(480)
        assert res["stage"] == 4
        assert res["stage_name"] == "Stage IV"
        assert res["category"] == "Severe+"
        assert res["is_active"]
        assert any("trucks" in r.lower() or "work-from-home" in r.lower() for r in res["key_restrictions"])

    def test_diurnal_smog_windows_empty(self):
        windows = compute_diurnal_smog_windows(None)
        assert "morning_inversion_window" in windows
        assert "safest_exercise_window" in windows
        assert "evening_peak_window" in windows
        assert "school_commute_advisory" in windows
        assert "06:00" in windows["morning_inversion_window"]["window"]
        assert "12:00" in windows["safest_exercise_window"]["window"]

    def test_diurnal_smog_windows_with_hourly(self):
        hourly = [
            {"time": "2026-11-22T07:00", "us_aqi": 340},
            {"time": "2026-11-22T08:00", "us_aqi": 360},
            {"time": "2026-11-22T13:00", "us_aqi": 210},
            {"time": "2026-11-22T14:00", "us_aqi": 220},
            {"time": "2026-11-22T19:00", "us_aqi": 390},
            {"time": "2026-11-22T20:00", "us_aqi": 410},
        ]
        windows = compute_diurnal_smog_windows(hourly)
        assert windows["morning_inversion_window"]["avg_metric"] == 350.0
        assert windows["safest_exercise_window"]["avg_metric"] == 215.0
        assert windows["evening_peak_window"]["avg_metric"] == 400.0

    @pytest.mark.anyio
    async def test_air_quality_service_demo_includes_caqm_and_diurnal(self):
        res = await AirQualityService.get_current_air_quality(28.61, 77.20, demo=True)
        assert res["is_demo"]
        assert "caqm_grap" in res
        assert "diurnal_windows" in res
        assert res["caqm_grap"]["is_active"]
        assert res["caqm_grap"]["stage"] >= 2
        assert "morning_inversion_window" in res["diurnal_windows"]

        # Validate against Pydantic schema
        summary = AirQualitySummary(**res)
        assert summary.caqm_grap is not None
        assert summary.caqm_grap["is_active"]
