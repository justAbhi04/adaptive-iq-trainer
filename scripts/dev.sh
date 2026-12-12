#!/usr/bin/env bash
# Development mode: the backend with auto-reload on port 8000, and the Vite dev server
# with instant page reloads on port 5173. Open http://localhost:5173   (Ctrl+C stops both)
set -euo pipefail
cd "$(dirname "$0")/.."

if [ ! -x backend/.venv/bin/python ]; then
  echo "backend/.venv not found. Run ./scripts/setup.sh first." >&2
  exit 1
fi
(cd backend && IQ_RELOAD=1 .venv/bin/python -m app) &
BACKEND_PID=$!
trap 'kill $BACKEND_PID 2>/dev/null || true' EXIT INT TERM
cd frontend
npm run dev
