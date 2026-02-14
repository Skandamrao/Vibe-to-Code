# ──────────────────────────────────────────────────────────
#  Logger Middleware
#  Logs every incoming request with method, path, status,
#  and response time.
# ──────────────────────────────────────────────────────────

import time
import logging

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request

logger = logging.getLogger("uvicorn.access")


class LoggerMiddleware(BaseHTTPMiddleware):
    """Simple request-logging middleware."""

    async def dispatch(self, request: Request, call_next):
        start = time.perf_counter()
        response = await call_next(request)
        duration_ms = (time.perf_counter() - start) * 1000

        logger.info(
            "%s %s → %s (%.1fms)",
            request.method,
            request.url.path,
            response.status_code,
            duration_ms,
        )

        return response
