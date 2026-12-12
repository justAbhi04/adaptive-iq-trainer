"""Settings, read from environment variables and the project's .env file."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

PROJECT_ROOT = Path(__file__).resolve().parents[2]
load_dotenv(PROJECT_ROOT / ".env")


def _path(value: str | None, default: str) -> Path:
    """Resolve a path; relative paths are taken from the project root."""
    p = Path(value or default)
    return p if p.is_absolute() else (PROJECT_ROOT / p).resolve()


def _int(value: str | None, default: int) -> int:
    try:
        return int(value) if value else default
    except ValueError:
        return default


@dataclass(frozen=True)
class Settings:
    database_path: Path
    frontend_dist: Path
    allowed_origins: tuple[str, ...]
    max_records_per_client: int
    max_record_bytes: int

    @classmethod
    def from_env(cls) -> "Settings":
        origins = os.getenv("IQ_ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
        return cls(
            database_path=_path(os.getenv("IQ_DATABASE_PATH"), "backend/data/iq_trainer.db"),
            frontend_dist=_path(os.getenv("IQ_FRONTEND_DIST"), "frontend/dist"),
            allowed_origins=tuple(o.strip() for o in origins.split(",") if o.strip()),
            max_records_per_client=_int(os.getenv("IQ_MAX_RECORDS_PER_CLIENT"), 5000),
            max_record_bytes=_int(os.getenv("IQ_MAX_RECORD_BYTES"), 65536),
        )
