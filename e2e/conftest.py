import pytest
from playwright.sync_api import sync_playwright

from helpers import DIST, AnswerKey, Server, StaticServer, launch


def pytest_configure(config):
    if not (DIST / "index.html").is_file():
        raise pytest.UsageError("Build the frontend first:  cd frontend && npm run build")


@pytest.fixture(scope="session")
def server(tmp_path_factory):
    s = Server(tmp_path_factory.mktemp("db") / "e2e.db")
    yield s
    s.stop()


@pytest.fixture(scope="session")
def static_server():
    s = StaticServer()
    yield s
    s.stop()


@pytest.fixture(scope="session")
def key():
    k = AnswerKey()
    yield k
    k.close()


@pytest.fixture(scope="session")
def browser():
    with sync_playwright() as p:
        b = launch(p)
        yield b
        b.close()


@pytest.fixture
def page(browser):
    """A fresh browser profile per test, so each test gets its own anonymous client id."""
    ctx = browser.new_context(viewport={"width": 1280, "height": 900})
    pg = ctx.new_page()
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    pg.errors = errors
    yield pg
    ctx.close()
    assert errors == [], f"Browser errors: {errors}"
