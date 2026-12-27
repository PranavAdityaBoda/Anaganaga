import base64
import io
from datetime import date

import pytest
from fastapi.testclient import TestClient
from pypdf import PdfReader, PdfWriter
from sarvamai.core.api_error import ApiError

from server import counts, main, sarvam
from server import pdf as pdfs
from server.main import app
from server.prepare import FOR_A_SIGN, PROMPT, clean, prompt_for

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


def test_fonts_are_kept_but_a_missing_one_is_not():
    font = "/fonts/anek-telugu-latin-wght-normal.woff2"
    assert "max-age=2592000" in client.get(font).headers["cache-control"]
    assert client.get("/fonts/missing.woff2").headers["cache-control"] == "no-cache"


def test_an_unknown_address_gets_a_page_with_a_way_home():
    r = client.get("/some/old/page")
    assert r.status_code == 404
    assert 'href="/Anaganaga/"' in r.text
    assert client.get("/Anaganaga/").text == client.get("/").text
    assert client.get("/Anaganaga/style.css").status_code == 200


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
    monkeypatch.setattr(counts, "used", {})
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
    counts.add_one("clips", date(2100, 1, 1))  # a new day clears the old one
    assert send().status_code == 200


def test_one_address_cannot_use_everyones_recordings(heard, monkeypatch):
    def ask(address):
        headers = {"Content-Type": "audio/webm", "CF-Connecting-IP": address}
        return client.post("/api/hear?lang=te-IN", content=b"", headers=headers).status_code

    per_minute = main.LIMITS["clips"][0]
    assert [ask("1.1.1.1") for _ in range(per_minute + 1)] == [422] * per_minute + [429]
    assert ask("2.2.2.2") == 422  # someone else is not affected
    clock = main.time.monotonic()
    monkeypatch.setattr(main.time, "monotonic", lambda: clock + 61)
    assert ask("1.1.1.1") == 422
    monkeypatch.setitem(main.LIMITS, "clips", (10, 11, 400))
    assert ask("1.1.1.1") == 429
    assert heard["calls"] == []


def test_pages_have_security_headers_and_no_api_docs():
    headers = client.get("/").headers
    assert "frame-ancestors 'none'" in headers["content-security-policy"]
    assert headers["x-content-type-options"] == "nosniff"
    assert "strict-transport-security" in headers
    assert headers["permissions-policy"] == "microphone=(self), camera=(), geolocation=()"
    assert [client.get(p).status_code for p in ("/docs", "/redoc", "/openapi.json")] == [404] * 3


JPEG = b"\xff\xd8\xff photo"


@pytest.fixture
def reader(monkeypatch):
    """Stand in for Document AI, 105B and Prism."""
    state = {"job": "job-12345678", "result": ("completed", "అమ్మ కథ."), "photos": 0, "sure": 0.9}
    state["reply"] = {
        "translation": "Mother's story.",
        "meanings": {"అమ్మ": "mother", "కథ": "tale"},
        "question": {"q": "Whose?", "options": ["a", "b", "c"], "answer": 1, "evidence": "అమ్మ"},
    }

    def give(key):
        if isinstance(state[key], Exception):
            raise state[key]
        return state[key]

    def start(*args):
        state["photos"] += 1
        state["sent"] = args
        return give("job")

    def ask_json(prompt):
        reply = give("reply")
        return reply.pop(0) if isinstance(reply, list) else reply

    def sure(text, claims):
        level = give("sure")
        return level if isinstance(level, dict) else {k: level for k in claims}

    monkeypatch.setattr(sarvam, "start_parse", start)
    monkeypatch.setattr(sarvam, "parse_result", lambda job: give("result"))
    monkeypatch.setattr(sarvam, "ask_json", ask_json)
    monkeypatch.setattr(sarvam, "sure", sure)
    monkeypatch.setattr(counts, "used", {})
    main.recent.clear()
    return state


def photo(data=JPEG, lang="te-IN"):
    return client.post(f"/api/photos?lang={lang}", content=data)


