"""Enforce that the domain core only uses I/O-free stdlib modules and itself."""

import ast
from pathlib import Path

import pytest

DOMAIN_DIR = Path(__file__).resolve().parents[1] / "app" / "domain"
DOMAIN_FILES = sorted(DOMAIN_DIR.rglob("*.py"))

ALLOWED_ROOTS = {"re", "unicodedata", "dataclasses", "typing", "enum", "collections", "__future__"}
FORBIDDEN_CALLS = {"open", "print", "input", "round"}


def _imported_modules(tree: ast.AST) -> list[str]:
    modules: list[str] = []
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            modules += [alias.name for alias in node.names]
        elif isinstance(node, ast.ImportFrom):
            assert node.level == 0, "use absolute imports in app.domain"
            modules.append(node.module or "")
    return modules


def test_domain_files_exist() -> None:
    names = {p.name for p in DOMAIN_FILES}
    assert {"__init__.py", "model.py", "quotes.py", "scoring.py", "results.py"} <= names


@pytest.mark.parametrize("path", DOMAIN_FILES, ids=lambda p: p.name)
def test_domain_imports_are_pure(path: Path) -> None:
    tree = ast.parse(path.read_text(encoding="utf-8"))
    for module in _imported_modules(tree):
        root = module.split(".")[0]
        allowed = (
            root in ALLOWED_ROOTS or module == "app.domain" or module.startswith("app.domain.")
        )
        assert allowed, f"{path.name} imports {module}"


@pytest.mark.parametrize("path", DOMAIN_FILES, ids=lambda p: p.name)
def test_domain_has_no_io_calls(path: Path) -> None:
    tree = ast.parse(path.read_text(encoding="utf-8"))
    for node in ast.walk(tree):
        if isinstance(node, ast.Call) and isinstance(node.func, ast.Name):
            assert node.func.id not in FORBIDDEN_CALLS, f"{path.name} calls {node.func.id}()"
