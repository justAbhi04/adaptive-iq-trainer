#!/usr/bin/env bash
# Build the frontend and start the server (backend + built frontend on one port).
# Then open http://localhost:8000   (Ctrl+C to stop)
set -euo pipefail
cd "$(dirname "$0")/.."

if [ ! -x backend/.venv/bin/python ]; then
  echo "backend/.venv not found. Run ./scripts/setup.sh first." >&2
  exit 1
fi
(cd frontend && npm run build)
cd backend
exec .venv/bin/python -m app
