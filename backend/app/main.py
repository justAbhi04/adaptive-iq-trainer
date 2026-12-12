"""FastAPI application: a small JSON API for saved results, plus the built frontend.

Endpoints
    GET    /api/health              -> {"status": "ok", "version": ...}
    GET    /api/records             -> every record for the calling client
    PUT    /api/records/{record_id} -> create or replace one record
    DELETE /api/records/{record_id} -> delete one record (no error if it was already gone)

Every /api/records call needs an X-Client-Id header: the anonymous id the browser keeps
in localStorage. It separates one browser's history from another's. It is not a login.
"""

from __future__ import annotations

import json
import re

from fastapi import Depends, FastAPI, Header, HTTPException, Path, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from . import __version__
from .config import Settings
from .database import RecordLimitError, RecordStore

KINDS = {"test", "daily", "drill", "card", "stats"}
CLIENT_ID_RE = re.compile(r"^[A-Za-z0-9-]{8,64}$")
RECORD_ID_PATTERN = r"^[A-Za-z0-9_-]{1,64}$"


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings.from_env()
    store = RecordStore(settings.database_path, settings.max_records_per_client)

    app = FastAPI(
        title="Adaptive IQ Trainer API",
        version=__version__,
        description="Stores test results, practice sessions and mistake-deck cards for the Adaptive IQ Trainer front end.",
    )
    app.state.settings = settings
    app.state.store = store

    if settings.allowed_origins:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=list(settings.allowed_origins),
            allow_methods=["GET", "PUT", "DELETE"],
            allow_headers=["Content-Type", "X-Client-Id"],
        )

    def client_id(x_client_id: str | None = Header(default=None)) -> str:
        if not x_client_id or not CLIENT_ID_RE.match(x_client_id):
            raise HTTPException(status_code=400, detail="Missing or invalid X-Client-Id header.")
        return x_client_id

    @app.get("/api/health")
    def health() -> dict:
        return {"status": "ok", "version": __version__}

    @app.get("/api/records")
    def list_records(cid: str = Depends(client_id)) -> list[dict]:
        return store.list(cid)

    @app.put("/api/records/{record_id}")
    async def put_record(
        request: Request,
        record_id: str = Path(pattern=RECORD_ID_PATTERN),
        cid: str = Depends(client_id),
    ) -> dict:
        body = await request.body()
        if len(body) > settings.max_record_bytes:
            raise HTTPException(status_code=413, detail="Record is too large.")
        try:
            record = json.loads(body)
        except (ValueError, UnicodeDecodeError):
            raise HTTPException(status_code=400, detail="Body must be valid JSON.") from None
        if not isinstance(record, dict):
            raise HTTPException(status_code=422, detail="Record must be a JSON object.")
        if record.get("id") != record_id:
            raise HTTPException(status_code=422, detail="Record id must match the URL.")
        if record.get("kind") not in KINDS:
            raise HTTPException(status_code=422, detail=f"Record kind must be one of: {', '.join(sorted(KINDS))}.")
        try:
            return store.upsert(cid, record)
        except RecordLimitError as e:
            raise HTTPException(status_code=409, detail=str(e)) from None

    @app.delete("/api/records/{record_id}", status_code=204)
    def delete_record(record_id: str = Path(pattern=RECORD_ID_PATTERN), cid: str = Depends(client_id)) -> Response:
        store.delete(cid, record_id)
        return Response(status_code=204)

    # Serve the built frontend (frontend/dist) from the same server, if it exists.
    if settings.frontend_dist.is_dir() and (settings.frontend_dist / "index.html").is_file():
        app.mount("/", StaticFiles(directory=settings.frontend_dist, html=True), name="frontend")
    else:

        @app.get("/", include_in_schema=False)
        def no_frontend() -> JSONResponse:
            return JSONResponse(
                {
                    "message": "The API is running, but the frontend has not been built yet.",
                    "fix": "Run `npm run build` in the frontend folder, or use the Vite dev server on port 5173.",
                    "expected_path": str(settings.frontend_dist),
                }
            )

    return app


app = create_app()
