import json
from pathlib import Path

import anthropic
import pytest
from fastapi.testclient import TestClient

from app.config import ENV_FILE, MAX_CHARS, Settings
from app.llm.anthropic_adapter import AnthropicExtractor
from app.main import create_app

# Real-mode apps build an AnthropicExtractor; the fake keeps every test off the network.
pytestmark = pytest.mark.usefixtures("fake_anthropic")


def _status(settings: Settings) -> dict:
    with TestClient(create_app(settings)) as client:
        response = client.get("/api/status")
    assert response.status_code == 200
    return response.json()


@pytest.mark.parametrize("key", ["", "   "])
def test_status_is_demo_without_usable_key(key: str) -> None:
    assert _status(Settings(anthropic_api_key=key)) == {"demo": True, "max_chars": 15000}


def test_status_is_real_with_key() -> None:
    assert _status(Settings(anthropic_api_key="sk-test")) == {"demo": False, "max_chars": 15000}


def test_missing_env_file_gives_demo(tmp_path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
    settings = Settings(_env_file=tmp_path / "does-not-exist.env")
    assert settings.anthropic_api_key == ""
    assert _status(settings) == {"demo": True, "max_chars": 15000}


def test_env_file_is_repo_root_env() -> None:
    repo_root = Path(__file__).resolve().parents[2]
    assert repo_root / ".env" == ENV_FILE
    assert Settings.model_config["env_file"] == ENV_FILE


def test_max_chars_value() -> None:
    assert MAX_CHARS == 15000


@pytest.mark.parametrize(("key", "mode"), [("", "demo"), ("sk-secret-value", "real")])
def test_startup_log_is_json_without_key(capsys: pytest.CaptureFixture[str], key, mode) -> None:
    capsys.readouterr()
    create_app(Settings(anthropic_api_key=key))
    out = capsys.readouterr().out
    lines = [line for line in out.splitlines() if line.strip()]
    assert len(lines) == 1
    assert json.loads(lines[0]) == {"event": "startup", "mode": mode}
    if key:
        assert key not in out


def test_real_mode_holds_anthropic_extractor(capsys: pytest.CaptureFixture[str]) -> None:
    key = "sk-secret-wiring-value"
    app = create_app(Settings(anthropic_api_key=key))
    assert isinstance(app.state.extractor, AnthropicExtractor)
    assert app.state.demo is False
    assert key not in capsys.readouterr().out


def test_real_client_is_blocked() -> None:
    with pytest.raises(pytest.fail.Exception):
        anthropic.Anthropic(api_key="x")
