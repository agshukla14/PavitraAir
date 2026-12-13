import math

from hypothesis import given, settings
from hypothesis import strategies as st

from app.schemas.simulator import SimulatorScenarioRequest
from app.services.impact.impact_engine import calculate_co2_saved
from app.services.simulator.simulator_engine import calculate_scenario
from app.utils.aqi import get_us_aqi_category
from app.utils.constants import EMISSION_FACTOR_METRICS
from app.utils.cpcb_aqi import calculate_cpcb_aqi

VALID_US_AQI_CATEGORIES = {
    "Good",
    "Moderate",
    "Unhealthy for Sensitive Groups",
    "Unhealthy",
    "Very Unhealthy",
    "Hazardous",
    "Data Unavailable",
}

VALID_MODES = list(EMISSION_FACTOR_METRICS.keys())


class TestHypothesisAqiProperties:
    """Property-based testing suite validating mathematical invariances and boundary conditions."""

    @given(
        st.one_of(st.none(), st.integers(min_value=-100, max_value=1000), st.floats(min_value=-100.0, max_value=1000.0))
    )
    @settings(max_examples=100)
    def test_us_aqi_category_invariances(self, aqi_val):
        """For any numeric AQI or None, category and metadata must conform to valid schemas."""
        result = get_us_aqi_category(aqi_val)

        assert isinstance(result, dict)
        assert "category" in result
        assert "color" in result
        assert result["category"] in VALID_US_AQI_CATEGORIES
        assert result["color"].startswith("#")

    @given(st.integers(min_value=0, max_value=500), st.integers(min_value=0, max_value=500))
    @settings(max_examples=100)
    def test_us_aqi_monotonicity(self, aqi1, aqi2):
        """Higher AQI value must always map to an equal or higher severity tier."""
        severity_order = {
            "Good": 1,
            "Moderate": 2,
            "Unhealthy for Sensitive Groups": 3,
            "Unhealthy": 4,
            "Very Unhealthy": 5,
            "Hazardous": 6,
        }

        cat1 = get_us_aqi_category(aqi1)["category"]
        cat2 = get_us_aqi_category(aqi2)["category"]

        if aqi1 < aqi2:
            assert severity_order[cat1] <= severity_order[cat2]
        elif aqi1 > aqi2:
            assert severity_order[cat1] >= severity_order[cat2]

    @given(
        st.floats(min_value=0.0, max_value=500.0, allow_nan=False, allow_infinity=False),
        st.floats(min_value=0.0, max_value=500.0, allow_nan=False, allow_infinity=False),
    )
    @settings(max_examples=100)
    def test_cpcb_aqi_non_negativity_and_bounds(self, pm25, pm10):
        """CPCB calculated AQI must be non-negative and bounded within valid 0-500 scale."""
        meta = calculate_cpcb_aqi(pm25=pm25, pm10=pm10)

        assert isinstance(meta, dict)
        cpcb_aqi = meta.get("cpcb_aqi")
        if cpcb_aqi is not None:
            assert 0 <= cpcb_aqi <= 500
            assert "category" in meta
            assert meta["prominent_pollutant"] in ["PM2.5", "PM10", "Both PM2.5 and PM10", "None"]

    @given(
        st.sampled_from(VALID_MODES),
        st.sampled_from(VALID_MODES),
        st.floats(min_value=0.0, max_value=500.0, allow_nan=False, allow_infinity=False),
    )
    @settings(max_examples=100)
    def test_carbon_emission_savings_invariances(self, base_mode, switch_mode, distance):
        """
        Carbon savings calculation must be non-negative, zero for identical modes,
        and linear with distance.
        """
        savings = calculate_co2_saved(baseline_mode=base_mode, switched_mode=switch_mode, distance_km=distance)
        assert savings >= 0.0

        # Self-switch must yield zero savings
        self_savings = calculate_co2_saved(baseline_mode=base_mode, switched_mode=base_mode, distance_km=distance)
        assert self_savings == 0.0

        # Linearity check: 2 * distance should produce approximately 2 * savings
        if distance > 1.0 and savings > 0.01:
            double_savings = calculate_co2_saved(
                baseline_mode=base_mode, switched_mode=switch_mode, distance_km=distance * 2.0
            )
            assert math.isclose(double_savings, savings * 2.0, rel_tol=1e-2, abs_tol=1e-2)

    @given(
        st.floats(min_value=1.0, max_value=80.0, allow_nan=False, allow_infinity=False),
        st.integers(min_value=1, max_value=6),
        st.integers(min_value=0, max_value=6),
    )
    @settings(max_examples=100)
    def test_simulator_scenario_mathematical_consistency(self, distance, work_days, wfh_days):
        """Scenario simulation must produce consistent non-negative outcomes with reduction in [0, 100]%."""
        wfh_valid = min(wfh_days, work_days)
        req = SimulatorScenarioRequest(
            baseline_mode="petrol_car",
            target_mode="metro_rail",
            one_way_distance_km=distance,
            working_days_per_week=work_days,
            wfh_days_per_week=wfh_valid,
        )

        outcome = calculate_scenario(request=req, current_aqi=250, current_category="Very Unhealthy")

        carbon = outcome["carbon"]
        assert carbon.baseline_weekly_co2_kg >= carbon.simulated_weekly_co2_kg
        assert carbon.weekly_co2_saved_kg >= 0.0
        assert 0.0 <= carbon.percentage_co2_reduction <= 100.0

    def test_ev_per_class_factor_derivations(self):
        """Verify empirical mathematical derivations of all EV classes from CEA grid baseline."""
        from app.utils.constants import (
            CEA_GRID_EMISSION_FACTOR_KG_KWH,
            EMISSION_FACTOR_METRICS,
            EV_2W_EFFICIENCY_KWH_PER_KM,
            EV_2W_EMISSION_FACTOR_KG_PER_KM,
            EV_3W_EFFICIENCY_KWH_PER_KM,
            EV_3W_EMISSION_FACTOR_KG_PER_KM,
            EV_CAR_EFFICIENCY_KWH_PER_KM,
            EV_CAR_EMISSION_FACTOR_KG_PER_KM,
            EV_EMISSION_FACTOR_KG_PER_KM,
        )

        assert CEA_GRID_EMISSION_FACTOR_KG_KWH == 0.716
        assert EV_2W_EFFICIENCY_KWH_PER_KM == 0.030
        assert round(0.716 * 0.030, 3) == EV_2W_EMISSION_FACTOR_KG_PER_KM
        assert EV_2W_EMISSION_FACTOR_KG_PER_KM == 0.021

        assert EV_3W_EFFICIENCY_KWH_PER_KM == 0.065
        assert round(0.716 * 0.065, 3) == EV_3W_EMISSION_FACTOR_KG_PER_KM
        assert EV_3W_EMISSION_FACTOR_KG_PER_KM == 0.047

        assert EV_CAR_EFFICIENCY_KWH_PER_KM == 0.120
        assert round(0.716 * 0.120, 3) == EV_CAR_EMISSION_FACTOR_KG_PER_KM
        assert EV_CAR_EMISSION_FACTOR_KG_PER_KM == 0.086

        assert EV_EMISSION_FACTOR_KG_PER_KM == 0.053
        assert EMISSION_FACTOR_METRICS["electric_vehicle"]["factor"] == 0.053
        assert EMISSION_FACTOR_METRICS["electric_two_wheeler"]["factor"] == 0.021
        assert EMISSION_FACTOR_METRICS["electric_car"]["factor"] == 0.086
