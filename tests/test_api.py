import pytest
from fastapi.testclient import TestClient
from sarvamai.core.api_error import ApiError

from server import main, sarvam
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


@pytest.fixture
def heard(monkeypatch):
    """Stand in for Sarvam. Set heard["reply"] to a text or an error."""
    state = {"reply": "వడ.", "calls": []}

    def hear(audio, filename, lang):
        state["calls"].append((audio, filename, lang))
        if isinstance(state["reply"], Exception):
            raise state["reply"]
        return state["reply"]

    monkeypatch.setattr(sarvam, "hear", hear)
    monkeypatch.setattr(main, "used", {"day": None, "clips": 0})
    main.recent.clear()
    return state


def send(clip=b"sound", kind="audio/webm;codecs=opus", lang="te-IN"):
    return client.post(f"/api/hear?lang={lang}", content=clip, headers={"Content-Type": kind})


def test_a_recording_comes_back_as_text(heard):
    assert send().json() == {"text": "వడ."}
    assert heard["calls"] == [(b"sound", "clip.webm", "te-IN")]


def test_bad_recordings_never_reach_sarvam(heard):
    assert send(kind="text/plain").status_code == 415
    assert send(lang="fr-FR").status_code == 422
    assert send(clip=b"").status_code == 422
    assert send(clip=b"x" * (main.CLIP_BYTES + 1)).status_code == 413
    assert heard["calls"] == []


def test_silence_asks_the_reader_to_try_again(heard):
    heard["reply"] = " "
    r = send()
    assert r.status_code == 422
    assert "didn’t hear" in r.json()["detail"]


@pytest.mark.parametrize(
    ("error", "status"),
    [
        (ApiError(status_code=402), 503),
        (ApiError(status_code=429), 503),
        (ApiError(status_code=400), 422),
        (KeyError("SARVAM_API_KEY"), 503),
    ],
)
def test_sarvam_errors_get_a_plain_message(heard, error, status):
    heard["reply"] = error
    r = send()
    assert r.status_code == status
    assert "SARVAM" not in r.text


def test_recordings_stop_at_the_daily_limit(heard, monkeypatch):
    monkeypatch.setenv("DAILY_CLIPS", "2")
    assert [send().status_code for _ in range(3)] == [200, 200, 429]
    assert len(heard["calls"]) == 2
    main.used["day"] = None  # the next day
    assert send().status_code == 200


def test_one_address_cannot_use_everyones_recordings(heard, monkeypatch):
    def ask(address):
        headers = {"Content-Type": "audio/webm", "CF-Connecting-IP": address}
        return client.post("/api/hear?lang=te-IN", content=b"", headers=headers).status_code

    assert [ask("1.1.1.1") for _ in range(main.PER_MINUTE + 1)] == [422] * main.PER_MINUTE + [429]
    assert ask("2.2.2.2") == 422  # someone else is not affected
    clock = main.time.monotonic()
    monkeypatch.setattr(main.time, "monotonic", lambda: clock + 61)
    assert ask("1.1.1.1") == 422
    monkeypatch.setattr(main, "PER_DAY", 11)
    assert ask("1.1.1.1") == 429
    assert heard["calls"] == []


def test_pages_have_security_headers_and_no_api_docs():
    headers = client.get("/").headers
    assert "frame-ancestors 'none'" in headers["content-security-policy"]
    assert headers["x-content-type-options"] == "nosniff"
    assert "strict-transport-security" in headers
    assert [client.get(p).status_code for p in ("/docs", "/redoc", "/openapi.json")] == [404] * 3
