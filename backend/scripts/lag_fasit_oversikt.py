"""Write a readable overview of the test set answer key to `fasit-oversikt.md` in the repo root.

The overview is generated from `backend/testset/fasit.json`, which is the source. Run it again
after every change to the answer key.

Usage (from `backend/`): `uv run python scripts/lag_fasit_oversikt.py`
"""

from __future__ import annotations

import json
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
FASIT_FILE = BACKEND_DIR / "testset" / "fasit.json"
OUT_FILE = BACKEND_DIR.parent / "fasit-oversikt.md"

STATUS = {"met": "✅ truffet", "partial": "🟡 delvis", "missing": "❌ mangler"}
CVS = ["C1", "C2", "C3"]


def render(fasit: dict) -> str:
    combos = {(k["annonse"], k["cv"]): k for k in fasit["kombinasjoner"]}
    lines = [
        "# Fasit for testsettet – til gjennomlesing",
        "",
        "Generert fra `backend/testset/fasit.json` med `backend/scripts/lag_fasit_oversikt.py`."
        " Fasiten er kilden: endre den, og kjør skriptet på nytt.",
        "",
        "## CV-ene",
        "",
    ]
    for cv in fasit["cver"]:
        lines.append(f"- **{cv['id']}** ({cv['fil']}, {cv['sprak']}): {cv['beskrivelse']}")
    lines += ["", "## Prinsipper fasiten følger", ""]
    lines += [f"- {p}" for p in fasit["prinsipper"]]
    for ad in fasit["annonser"]:
        lines += [
            "",
            f"## {ad['id']} {ad['arbeidsgiver']} – {ad['stilling']} ({ad['sprak']})",
            "",
            f"Kilde: {ad['url']}  ",
            f"Merknad: {ad.get('merknad', '')}",
            "",
            "| ID | Type | Krav | C1 | C2 | C3 |",
            "|---|---|---|---|---|---|",
        ]
        for req in ad["krav"]:
            kind = "**må**" if req["type"] == "must" else "bør"
            statuses = " | ".join(STATUS[combos[(ad["id"], cv)]["status"][req["id"]]] for cv in CVS)
            lines.append(f"| {req['id']} | {kind} | {req['tekst']} | {statuses} |")
        if ad.get("utelatt"):
            lines += ["", "Ikke regnet som krav: " + "; ".join(ad["utelatt"])]
        reasons = [
            (cv, req_id, text)
            for cv in CVS
            for req_id, text in combos[(ad["id"], cv)].get("begrunnelser", {}).items()
        ]
        if reasons:
            lines += ["", "Begrunnelser:", ""]
            lines += [f"- **{req_id} / {cv}:** {text}" for cv, req_id, text in reasons]
    return "\n".join(lines) + "\n"


def main() -> None:
    fasit = json.loads(FASIT_FILE.read_text(encoding="utf-8"))
    OUT_FILE.write_text(render(fasit), encoding="utf-8", newline="\n")
    print(f"Skrev {OUT_FILE}")


if __name__ == "__main__":
    main()
