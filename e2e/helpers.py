"""Shared helpers for the end-to-end tests and the screenshot script."""

from __future__ import annotations

import json
import os
import socket
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BACKEND = ROOT / "backend"
DIST = ROOT / "frontend" / "dist"


def free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def wait_for(url: str, timeout: float = 20) -> None:
    end = time.time() + timeout
    while time.time() < end:
        try:
            with urllib.request.urlopen(url, timeout=1):
                return
        except Exception:
            time.sleep(0.2)
    raise RuntimeError(f"{url} did not respond within {timeout}s")


class Server:
    """The real FastAPI app (uvicorn) serving the built frontend, on a temporary database."""

    def __init__(self, db_path: Path):
        self.port = free_port()
        self.url = f"http://127.0.0.1:{self.port}"
        env = {**os.environ, "IQ_DATABASE_PATH": str(db_path), "IQ_FRONTEND_DIST": str(DIST)}
        self.proc = subprocess.Popen(
            [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", str(self.port)],
            cwd=BACKEND, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE,
        )
        wait_for(self.url + "/api/health")

    def records(self, client_id: str) -> list[dict]:
        req = urllib.request.Request(self.url + "/api/records", headers={"X-Client-Id": client_id})
        with urllib.request.urlopen(req) as r:
            return json.loads(r.read())

    def put(self, client_id: str, record: dict) -> None:
        req = urllib.request.Request(
            f"{self.url}/api/records/{record['id']}", data=json.dumps(record).encode(), method="PUT",
            headers={"X-Client-Id": client_id, "Content-Type": "application/json"},
        )
        urllib.request.urlopen(req).close()

    def stop(self) -> None:
        self.proc.terminate()
        self.proc.wait(10)


class StaticServer:
    """frontend/dist served as plain files, like GitHub Pages: no backend at all."""

    def __init__(self):
        self.port = free_port()
        self.url = f"http://127.0.0.1:{self.port}"
        self.proc = subprocess.Popen(
            [sys.executable, "-m", "http.server", str(self.port), "--bind", "127.0.0.1", "--directory", str(DIST)],
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        wait_for(self.url + "/index.html")

    def stop(self) -> None:
        self.proc.terminate()
        self.proc.wait(10)


class AnswerKey:
    """Asks a small Node process for the correct option of a question meta."""

    def __init__(self):
        self.proc = subprocess.Popen(
            ["node", str(Path(__file__).with_name("answer_key.mjs"))],
            stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, cwd=ROOT,
        )

    def __call__(self, meta: dict) -> dict:
        self.proc.stdin.write(json.dumps(meta) + "\n")
        self.proc.stdin.flush()
        out = json.loads(self.proc.stdout.readline())
        if "error" in out:
            raise RuntimeError(out["error"])
        return out

    def close(self) -> None:
        self.proc.stdin.close()
        self.proc.wait(10)


def launch(playwright):
    """Bundled Chromium if installed, otherwise the system Chrome."""
    channel = os.getenv("E2E_BROWSER_CHANNEL")
    if channel:
        return playwright.chromium.launch(channel=channel)
    try:
        return playwright.chromium.launch()
    except Exception:
        return playwright.chromium.launch(channel="chrome")


def session_state(page) -> dict:
    return page.evaluate("() => JSON.parse(sessionStorage.getItem('iq-session-v1') || '{}')")


def answer_test_question(page, key: AnswerKey, correct: bool, before_answer=None) -> None:
    """Answer the question on the test screen (handling memory questions), then press Next."""
    page.wait_for_selector("#mready, #qo .opt", timeout=10000)
    if page.locator("#mready").count():
        page.click("#mready")
        page.wait_for_selector("#qo .opt")
    st = session_state(page)
    info = key(st["metas"][st["idx"]])
    if before_answer:
        before_answer(st, info)
    j = info["a"] if correct else (info["a"] + 1) % info["n"]
    page.click(f'#qo .opt[data-j="{j}"]')
    page.click("#next")


def answer_drill_question(page, key: AnswerKey, correct: bool, hint: bool = False) -> None:
    page.wait_for_selector("#pready, #popts .opt", timeout=10000)
    if hint and page.locator("#phint").count():
        page.click("#phint")
    if page.locator("#pready").count():
        page.click("#pready")
        page.wait_for_selector("#popts .opt")
    st = session_state(page)
    s = st["ses"]
    info = key(s["metas"][s["i"]])
    j = info["a"] if correct else (info["a"] + 1) % info["n"]
    page.click(f'#popts .opt[data-j="{j}"]')
