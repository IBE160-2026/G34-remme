"""App factory: reads settings, decides the mode once and wires the routes."""

import json
import logging
import sys

from fastapi import FastAPI, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.analysis.example import EXAMPLE_DIR
from app.api.routes import router
from app.config import Settings
from app.llm.anthropic_adapter import AnthropicExtractor
from app.llm.fixture_adapter import FixtureExtractor
from app.llm.port import RequirementExtractor

logger = logging.getLogger("app")

EXAMPLE_RESPONSE = EXAMPLE_DIR / "response.json"

# Only these keys of a validation error are sent; `input`, `ctx` and `url` never are (AD-7).
_ERROR_KEYS = ("type", "loc", "msg")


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


async def _validation_error_handler(_request: Request, exc: RequestValidationError) -> JSONResponse:
    errors = [{k: e[k] for k in _ERROR_KEYS if k in e} for e in exc.errors()]
    return JSONResponse(status_code=422, content=jsonable_encoder({"detail": errors}))


def _extractor(settings: Settings) -> RequirementExtractor:
    if settings.demo:
        return FixtureExtractor(EXAMPLE_RESPONSE)
    return AnthropicExtractor(
        api_key=settings.anthropic_api_key.strip(), model=settings.anthropic_model
    )


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings if settings is not None else Settings()
    demo = settings.demo

    _configure_logging()
    logger.info(json.dumps({"event": "startup", "mode": "demo" if demo else "real"}))

    app = FastAPI(title="CV & Jobb applikasjonsassistent")
    app.state.demo = demo
    app.state.extractor = _extractor(settings)
    app.add_exception_handler(RequestValidationError, _validation_error_handler)
    app.include_router(router)
    return app


app = create_app()
