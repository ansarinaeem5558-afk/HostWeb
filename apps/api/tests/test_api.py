import pytest
from fastapi.testclient import TestClient

from app import main


@pytest.fixture()
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(main, "DB_PATH", tmp_path / "hostweb-test.sqlite3")
    main.init_db()
    with TestClient(main.app) as test_client:
        yield test_client


def test_health_endpoint(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_register_and_list_repository(client):
    response = client.post(
        "/api/projects",
        json={"repository_url": "https://github.com/example/demo"},
    )
    assert response.status_code == 201
    created = response.json()
    assert created["name"] == "demo"
    assert created["status"] == "connected"

    listing = client.get("/api/projects")
    assert listing.status_code == 200
    assert listing.json()["total"] == 1
    assert listing.json()["items"][0]["id"] == created["id"]


def test_duplicate_repository_is_rejected(client):
    payload = {"repository_url": "https://github.com/example/demo"}
    assert client.post("/api/projects", json=payload).status_code == 201
    duplicate = client.post("/api/projects", json=payload)
    assert duplicate.status_code == 409


def test_non_github_repository_is_rejected(client):
    response = client.post(
        "/api/projects",
        json={"repository_url": "https://example.com/owner/repo"},
    )
    assert response.status_code == 400


def test_delete_project(client):
    created = client.post(
        "/api/projects",
        json={"repository_url": "https://github.com/example/demo"},
    ).json()
    deleted = client.delete(f"/api/projects/{created['id']}")
    assert deleted.status_code == 200
    assert deleted.json()["deleted"] is True
    assert client.get("/api/projects").json()["total"] == 0



def test_verify_public_repository(client, monkeypatch):
    class FakeResponse:
        status_code = 200

        @staticmethod
        def json():
            return {
                "private": False,
                "full_name": "example/demo",
                "default_branch": "main",
                "description": "Demo repository",
                "visibility": "public",
            }

    monkeypatch.setattr(main.httpx, "get", lambda *args, **kwargs: FakeResponse())
    response = client.get(
        "/api/repositories/verify",
        params={"repository_url": "https://github.com/example/demo"},
    )
    assert response.status_code == 200
    assert response.json()["valid"] is True
    assert response.json()["default_branch"] == "main"


def test_verify_missing_repository(client, monkeypatch):
    class FakeResponse:
        status_code = 404

        @staticmethod
        def json():
            return {}

    monkeypatch.setattr(main.httpx, "get", lambda *args, **kwargs: FakeResponse())
    response = client.get(
        "/api/repositories/verify",
        params={"repository_url": "https://github.com/example/missing"},
    )
    assert response.status_code == 404
