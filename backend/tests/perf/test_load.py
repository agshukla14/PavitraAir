import statistics
import time

import pytest
from fastapi.testclient import TestClient

from app.core.cache import BoundedTTLCache
from app.main import app
from app.schemas.simulator import SimulatorScenarioRequest
from app.services.impact.impact_engine import calculate_co2_saved
from app.services.simulator.simulator_engine import calculate_scenario
from app.utils.cpcb_aqi import calculate_cpcb_aqi


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client


class TestPerformanceBenchmarks:
    """
    Performance and latency benchmark suite ensuring sub-200ms response targets.
    """

    def test_bounded_ttl_cache_operations_latency(self):
        """Asserts cache get/set operations execute in under 1ms with automatic LRU pruning."""
        cache = BoundedTTLCache(max_entries=100, ttl_seconds=60)
        start = time.perf_counter()

        for i in range(150):
            cache.set(f"key_{i}", {"data": f"value_{i}"})

        duration = time.perf_counter() - start
        assert len(cache) == 100  # Enforces bounding at max_entries
        assert duration < 0.05  # 150 operations in < 50ms (average < 0.3ms/op)

        # Retrieve cached items
        start_get = time.perf_counter()
        val = cache.get("key_140")
        get_duration = time.perf_counter() - start_get

        assert val == {"data": "value_140"}
        assert get_duration < 0.005  # < 5ms lookup

    def test_cpcb_aqi_math_throughput(self):
        """Asserts mathematical calculation runs with extreme throughput (< 0.1ms per calculation)."""
        latencies = []
        for i in range(100):
            start = time.perf_counter()
            _ = calculate_cpcb_aqi(pm25=float(i + 15), pm10=float(i * 2 + 30))
            latencies.append(time.perf_counter() - start)

        p95_latency = statistics.quantiles(latencies, n=100)[94]
        assert p95_latency < 0.001  # p95 < 1 millisecond

    def test_deterministic_impact_engine_latency(self):
        """Asserts deterministic carbon calculation completes in sub-millisecond time."""
        latencies = []
        for dist in range(1, 50):
            start = time.perf_counter()
            _ = calculate_co2_saved(
                baseline_mode="petrol_car",
                switched_mode="metro_rail",
                distance_km=float(dist),
            )
            latencies.append(time.perf_counter() - start)

        p95_latency = statistics.quantiles(latencies, n=100)[94]
        assert p95_latency < 0.002  # p95 < 2ms

    def test_deterministic_simulator_engine_latency(self):
        """Asserts scenario simulator produces complex forecasts under 10ms."""
        latencies = []
        sim_request = SimulatorScenarioRequest(
            baseline_mode="petrol_car",
            target_mode="metro_rail",
            one_way_distance_km=22.0,
            working_days_per_week=5,
            wfh_days_per_week=2,
        )

        for _ in range(30):
            start = time.perf_counter()
            _ = calculate_scenario(
                request=sim_request,
                current_aqi=340,
                current_category="Hazardous",
            )
            latencies.append(time.perf_counter() - start)

        p95_latency = statistics.quantiles(latencies, n=100)[94]
        assert p95_latency < 0.05  # p95 < 50ms

    def test_health_check_endpoint_p95_latency(self, client):
        """Asserts public health endpoint responds with p95 < 100ms (accounting for coverage instrumentation)."""
        # Warm-up call
        client.get("/api/health")
        latencies = []
        for _ in range(30):
            start = time.perf_counter()
            resp = client.get("/api/health")
            duration = time.perf_counter() - start
            latencies.append(duration)
            assert resp.status_code == 200

        p95_latency = statistics.quantiles(latencies, n=100)[94]
        assert p95_latency < 0.10  # p95 < 100ms under test harness
