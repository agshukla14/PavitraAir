from datetime import datetime

from fastapi import APIRouter, status

from ..core.config import settings
from ..core.database import check_database_connection
from ..schemas.health import HealthResponse

router = APIRouter(prefix="/health", tags=["Health"])


@router.get(
    "",
    response_model=HealthResponse,
    status_code=status.HTTP_200_OK,
    summary="System Health & Diagnostic Check",
    description="Returns operational vitals of the PavitraAir backend, including database connectivity.",
)
def get_system_health() -> HealthResponse:
    """
    Evaluates backend health and active database connectivity.
    """
    db_connected, db_error = check_database_connection()

    return HealthResponse(
        status="healthy" if db_connected else "degraded",
        app_name=settings.PROJECT_NAME,
        tagline=settings.TAGLINE,
        version=settings.VERSION,
        environment=settings.ENVIRONMENT,
        database_connected=db_connected,
        database_error=db_error if not db_connected else None,
        timestamp=datetime.utcnow(),
    )
