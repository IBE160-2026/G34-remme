import os
from pathlib import Path

from importlinter.cli import EXIT_STATUS_SUCCESS, lint_imports

BACKEND_DIR = Path(__file__).resolve().parents[1]


def test_import_contracts_are_kept(monkeypatch, capsys) -> None:
    monkeypatch.chdir(BACKEND_DIR)
    exit_code = lint_imports(
        config_filename=os.fspath(BACKEND_DIR / "pyproject.toml"), no_cache=True
    )
    output = capsys.readouterr().out
    assert exit_code == EXIT_STATUS_SUCCESS, output
    assert "Contracts: 3 kept, 0 broken." in output
