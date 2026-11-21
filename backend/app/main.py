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
    planner_router,
    indoor_router,
    impact_router,
    simulator_router,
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

# Security Headers Middleware
@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    return response


# CORS Middleware (secure origins without insecure wildcard credentials)
configured_origins = settings.BACKEND_CORS_ORIGINS
if isinstance(configured_origins, list):
    origins = [o for o in configured_origins if o != "*"]
    if not origins:
        origins = [
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:3000",
            "http://127.0.0.1:3000",
        ]
elif isinstance(configured_origins, str):
    origins = [o.strip() for o in configured_origins.split(",") if o.strip() and o.strip() != "*"]
    if not origins:
        origins = [
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:3000",
            "http://127.0.0.1:3000",
        ]
else:
    origins = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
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
app.include_router(planner_router, prefix=api_prefix)
app.include_router(indoor_router, prefix=api_prefix)
app.include_router(impact_router, prefix=api_prefix)
app.include_router(simulator_router, prefix=api_prefix)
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
        "version": "4.0.0",
        "status": "operational",
        "documentation": "/api/docs",
        "health_check": f"{settings.API_V1_STR}/health",
        "phase": "Phase 4 - GenAI-Powered Personalized Recommendation Engine",
        "environmental_data_source": "Open-Meteo Air Quality & Forecast APIs (CC BY 4.0)",
    }
