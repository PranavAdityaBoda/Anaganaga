from fastapi.testclient import TestClient

from server.main import app

client = TestClient(app)


def test_health():
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json() == {"ok": True}


def test_index():
    r = client.get("/")
    assert r.status_code == 200
    assert "Anaganaga" in r.text


def test_browsers_check_for_new_files():
    r = client.get("/books/te-sample/book.json")
    assert r.headers["cache-control"] == "no-cache"
