import contextlib
import time
from unittest.mock import MagicMock, patch

import pytest

from app.core.config import Settings
from app.core.database import check_database_connection, get_db
from app.core.rate_limiter import (
    InMemoryRateLimiter,
    rate_limit_ai_endpoints,
    rate_limit_auth_register,
    rate_limit_telemetry,
)


def test_core_config_database_rate_limiter():
    # Config gemini fallback validator
    f1 = Settings.validate_fallback_models('["gemini-3.5-flash", "gemini-3.6-pro"]')
    assert len(f1) == 2
    f2 = Settings.validate_fallback_models("plain-fallback-model")
    assert f2 == ["plain-fallback-model"]

    # Production validator errors
    with pytest.raises(ValueError, match="Production security violation"):
        Settings(
            ENVIRONMENT="production",
            SECRET_KEY="pavitra-air-dev-secret-key-change-in-production",
            DEBUG=False,
        )

    with pytest.raises(ValueError, match="DEBUG must be set to False"):
        Settings(
            ENVIRONMENT="production",
            SECRET_KEY="a" * 35,
            DEBUG=True,
        )

    # CORS origins parser
    assert Settings.assemble_cors_origins("http://a.com, http://b.com") == ["http://a.com", "http://b.com"]
    assert Settings.assemble_cors_origins('["http://c.com"]') == ["http://c.com"]
    assert Settings.assemble_cors_origins("[invalid json") == [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
    ]

    # Database
    is_conn, err = check_database_connection()
    assert is_conn is True
    assert err is None

    with patch("app.core.database.engine.connect", side_effect=Exception("DB down")):
        ok, error = check_database_connection()
        assert ok is False
        assert "DB down" in error

    # Database get_db generator
    gen = get_db()
    db_session = next(gen)
    assert db_session is not None

    with contextlib.suppress(StopIteration):
        next(gen)

    # Rate limiter overflow
    limiter = InMemoryRateLimiter(requests_per_minute=10)
    limiter.MAX_TRACKED_KEYS = 2
    limiter.check("key1")
    limiter.check("key2")
    limiter.check("key3")
    limiter._evict_stale_keys(time.time() - 60)
    assert len(limiter.history) <= 2

    # Rate limit telemetry & AI endpoints with cookie
    req_mock = MagicMock()
    req_mock.client.host = "192.168.1.1"
    req_mock.headers = {}
    req_mock.cookies = {}
    rate_limit_telemetry(req_mock)
    rate_limit_auth_register(req_mock)
    rate_limit_ai_endpoints(req_mock)
