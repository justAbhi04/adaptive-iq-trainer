"""SQLite storage for saved records.

Each record belongs to an anonymous client id (one per browser) and is stored as JSON.
A new connection is opened per call, which keeps things simple and safe when FastAPI
runs requests on several threads.
"""

from __future__ import annotations

import json
import sqlite3
import time
from contextlib import contextmanager
from pathlib import Path
from typing import Iterator

SCHEMA = """
CREATE TABLE IF NOT EXISTS records (
    client_id  TEXT NOT NULL,
    id         TEXT NOT NULL,
    kind       TEXT NOT NULL,
    data       TEXT NOT NULL,
    updated_at REAL NOT NULL,
    PRIMARY KEY (client_id, id)
);
CREATE INDEX IF NOT EXISTS idx_records_client ON records (client_id);
"""


class RecordLimitError(Exception):
    """Raised when a client already has the maximum number of records."""


class RecordStore:
    def __init__(self, path: Path, max_records: int = 5000) -> None:
        self.path = Path(path)
        self.max_records = max_records
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with self._connect() as db:
            db.execute("PRAGMA journal_mode=WAL")
            db.executescript(SCHEMA)

    @contextmanager
    def _connect(self) -> Iterator[sqlite3.Connection]:
        db = sqlite3.connect(self.path, timeout=10)
        try:
            yield db
            db.commit()
        finally:
            db.close()

    def list(self, client_id: str) -> list[dict]:
        with self._connect() as db:
            rows = db.execute(
                "SELECT data FROM records WHERE client_id = ? ORDER BY updated_at", (client_id,)
            ).fetchall()
        return [json.loads(r[0]) for r in rows]

    def upsert(self, client_id: str, record: dict) -> dict:
        data = json.dumps(record, separators=(",", ":"))
        with self._connect() as db:
            exists = db.execute(
                "SELECT 1 FROM records WHERE client_id = ? AND id = ?", (client_id, record["id"])
            ).fetchone()
            if not exists:
                (count,) = db.execute("SELECT COUNT(*) FROM records WHERE client_id = ?", (client_id,)).fetchone()
                if count >= self.max_records:
                    raise RecordLimitError(f"limit of {self.max_records} records reached")
            db.execute(
                """INSERT INTO records (client_id, id, kind, data, updated_at) VALUES (?, ?, ?, ?, ?)
                   ON CONFLICT (client_id, id) DO UPDATE SET kind = excluded.kind, data = excluded.data,
                   updated_at = excluded.updated_at""",
                (client_id, record["id"], record["kind"], data, time.time()),
            )
        return record

    def delete(self, client_id: str, record_id: str) -> bool:
        with self._connect() as db:
            cur = db.execute("DELETE FROM records WHERE client_id = ? AND id = ?", (client_id, record_id))
            return cur.rowcount > 0

    def count(self, client_id: str) -> int:
        with self._connect() as db:
            (n,) = db.execute("SELECT COUNT(*) FROM records WHERE client_id = ?", (client_id,)).fetchone()
        return n
