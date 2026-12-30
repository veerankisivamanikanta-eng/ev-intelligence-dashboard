import logging
from contextlib import asynccontextmanager
from datetime import datetime, timezone

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.database import check_database_connection, init_db
from app.routes import analytics as analytics_routes
from app.routes import auth as auth_routes
from app.routes import battery as battery_routes
from app.routes import charging as charging_routes
from app.routes import cybersecurity as cybersecurity_routes
from app.routes import datasets as datasets_routes
from app.routes import future_modules
from app.routes import predictions as predictions_routes

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger(__name__)
settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize PostgreSQL tables cleanly on server startup when DB is reachable."""
    if not settings.is_secret_configured:
        if settings.is_production:
            raise RuntimeError(
                "CRITICAL: Refusing to start in production with a missing or weak JWT_SECRET_KEY "
                "(must be >= 32 characters and non-placeholder)."
            )
        logger.warning(
            "JWT_SECRET_KEY is using a placeholder or weak value. "
            "Set a strong random JWT_SECRET_KEY (>= 32 chars) in backend/.env."
        )
    db_initialized = init_db()
    if db_initialized:
        logger.info("PostgreSQL schema initialized successfully.")
    else:
        logger.warning(
            "Server started, but PostgreSQL is currently unreachable. "
            "Check backend/.env and ensure the PostgreSQL service is running."
        )
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description=(
        "Backend API for **EV Intelligence — AI-Powered Smart EV Battery "
        "Management and Cybersecurity Monitoring System**. Provides PostgreSQL-backed "
        "authentication (Argon2id + JWT revocation), battery monitoring, dataset management, "
        "ML inference scaffolding, smart charging, cybersecurity anomaly detection, and analytics."
    ),
    docs_url="/docs" if settings.ENABLE_DOCS else None,
    redoc_url="/redoc" if settings.ENABLE_DOCS else None,
    openapi_url="/openapi.json" if settings.ENABLE_DOCS else None,
    lifespan=lifespan,
)

# Configure CORS for the existing React/Vite frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    """Attach baseline HTTP security headers without breaking CORS or Swagger docs."""
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


@app.exception_handler(Exception)
async def global_exception_handler(_request: Request, exc: Exception) -> JSONResponse:
    """Prevent internal stack traces from leaking in API responses."""
    logger.exception("Unhandled server exception: %s", exc.__class__.__name__)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "An unexpected internal server error occurred."},
    )


@app.get("/", tags=["Root"], summary="API Root")
def root() -> dict:
    return {
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "docs": "/docs",
        "health": "/health",
    }


@app.get("/health", tags=["Health"], summary="Live Backend & PostgreSQL Health Check")
def health_check() -> JSONResponse:
    """Return real backend and PostgreSQL connectivity status (never faked)."""
    db_status = check_database_connection()
    is_healthy = db_status["connected"]
    http_status = status.HTTP_200_OK if is_healthy else status.HTTP_503_SERVICE_UNAVAILABLE

    payload = {
        "status": "healthy" if is_healthy else "degraded",
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "environment": settings.ENVIRONMENT,
        "database": {
            "engine": "postgresql",
            "status": "connected" if is_healthy else "disconnected",
            "error": db_status["error"],
        },
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    return JSONResponse(status_code=http_status, content=payload)


app.include_router(auth_routes.router)
app.include_router(battery_routes.router)
app.include_router(cybersecurity_routes.router)
app.include_router(datasets_routes.router)
app.include_router(predictions_routes.router)
app.include_router(charging_routes.router)
app.include_router(analytics_routes.router)
app.include_router(future_modules.router)
