import os
import tempfile
from pathlib import Path

import pytest

# Force isolated temp SQLite DB BEFORE app or settings are imported
_TEST_DB_PATH = Path(tempfile.gettempdir()) / "pavitraair_pytest_isolated.db"
os.environ["DATABASE_URL"] = f"sqlite:///{_TEST_DB_PATH.as_posix()}"
os.environ["ENVIRONMENT"] = "testing"

from app.core.rate_limiter import ai_rate_limiter, auth_rate_limiter, telemetry_rate_limiter  # noqa: E402
from app.routers.recommendations import clear_recommendations_cache  # noqa: E402


@pytest.fixture(autouse=True)
def reset_rate_limiters():
    """Reset rate limiters and recommendation cache before and after each test."""
    ai_rate_limiter.reset()
    auth_rate_limiter.reset()
    telemetry_rate_limiter.reset()
    clear_recommendations_cache()
    yield
    ai_rate_limiter.reset()
    auth_rate_limiter.reset()
    telemetry_rate_limiter.reset()
    clear_recommendations_cache()
