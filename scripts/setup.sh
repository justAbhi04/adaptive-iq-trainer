#!/usr/bin/env bash
# One-time setup for macOS and Linux.
# Creates the Python virtual environment, installs Python and Node packages,
# copies .env.example to .env (if .env doesn't exist yet) and builds the frontend.
# Run from anywhere:  ./scripts/setup.sh
set -euo pipefail
cd "$(dirname "$0")/.."

PY="${PYTHON:-python3}"
if ! command -v "$PY" >/dev/null 2>&1; then
  echo "Python 3.11 or newer is required. Install it from https://www.python.org/downloads/" >&2
  exit 1
fi
"$PY" -c 'import sys; sys.exit(0 if sys.version_info >= (3, 11) else f"Python 3.11 or newer is required (found {sys.version.split()[0]}).")'

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js 22.12 or newer is required. Install the LTS version from https://nodejs.org/" >&2
  exit 1
fi
node -e 'const [a,b]=process.versions.node.split(".").map(Number); if (a<22||(a===22&&b<12)) { console.error("Node.js 22.12 or newer is required (found "+process.versions.node+")."); process.exit(1) }'

if [ ! -f .env ]; then
  cp .env.example .env
  echo "Created .env from .env.example"
fi

echo "Creating the Python virtual environment in backend/.venv ..."
"$PY" -m venv backend/.venv
backend/.venv/bin/python -m pip install --upgrade pip
backend/.venv/bin/python -m pip install -r backend/requirements-dev.txt

echo "Installing frontend packages ..."
(cd frontend && npm ci)

echo "Building the frontend ..."
(cd frontend && npm run build)

echo
echo "Setup complete. Start the app with:  ./scripts/start.sh"
