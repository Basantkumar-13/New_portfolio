from collections import deque
from time import monotonic

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.routes.contact import router as contact_router
from app.routes.github import router as github_router
from app.routes.leetcode import router as leetcode_router

RATE_LIMIT_WINDOW_SECONDS = 60.0
CONTACT_RATE_LIMIT_WINDOW_SECONDS = 3600.0
MAX_TRACKED_IPS = 2048


def _get_client_ip(request: Request) -> str:
    # Prefer direct peer address unless running behind a trusted reverse proxy.
    return request.client.host if request.client and request.client.host else "unknown"


def _consume_rate_limit(
    buckets: dict[str, deque[float]],
    client_ip: str,
    limit: int,
    window_seconds: float,
) -> bool:
    if limit <= 0:
        return True

    now = monotonic()
    cutoff = now - window_seconds

    if client_ip not in buckets and len(buckets) >= MAX_TRACKED_IPS:
        stale_ips = [ip for ip, ts in buckets.items() if not ts or ts[-1] <= cutoff]
        for ip in stale_ips:
            buckets.pop(ip, None)
        if len(buckets) >= MAX_TRACKED_IPS:
            oldest_ip = next(iter(buckets))
            buckets.pop(oldest_ip, None)

    bucket = buckets.setdefault(client_ip, deque())
    while bucket and bucket[0] <= cutoff:
        bucket.popleft()

    if len(bucket) >= limit:
        return False

    bucket.append(now)
    return True


def create_app() -> FastAPI:
    settings = get_settings()

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description="FastAPI backend integrating public GitHub and LeetCode developer analytics.",
        docs_url="/docs" if settings.enable_api_docs else None,
        redoc_url="/redoc" if settings.enable_api_docs else None,
        openapi_url="/openapi.json" if settings.enable_api_docs else None,
    )

    api_rate_buckets: dict[str, deque[float]] = {}
    contact_rate_buckets: dict[str, deque[float]] = {}

    @app.middleware("http")
    async def security_and_rate_limit_middleware(request: Request, call_next) -> Response:
        path = request.url.path
        client_ip = _get_client_ip(request)

        if path == "/api/contact" and request.method == "POST":
            if not _consume_rate_limit(
                contact_rate_buckets,
                client_ip,
                settings.contact_rate_limit_per_hour,
                CONTACT_RATE_LIMIT_WINDOW_SECONDS,
            ):
                return JSONResponse(
                    status_code=429,
                    content={"detail": "Too many messages sent. Please wait before trying again."},
                    headers={"Retry-After": "3600"},
                )

        if path.startswith("/api/") and path != "/api/health":
            if not _consume_rate_limit(
                api_rate_buckets,
                client_ip,
                settings.rate_limit_requests_per_minute,
                RATE_LIMIT_WINDOW_SECONDS,
            ):
                return JSONResponse(
                    status_code=429,
                    content={"detail": "Too many requests. Please slow down and try again shortly."},
                    headers={"Retry-After": "60"},
                )

        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
        if path.startswith("/api/"):
            response.headers.setdefault("Cache-Control", "no-store")
        return response

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=False,
        allow_methods=["GET", "POST"],
        allow_headers=["Accept", "Content-Type"],
    )

    app.include_router(github_router)
    app.include_router(leetcode_router)
    app.include_router(contact_router)

    @app.get("/api/health", tags=["Health"])
    async def health_check() -> dict[str, str]:
        return {"status": "ok"}

    return app


app = create_app()
