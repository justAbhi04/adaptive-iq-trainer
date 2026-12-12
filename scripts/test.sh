#!/usr/bin/env bash
# Run every test: frontend unit tests, backend API tests and, if Playwright is
# installed, the end-to-end browser tests.
set -euo pipefail
cd "$(dirname "$0")/.."
PY=backend/.venv/bin/python

echo "== Frontend unit tests =="
(cd frontend && npm test)

echo "== Backend API tests =="
(cd backend && .venv/bin/python -m pytest)

if "$PY" -c "import playwright" 2>/dev/null; then
  echo "== End-to-end browser tests =="
  (cd frontend && npm run build)
  (cd e2e && ../backend/.venv/bin/python -m pytest)
else
  echo "(Skipping end-to-end tests: run  backend/.venv/bin/pip install -r e2e/requirements.txt  and"
  echo " backend/.venv/bin/python -m playwright install chromium  to enable them.)"
fi