def test_a_photo_becomes_text(reader):
    assert photo().json() == {"job": "job-12345678"}
    reader["result"] = ("processing", "")
    assert client.get("/api/photos/job-12345678").json() == {
        "done": False,
        "partial": False,
        "text": "",
    }
    reader["result"] = ("completed", "అమ్మ కథ.")
    assert client.get("/api/photos/job-12345678").json() == {
        "done": True,
        "partial": False,
        "text": "అమ్మ కథ.",
    }
    reader["result"] = ("partially_completed", "అమ్మ కథ.")
    assert client.get("/api/photos/job-12345678").json()["partial"] is True
    reader["result"] = ("failed", "")
    assert client.get("/api/photos/job-12345678").status_code == 422
    reader["result"] = ApiError(status_code=404)
    assert client.get("/api/photos/job-12345678").status_code == 404
    assert client.get("/api/photos/a.b").status_code == 422


def test_bad_photos_never_reach_sarvam(reader, monkeypatch):
    monkeypatch.setitem(main.LIMITS, "photos", (9, 9, 9))
    assert photo(b"%PDF-1.7").status_code == 415
    assert photo(lang="fr-FR").status_code == 422
    assert photo(JPEG + b"x" * main.PHOTO_BYTES).status_code == 413
    assert reader["photos"] == 0


def test_photos_have_their_own_limits(reader, monkeypatch):
    monkeypatch.setitem(main.LIMITS, "photos", (9, 9, 2))
    assert [photo().status_code for _ in range(3)] == [200, 200, 429]
    assert reader["photos"] == 2
    assert prepared()["checked"]  # preparing a page is counted separately


def a_pdf(pages, password=None):
    """A PDF whose page widths are 101, 102 and so on, to tell them apart."""
    writer = PdfWriter()
    for n in range(pages):
        writer.add_blank_page(101 + n, 200)
    if password:
        writer.encrypt(password, algorithm="RC4-128")
    out = io.BytesIO()
    writer.write(out)
    return out.getvalue()


def pdf(data, first=1, lang="te-IN"):
    return client.post(f"/api/pdfs?lang={lang}&first={first}", content=data)


def test_only_the_asked_for_pages_of_a_pdf_are_read(reader, monkeypatch):
    monkeypatch.setitem(main.LIMITS, "pdfs", (9, 9, 9))

    def widths():
        data, name, kind, lang = reader["sent"]
        assert (name, kind, lang) == ("book.pdf", "application/pdf", "te-IN")
        return [int(p.mediabox.width) for p in PdfReader(io.BytesIO(data)).pages]

    assert pdf(a_pdf(3)).json() == {"job": "job-12345678", "first": 1, "last": 3, "of": 3}
    assert widths() == [101, 102, 103]
    assert pdf(a_pdf(25), first=5).json() == {
        "job": "job-12345678",
        "first": 5,
        "last": 14,
        "of": 25,
    }
    assert widths() == list(range(105, 115))
    assert pdf(a_pdf(25), first=25).json()["last"] == 25


def test_bad_pdfs_never_reach_sarvam(reader, monkeypatch):
    monkeypatch.setitem(main.LIMITS, "pdfs", (99, 99, 99))
    monkeypatch.setattr(main, "PDF_BYTES", 5000)
    assert pdf(JPEG).status_code == 415
    assert pdf(b"%PDF-1.7 broken").status_code == 422
    assert "password" in pdf(a_pdf(1, password="x")).json()["detail"]
    assert "3 pages" in pdf(a_pdf(3), first=4).json()["detail"]
    assert pdf(a_pdf(3), first=0).status_code == 422
    assert pdf(a_pdf(1), lang="fr-FR").status_code == 422
    assert pdf(a_pdf(1) + b"x" * 5000).status_code == 413
    assert reader["photos"] == 0


def test_files_we_turn_away_do_not_use_up_the_day(reader, monkeypatch):
    monkeypatch.setitem(main.LIMITS, "pdfs", (99, 1, 99))
    assert [pdf(JPEG).status_code for _ in range(2)] == [415, 415]
    assert pdf(a_pdf(1, password="x")).status_code == 422
    assert pdf(a_pdf(1)).status_code == 200
    assert pdf(a_pdf(1)).status_code == 429
    main.recent.clear()
    assert [pdf(JPEG).status_code for _ in range(6)] == [415] * 5 + [429]  # not without end


