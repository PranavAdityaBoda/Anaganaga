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


def test_only_our_site_may_call_the_api_from_a_browser():
    def allowed(origin):
        r = client.get("/api/health", headers={"Origin": origin})
        return r.headers.get("access-control-allow-origin")

    assert allowed("https://pranavadityaboda.github.io") == "https://pranavadityaboda.github.io"
    assert allowed("http://localhost:8123") == "http://localhost:8123"
    assert allowed("https://example.com") is None
    assert allowed("https://localhost.example.com") is None
