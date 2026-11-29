"""Write the API contract to `frontend/lib/api/openapi.json` without running a server (AD-5).

Usage (from `backend/`): `uv run python scripts/export_openapi.py`
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
OPENAPI_FILE = BACKEND_DIR.parent / "frontend" / "lib" / "api" / "openapi.json"

if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))


def render_openapi() -> str:
    from app.config import Settings
    from app.main import create_app

    schema = create_app(Settings(anthropic_api_key="")).openapi()
    return json.dumps(schema, indent=2, ensure_ascii=False) + "\n"


def main() -> None:
    OPENAPI_FILE.parent.mkdir(parents=True, exist_ok=True)
    OPENAPI_FILE.write_bytes(render_openapi().encode("utf-8"))
    print(f"Wrote {OPENAPI_FILE.relative_to(BACKEND_DIR.parent).as_posix()}")


if __name__ == "__main__":
    main()