def test_pdfs_have_their_own_limits(reader, monkeypatch):
    monkeypatch.setitem(main.LIMITS, "pdfs", (9, 9, 1))
    assert [pdf(a_pdf(1)).status_code for _ in range(2)] == [200, 429]
    assert photo().status_code == 200


def prepared(text="అమ్మ కథ."):
    r = client.post("/api/pages", json={"text": text, "lang": "te-IN"})
    assert r.status_code == 200
    return r.json()


def test_prism_drops_doubtful_meanings(reader):
    fair = {"o0": 0.1, "o1": 0.9, "o2": 0.1}
    reader["sure"] = {"m0": 0.6, "m1": 0.59} | fair
    page = prepared()
    assert page["meanings"] == {"అమ్మ": "mother"}
    assert page["question"]["answer"] == 1


@pytest.mark.parametrize("scores", [(0.1, 0.59, 0.1), (0.6, 0.9, 0.1), (0.9, 0.1, 0.1)])
def test_an_unfair_question_is_dropped(reader, scores):
    reader["sure"] = {"m0": 1, "m1": 1} | {f"o{i}": s for i, s in enumerate(scores)}
    assert prepared()["question"] is None


def test_a_page_still_opens_when_prism_fails(reader):
    reader["sure"] = ApiError(status_code=500)
    page = prepared()
    assert page["checked"] is False
    assert page["meanings"] == {"అమ్మ": "mother", "కథ": "tale"}
    assert page["question"] is None


@pytest.mark.parametrize("prism", [0.9, ApiError(status_code=500)])
def test_odd_replies_from_the_model_are_made_safe(reader, prism):
    reader["sure"] = prism
    reader["reply"] = {
        "translation": ["x"],
        "meanings": {"అమ్మ": {"a": 1}, "కథ": "tale"},
        "question": {"q": "?", "options": ["a", {}, "c"], "answer": 1},
    }
    page = prepared()
    assert (page["translation"], page["question"]) == (None, None)
    assert page["meanings"] == {"కథ": "tale"}


def test_missing_meanings_are_asked_for_again(reader):
    good = reader["reply"]
    reader["reply"] = [{"translation": "x"}, {"translation": "x"}, good]
    assert prepared()["meanings"] == {"అమ్మ": "mother", "కథ": "tale"}
    reader["reply"] = [{"translation": "x"}] * 3 + [good]
    r = client.post("/api/pages", json={"text": "అమ్మ కథ.", "lang": "te-IN"})
    assert r.status_code == 503


def test_dots_do_not_count_as_meanings(reader):
    """105B once answered a Punjabi page with "..." for every word, and Prism agreed."""
    good = reader["reply"]
    dots = {"translation": "...", "meanings": {"అమ్మ": "...", "కథ": "..."}}
    reader["reply"] = [dots, good | {"translation": "..."}]
    page = prepared()
    assert page["meanings"] == {"అమ్మ": "mother", "కథ": "tale"}
    assert page["translation"] is None


def test_pages_that_cannot_be_prepared(reader):
    def ask(text):
        return client.post("/api/pages", json={"text": text, "lang": "te-IN"}).status_code

    assert ask("only English") == 422
    assert ask("అ" * 1501) == 422
    reader["reply"] = sarvam.SarvamError("no JSON")
    assert ask("అమ్మ") == 503


@pytest.fixture
def voice(reader, monkeypatch):
    """Stand in for Bulbul and Saaras. Every clip lasts a second and is timed evenly."""
    spoken = []

    def speak(text, lang):
        spoken.append(text)
        return b"m" * 16_000

    def transcribe(audio, name, lang):
        raise ApiError(status_code=400)

    monkeypatch.setattr(sarvam, "speak", speak)
    monkeypatch.setattr(main, "word_sound", speak)
    monkeypatch.setattr(sarvam, "transcribe", transcribe)
    return spoken


