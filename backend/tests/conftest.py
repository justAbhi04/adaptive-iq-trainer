import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app

CLIENT = "test-client-0001"
OTHER = "test-client-0002"


@pytest.fixture
def make_client(tmp_path):
    """Build an app on a temporary database. Pass keyword arguments to override settings."""

    def _make(**overrides):
        settings = Settings(
            database_path=overrides.pop("database_path", tmp_path / "test.db"),
            frontend_dist=overrides.pop("frontend_dist", tmp_path / "no-frontend"),
            allowed_origins=overrides.pop("allowed_origins", ("http://localhost:5173",)),
            max_records_per_client=overrides.pop("max_records_per_client", 5000),
            max_record_bytes=overrides.pop("max_record_bytes", 65536),
        )
        return TestClient(create_app(settings))

    return _make


@pytest.fixture
def client(make_client):
    return make_client()
