import logging
import threading
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.middleware.gzip import GZipMiddleware

from .core.config import settings
from .core.database import Base, SessionLocal, engine
from .core.http_client import close_http_client, init_http_client
from .routers import (
    air_quality_router,
    auth_router,
    community_router,
    health_router,
    impact_router,
    indoor_router,
    locations_router,
    planner_router,
    recommendations_router,
    simulator_router,
    users_router,
    weather_router,
)
from .services.community import CommunityEngine

# Setup logging
logging.basicConfig(
    level=logging.INFO if settings.DEBUG else logging.WARNING,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("pavitraair")


_challenges_seeded = False
_startup_lock = threading.Lock()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan manager.
    Initializes database tables safely on startup and seeds curated challenges.
    """
    logger.info("Initializing PavitraAir database schema...")
    try:
        Base.metadata.create_all(bind=engine)
        logger.info("Database tables initialized successfully.")
    except Exception as e:
        logger.warning(f"Could not auto-create database tables on startup: {e}")

    global _challenges_seeded
    with _startup_lock:
        if not _challenges_seeded:
            try:
                with SessionLocal() as db:
                    CommunityEngine.ensure_seeded_challenges(db)
                _challenges_seeded = True
                logger.info("Community challenges seeded successfully on startup.")
            except Exception as e:
                logger.warning(f"Could not seed community challenges on startup: {e}")

    await init_http_client()
    yield
    await close_http_client()
    logger.info("PavitraAir backend shutting down.")


app = FastAPI(
    title=settings.PROJECT_NAME,
    description=(
        "PavitraAir API - Real-time air quality intelligence, environmental forecasting, "
        "and sustainable living platform powered by Open-Meteo APIs."
    ),
    version=settings.VERSION,
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
    lifespan=lifespan,
)


# Body Size Limit Middleware (DoS Prevention)
@app.middleware("http")
async def limit_request_body_size(request: Request, call_next):
    content_length = request.headers.get("content-length")
    if content_length:
        try:
            if int(content_length) > settings.BODY_SIZE_LIMIT_BYTES:
                return JSONResponse(
                    status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                    content={
                        "success": False,
                        "message": f"Request body too large. Maximum allowed size is {settings.BODY_SIZE_LIMIT_BYTES} bytes.",
                    },
                )
        except ValueError:
            pass
    return await call_next(request)


# Security Headers Middleware
@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=(self)"
    response.headers["Cross-Origin-Opener-Policy"] = "same-origin"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; "
        "script-src 'self'; "
        "style-src 'self' 'unsafe-inline'; "
        "img-src 'self' data: https:; "
        "font-src 'self' data:; "
        "connect-src 'self' https://api.open-meteo.com https://geocoding-api.open-meteo.com; "
        "frame-ancestors 'none';"
    )
    if not settings.DEBUG:
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    return response


# GZip Compression Middleware
app.add_middleware(GZipMiddleware, minimum_size=1000)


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


# Global Exception Handlers
@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    headers = exc.headers or {}
    message = exc.detail if isinstance(exc.detail, str) else "Request failed."
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "message": message,
            "detail": exc.detail,
        },
        headers=headers,
    )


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
app.include_router(community_router, prefix=api_prefix)


@app.get("/", tags=["Root"])
def root_endpoint():
    """
    Root discovery endpoint providing platform identity and documentation links.
    """
    return {
        "platform": settings.PROJECT_NAME,
        "tagline": settings.TAGLINE,
        "version": settings.VERSION,
        "status": "operational",
        "documentation": "/api/docs",
        "health_check": f"{settings.API_V1_STR}/health",
        "environmental_data_source": "Open-Meteo Air Quality & Forecast APIs (CC BY 4.0)",
    }