def test_a_long_page_is_read_in_parts_that_join_up(voice):
    text = "అమ్మ కథ. " * 40  # 360 characters, so two parts
    r = client.post("/api/read", json={"text": text, "lang": "te-IN"}).json()
    assert len(voice) == 2 and max(map(len, voice)) <= 220
    assert len(base64.b64decode(r["audio"])) == 32_000
    assert len(r["starts"]) == 80 and r["starts"] == sorted(r["starts"])
    assert r["starts"][len(voice[0].split())] == 1.0  # the second part starts where the first ends


def test_only_words_the_reader_can_tap_are_timed(voice):
    text = "అమ్మ said नमस्ते కథ"
    r = client.post("/api/read", json={"text": text, "lang": "te-IN"}).json()
    assert len(r["starts"]) == 2
    r = client.post("/api/read", json={"text": "नमस्ते only", "lang": "te-IN"})
    assert r.status_code == 422


def test_one_word_can_be_said_but_not_a_sentence(voice):
    def say(text):
        return client.post("/api/say", json={"text": text, "lang": "te-IN"})

    assert say("అమ్మ").headers["content-type"] == "audio/mpeg"
    assert [say(t).status_code for t in ("అమ్మ కథ", "hello", "అ" * 61)] == [422] * 3
    assert voice == ["అమ్మ"]


def test_one_ipv6_network_counts_as_one_visitor(voice):
    def say(n):
        where = {"cf-connecting-ip": f"2001:db8:1:2::{n:x}"}
        return client.post("/api/say", json={"text": "అమ్మ", "lang": "te-IN"}, headers=where)

    codes = [say(n).status_code for n in range(31)]
    assert codes == [200] * 30 + [429]
    other = {"cf-connecting-ip": "2001:db8:1:3::1"}
    r = client.post("/api/say", json={"text": "అమ్మ", "lang": "te-IN"}, headers=other)
    assert r.status_code == 200


def test_asking_for_a_result_again_and_again_is_slowed_down(reader, monkeypatch):
    monkeypatch.setattr(sarvam, "parse_result", lambda job: ("running", ""))
    codes = [client.get("/api/photos/job-12345").status_code for _ in range(91)]
    assert codes == [200] * 90 + [429]


@pytest.mark.parametrize("text", ["NaN", '"\\ud800"', "5"])
def test_a_broken_request_gets_a_plain_answer(reader, text):
    sent = f'{{"text": {text}, "lang": "te-IN"}}'
    r = client.post("/api/say", content=sent, headers={"content-type": "application/json"})
    assert r.status_code == 422
    assert isinstance(r.json()["detail"], str)


@pytest.mark.parametrize("reply", [{"question": "why?"}, {"meanings": ["mother"]}])
def test_a_reply_in_the_wrong_shape_is_dropped(reply):
    page = clean({"translation": "Mother."} | reply, "అమ్మ")
    assert page["question"] is None and page["meanings"] == {}


def test_a_pdf_that_takes_too_long_is_given_up(reader, monkeypatch):
    monkeypatch.setattr(pdfs, "SECONDS", 0.001)
    r = pdf(a_pdf(1))
    assert r.status_code == 422 and "too long" in r.json()["detail"]
    monkeypatch.setattr(pdfs, "SECONDS", 30)
    assert pdf(a_pdf(1)).status_code == 200  # the next one still works


def test_a_pdf_that_needs_too_much_memory_is_given_up(reader, monkeypatch):
    monkeypatch.setitem(main.LIMITS, "pdfs", (9, 9, 9))
    greedy = "import server.pdf as p; p.pages_from = lambda *_: b'x' * 10**9; p.main()"
    run = pdfs.subprocess.run
    monkeypatch.setattr(
        pdfs.subprocess, "run", lambda args, **kw: run([args[0], "-c", greedy, args[-1]], **kw)
    )
    assert pdf(a_pdf(1)).json()["detail"] == pdfs.DAMAGED


def test_a_sign_is_not_called_a_story():
    assert all(words in PROMPT for words in FOR_A_SIGN)
    assert "story" not in prompt_for("అమ్మ", "Telugu", sign=True)
    assert prompt_for("అమ్మ", "Telugu") == PROMPT.format(name="Telugu", words="అమ్మ", page="అమ్మ")
