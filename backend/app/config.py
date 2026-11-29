"""Application settings, read from the environment and the root `.env` file."""

from pathlib import Path

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

ENV_FILE = Path(__file__).resolve().parents[2] / ".env"

MAX_CHARS = 15000
DEFAULT_MODEL = "claude-opus-5-5"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=ENV_FILE, env_file_encoding="utf-8", extra="ignore")

    anthropic_api_key: str = ""
    anthropic_model: str = DEFAULT_MODEL

    @field_validator("anthropic_model", mode="before")
    @classmethod
    def _blank_model_is_default(cls, value: object) -> object:
        if value is None or (isinstance(value, str) and value.strip() == ""):
            return DEFAULT_MODEL
        return value.strip() if isinstance(value, str) else value

    @property
    def demo(self) -> bool:
        return self.anthropic_api_key.strip() == ""
