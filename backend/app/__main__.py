"""Run the server: `python -m app` from the backend folder.

HOST and PORT come from the environment or the project's .env (defaults 127.0.0.1:8000).
"""

import os

import uvicorn

from . import config  # noqa: F401  (loads .env before reading HOST and PORT)


def main() -> None:
    host = os.getenv("HOST", "127.0.0.1")
    port = int(os.getenv("PORT", "8000"))
    reload = os.getenv("IQ_RELOAD", "").lower() in {"1", "true", "yes"}
    print(f"Adaptive IQ Trainer: open http://{'localhost' if host in ('127.0.0.1', '0.0.0.0') else host}:{port}")
    uvicorn.run("app.main:app", host=host, port=port, reload=reload)


if __name__ == "__main__":
    main()
