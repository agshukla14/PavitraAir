import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .core.config import settings
from .core.database import engine, Base
from .models import (
    User,
    UserProfile,
    HouseholdMember,
    LifestylePreference,
    AirQualityRecord,
    UserActivity,
    CommunityChallenge,
)
from .routers import (
    health_router,
    auth_router,
    air_quality_router,
    weather_router,
    locations_router,
    users_router,
    recommendations_router,
    activities_router,
    community_router,
)

# Setup logging
logging.basicConfig(
    level=logging.INFO if settings.DEBUG else logging.WARNING,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("pavitraair")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan manager.
    Initializes database tables safely on startup.
    """
    logger.info("Initializing PavitraAir database schema...")
    try:
        Base.metadata.create_all(bind=engine)
        logger.info("Database tables initialized successfully.")
    except Exception as e:
        logger.warning(f"Could not auto-create database tables on startup: {e}")
    yield
    logger.info("PavitraAir backend shutting down.")


app = FastAPI(
    title=settings.PROJECT_NAME,
    description=(
        "PavitraAir API - Real-time air quality intelligence, environmental forecasting, "
        "and sustainable living platform powered by Open-Meteo APIs."
    ),
    version="2.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
    lifespan=lifespan,
)

# CORS Middleware
origins = settings.BACKEND_CORS_ORIGINS
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins if isinstance(origins, list) else ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Global Exception Handler
@app.exception_handler(Exception)
async def generic_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception on {request.method} {request.url.path}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "success": False,
            "message": "An internal server error occurred.",
            "detail": str(exc) if settings.DEBUG else None,
        },
    )


# Include Routers under /api
api_prefix = settings.API_V1_STR

app.include_router(health_router, prefix=api_prefix)
app.include_router(auth_router, prefix=api_prefix)
app.include_router(air_quality_router, prefix=api_prefix)
app.include_router(weather_router, prefix=api_prefix)
app.include_router(locations_router, prefix=api_prefix)
app.include_router(users_router, prefix=api_prefix)
app.include_router(recommendations_router, prefix=api_prefix)
app.include_router(activities_router, prefix=api_prefix)
app.include_router(community_router, prefix=api_prefix)


@app.get("/", tags=["Root"])
def root_endpoint():
    """
    Root discovery endpoint providing platform identity and documentation links.
    """
    return {
        "platform": settings.PROJECT_NAME,
        "tagline": settings.TAGLINE,
        "version": "3.0.0",
        "status": "operational",
        "documentation": "/api/docs",
        "health_check": f"{settings.API_V1_STR}/health",
        "phase": "Phase 3 - Personalized User Intelligence & Lifestyle Profiling",
        "environmental_data_source": "Open-Meteo Air Quality & Forecast APIs (CC BY 4.0)",
    }
