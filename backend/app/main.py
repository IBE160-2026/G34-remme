"""App factory: reads settings, decides the mode once and wires the routes."""

import json
import logging
import sys

from fastapi import FastAPI

from app.api.routes import router
from app.config import Settings

logger = logging.getLogger("app")


class _StdoutHandler(logging.StreamHandler):
    """Writes each record as-is to the current `sys.stdout` (one JSON line per record)."""

    @property
    def stream(self):  # type: ignore[override]
        return sys.stdout

    @stream.setter
    def stream(self, _value) -> None:
        pass


def _configure_logging() -> None:
    if not any(isinstance(h, _StdoutHandler) for h in logger.handlers):
        handler = _StdoutHandler()
        handler.setFormatter(logging.Formatter("%(message)s"))
        logger.addHandler(handler)
    logger.setLevel(logging.INFO)
    logger.propagate = False
    # A dictConfig elsewhere (server or tooling) may have disabled existing loggers.
    logger.disabled = False
    for name in ("anthropic", "httpx"):
        logging.getLogger(name).setLevel(logging.WARNING)


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings if settings is not None else Settings()
    demo = settings.demo

    _configure_logging()
    logger.info(json.dumps({"event": "startup", "mode": "demo" if demo else "real"}))

    app = FastAPI(title="CV & Jobb applikasjonsassistent")
    app.state.demo = demo
    app.include_router(router)
    return app


app = create_app()
