from pathlib import Path

from app.core.config import settings


def test_tests_never_touch_dev_database():
    """Assert that test execution targets an isolated test database, never backend/data/pavitraair.db."""
    backend_dir = Path(__file__).resolve().parent.parent.parent
    dev_db_file = backend_dir / "data" / "pavitraair.db"

    configured_db = settings.DATABASE_URL.replace("\\", "/").lower()
    dev_db_str = dev_db_file.as_posix().lower()

    assert dev_db_str not in configured_db, f"Tests must not use dev database: {dev_db_str}"
    assert "pytest_isolated" in configured_db or ":memory:" in configured_db
