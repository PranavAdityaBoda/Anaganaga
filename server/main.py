import asyncio
import base64
import logging
import os
import re
import threading
import time
from collections import defaultdict, deque
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from functools import lru_cache
from ipaddress import IPv6Network, ip_address
from pathlib import Path
from typing import Annotated, Literal
from urllib.parse import urlsplit

import httpx
from fastapi import FastAPI, HTTPException, Query, Request, Response
from fastapi import Path as PathParam
from fastapi.concurrency import run_in_threadpool
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, ValidationError
from sarvamai.core.api_error import ApiError
from starlette.requests import ClientDisconnect

from server import counts, pdf, sarvam
from server.owl import answer
from server.prepare import WORD, prepare
from server.voice import read_out, words_of

app = FastAPI(title="Anaganaga", docs_url=None, redoc_url=None, openapi_url=None)
log = logging.getLogger(__name__)

OUR_SITE = "https://pranavadityaboda.github.io"
OUR_COMPUTERS = r"http://(localhost|127\.0\.0\.1)(:\d+)?"

JSON_BYTES = 100_000  # the longest question to Gooba, with its page, is well under this
UPLOADS = {"/api/photos", "/api/pdfs", "/api/hear", "/api/retell"}  # these check their own size


class SmallRequests:
    """Refuse a huge request while it arrives. FastAPI would hold all of it in memory first."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        path = scope.get("path", "")
        if scope.get("method") != "POST" or not path.startswith("/api/") or path in UPLOADS:
            return await self.app(scope, receive, send)
        try:
            data = await body(Request(scope, receive), JSON_BYTES, "That’s too long.")
        except HTTPException as error:
            refusal = JSONResponse({"detail": error.detail}, error.status_code)
            return await refusal(scope, receive, send)
        except ClientDisconnect:
            return None
        whole = [{"type": "http.request", "body": data, "more_body": False}]

        async def again():
            return whole.pop() if whole else await receive()

        return await self.app(scope, again, send)


app.add_middleware(SmallRequests)  # first, so that its refusals get the headers added below

# This stops other websites, not scripts. The daily limits protect the credit from those.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[OUR_SITE],
    allow_origin_regex=OUR_COMPUTERS,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


@app.exception_handler(RequestValidationError)
def not_understood(request: Request, error: RequestValidationError):
    """A plain answer. The usual one repeats what was sent, and fails when that isn't valid text."""
    return JSONResponse({"detail": "We couldn’t use that. Try again."}, 422)


@app.get("/api/health")
def health():
    return {"ok": True}


IST = timezone(timedelta(hours=5, minutes=30))
CLIP_TYPES = {"audio/webm": "webm", "audio/mp4": "mp4", "audio/ogg": "ogg"}
# Five seconds is far less, even when a browser ignores the bit rate we ask for.
CLIP_BYTES = 200_000
RETELL_BYTES = 800_000  # 30 seconds, with the same room
PHOTO_BYTES = 6_000_000
PDF_BYTES = 10_000_000
UPLOAD_SECONDS = 120
# What one address may ask for in a minute and in a day, and what everyone together may in a day.
# A photo costs Rs 0.50, and so does each page of a PDF. Either becomes a few pages to read. Preparing a page costs about Rs 0.10,
# or three times that when 105B has to be asked again.
# One person can finish every sign many times over within these.
LIMITS = {
    "clips": (10, 80, 400),
    "retells": (4, 15, 200),  # Rs 0.25 each
    "photos": (3, 10, 200),
    "pdfs": (2, 3, 20),
    "pages": (15, 60, 500),
    "readings": (4, 15, 100),  # about Rs 1 each
    "words": (30, 300, 2000),  # about Rs 0.02 each
    "questions": (6, 30, 400),  # to the owl, about Rs 0.02 each
    "translations": (4, 15, 100),  # up to Rs 1.20 each
    "checks": (90, 2000, 0),  # is it read yet? Free and asked every two seconds, so no shared limit
}
NOUNS = {
    "clips": "recordings",
    "retells": "story recordings",
    "photos": "photos",
    "pdfs": "PDFs",
    "pages": "page meanings",
    "readings": "page readings",
    "words": "word sounds",
    "questions": "questions",
    "translations": "translations",
    "checks": "checks on a page",
}
FALLBACK = {
    "clips": "You can still show the answer.",
    "retells": "You can still finish the book.",
    "photos": "The books on the shelves still work.",
    "pdfs": "You can still add a photo of a page.",
    "pages": "You can still read the page.",
    "readings": "You can still tap a word to hear it.",
    "words": "You can still read the page.",
    "questions": "You can still use the ready answers.",
    "translations": "You can still paste text in its own script.",
    "checks": "The books on the shelves still work.",
}
recent: dict[tuple[str, str], deque] = defaultdict(deque)
swept = 0.0  # when addresses older than a day were last removed


def visitor(request: Request) -> str:
    """The address a request came from. Render is behind Cloudflare, which sets the first header itself.

    ponytail: without that header the address can be faked, and then only the shared daily limit holds.
    """
    forwarded = request.headers.get("x-forwarded-for", "").split(",")[0].strip()
    direct = request.client.host if request.client else "unknown"
    address = request.headers.get("cf-connecting-ip") or forwarded or direct
    try:
        ip = ip_address(address)
    except ValueError:
        return address
    # One home or phone has a whole /64 of IPv6 addresses, so they count as one visitor.
    return str(IPv6Network((int(ip), 64), strict=False)) if ip.version == 6 else address


# Files we turn away don't use up a day's share, but opening them takes time, so there is a limit:
TRIES = 5  # times the day's share


def slow_down(who: str, kind: str) -> list:
    """Stop one address from using up everyone's share. Every request counts, even a bad one.

    Returns this request's entry, [when, whether it counts towards the day].
    """
    global swept
    per_minute, per_day, _ = LIMITS[kind]
    now = time.monotonic()
    if not 0 <= now - swept < 3600:
        swept = now
        for old in [
            k for k, times in list(recent.items()) if not times or now - times[-1][0] > 86400
        ]:
            recent.pop(old, None)
    times = recent[who, kind]
    while times and now - times[0][0] > 86400:
        times.popleft()
    if sum(counted for _, counted in times) >= per_day or len(times) >= per_day * TRIES:
        raise HTTPException(429, f"You’ve used today’s {NOUNS[kind]}. {FALLBACK[kind]}")
    if len(times) >= per_minute and now - times[-per_minute][0] < 60:
        raise HTTPException(429, f"That’s a lot of {NOUNS[kind]} at once. Try again in a minute.")
    entry = [now, True]
    times.append(entry)
    return entry


# A file is held in memory while it is checked, and Render's free server has little. Others wait.
# ponytail: enough stalled uploads still block the rest for UPLOAD_SECONDS. Limit them per address if that happens.
at_a_time = {"photos": asyncio.Semaphore(6), "pdfs": asyncio.Semaphore(3)}


@contextmanager
def upload(request: Request, kind: str):
    """Limit uploads. One that we turn away or Sarvam can't take doesn't count towards the visitor's day."""
    entry = slow_down(visitor(request), kind)
    try:
        yield
    except HTTPException:
        entry[1] = False
        raise


def take(kind: str) -> None:
    """Count one request against today's limit, which everyone shares."""
    most = int(os.environ.get(f"DAILY_{kind.upper()}", LIMITS[kind][2]))
    if counts.add_one(kind, datetime.now(IST).date()) > most:
        raise HTTPException(429, f"Today’s free {NOUNS[kind]} are used up. {FALLBACK[kind]}")


# The server has 40 threads, and sending a book needs one too. This leaves some free when Sarvam hangs.
sarvam_calls = threading.BoundedSemaphore(20)


@contextmanager
def one_call():
    if not sarvam_calls.acquire(blocking=False):
        raise HTTPException(503, "We’re busy right now. Try again in a minute.")
    try:
        yield
    finally:
        sarvam_calls.release()


@contextmanager
def share(kind: str):
    """Count one request, unless Sarvam refuses it or can't be reached."""
    try:
        with one_call():
            take(kind)
            yield
    except (ApiError, httpx.HTTPError, KeyError):
        counts.give_back(kind, datetime.now(IST).date())
        raise
    except (AttributeError, IndexError, TypeError, ValidationError) as error:  # an odd reply
        log.exception("Sarvam sent an unexpected reply")
        counts.give_back(kind, datetime.now(IST).date())
        raise sarvam.SarvamError("Sarvam sent an unexpected reply") from error


def counted(kind: str, call, *args):
    with share(kind):
        return call(*args)


def content_type(request: Request) -> str:
    return request.headers.get("content-type", "").split(";")[0]


async def body(request: Request, most: int, too_long: str) -> bytes:
    data = bytearray()
    try:
        async with asyncio.timeout(UPLOAD_SECONDS):
            async for part in request.stream():
                data += part
                if len(data) > most:
                    raise HTTPException(413, too_long)
    except TimeoutError:
        raise HTTPException(408, "That took too long to arrive. Try a faster connection.") from None
    return bytes(data)


async def written_down(request: Request, lang: str, kind: str, most: int, too_long: str) -> dict:
    """Turn a recording into text. The recording is not saved."""
    slow_down(visitor(request), kind)
    if lang not in sarvam.VOICES:
        raise HTTPException(422, "We can’t listen in that language yet.")
    ending = CLIP_TYPES.get(content_type(request))
    if not ending:
        raise HTTPException(415, "We can’t use this kind of recording.")
    clip = await body(request, most, too_long)
    if not clip:
        raise HTTPException(422, "We didn’t hear anything. Try again.")
    listen = sarvam.retell if kind == "retells" else sarvam.hear
    down = f"Listening isn’t working right now. {FALLBACK[kind]}"
    try:
        text = await run_in_threadpool(counted, kind, listen, clip, f"clip.{ending}", lang)
    except ApiError as error:
        log.warning("Sarvam could not transcribe a clip: %s", error.status_code)
        if error.status_code in (400, 422):
            raise HTTPException(422, f"We couldn’t use that recording. {too_long}") from None
        raise HTTPException(503, down) from None
    except SARVAM_DOWN as error:
        log.warning("Could not reach Sarvam: %s", type(error).__name__)
        raise HTTPException(503, down) from None
    if not text.strip():
        raise HTTPException(422, "We didn’t hear anything. Try again.")
    return {"text": text}


@app.post("/api/hear")
async def hear(request: Request, lang: str):
    """What someone read from a sign."""
    return await written_down(request, lang, "clips", CLIP_BYTES, "Say just the sign.")


@app.post("/api/retell")
async def retell(request: Request, lang: str):
    """A story told back by the reader."""
    return await written_down(request, lang, "retells", RETELL_BYTES, "Keep it under 30 seconds.")


def unavailable(what: str, error: Exception) -> HTTPException:
    log.warning("Sarvam could not help with %s: %s", what, type(error).__name__)
    return HTTPException(503, "This isn’t working right now. Try again in a few minutes.")


SARVAM_DOWN = (ApiError, httpx.HTTPError, sarvam.SarvamError, KeyError)  # KeyError: no API key


@app.post("/api/photos")
async def read_photo(request: Request, lang: str):
    """Start reading a photo of a page. The photo is passed on and not saved here."""
    with upload(request, "photos"):
        async with at_a_time["photos"]:
            if lang not in sarvam.VOICES:
                raise HTTPException(422, "We can’t read that language yet.")
            if content_type(request) != "image/jpeg":  # the app always sends a JPEG
                raise HTTPException(415, "We can’t use this kind of photo.")
            photo = await body(request, PHOTO_BYTES, "That photo is too big. Try a smaller one.")
            if not photo.startswith(b"\xff\xd8\xff"):
                raise HTTPException(415, "We can’t use this kind of photo.")
        return {"job": await start(photo, "page.jpg", "image/jpeg", lang, "photo")}


async def start(data: bytes, name: str, kind: str, lang: str, what: str) -> str:
    try:
        return await run_in_threadpool(
            counted, f"{what.lower()}s", sarvam.start_parse, data, name, kind, lang
        )
    except SARVAM_DOWN as error:
        if isinstance(error, ApiError) and error.status_code in (400, 422):
            raise HTTPException(422, f"We couldn’t read that {what}. Try another.") from None
        raise unavailable(f"a {what}", error) from None


@app.post("/api/pdfs")
async def read_pdf(request: Request, lang: str, first: Annotated[int, Query(ge=1)] = 1):
    """Start reading up to ten pages of a PDF. The rest of it goes nowhere, and none is saved."""
    with upload(request, "pdfs"):
        async with at_a_time["pdfs"]:
            if lang not in sarvam.VOICES:
                raise HTTPException(422, "We can’t read that language yet.")
            if content_type(request) != "application/pdf":
                raise HTTPException(415, "That file isn’t a PDF.")
            too_big = "That PDF is too big. The most we can take is 10 MB."
            data = await body(request, PDF_BYTES, too_big)
            if b"%PDF-" not in data[:1024]:
                raise HTTPException(415, "That file isn’t a PDF.")
            try:
                part, last, total = await run_in_threadpool(pdf.cut, data, first)
            except pdf.Unreadable as problem:
                raise HTTPException(422, str(problem)) from None
            except pdf.Busy:
                raise HTTPException(
                    503, "We’re busy with another PDF. Try again in a minute."
                ) from None
        job = await start(part, "book.pdf", "application/pdf", lang, "PDF")
        return {"job": job, "first": first, "last": last, "of": total}


@app.get("/api/photos/{job}")
def photo_text(request: Request, job: Annotated[str, PathParam(pattern=r"^[\w-]{8,80}$")]):
    """The text of a photo or a PDF, once it has been read. A job's name can't be guessed."""
    slow_down(visitor(request), "checks")
    try:
        with one_call():
            status, text = sarvam.parse_result(job)
    except SARVAM_DOWN as error:
        if isinstance(error, ApiError) and error.status_code in (400, 403, 404, 422):
            raise HTTPException(404, "We can’t find that page. Send it again.") from None
        raise unavailable("a page's text", error) from None
    if status in ("failed", "cancelled", "canceled", "rejected"):
        raise HTTPException(422, "We couldn’t read that. Try a sharper copy.")
    partial = status == "partially_completed"
    return {"done": partial or status == "completed", "partial": partial, "text": text}


class Page(BaseModel):
    text: str = Field(max_length=1500)
    lang: str
    sign: bool = False


@app.post("/api/pages")
def prepare_page(page: Page, request: Request):
    """English, meanings and a question for one page of a reader's own book."""
    slow_down(visitor(request), "pages")
    if page.lang not in sarvam.VOICES or not WORD.search(page.text):
        raise HTTPException(422, "There’s nothing on this page we can look up.")
    try:
        return counted("pages", prepare, page.text, page.lang, page.sign)
    except SARVAM_DOWN as error:
        raise unavailable("a page", error) from None


@app.post("/api/read")
def read_page(page: Page, request: Request):
    """One page of a reader's own book, read out loud, with the time each word starts."""
    slow_down(visitor(request), "readings")
    if page.lang not in sarvam.VOICES or not words_of(page.text, page.lang):
        raise HTTPException(422, "There’s nothing on this page we can read out.")
    try:
        audio, starts = counted("readings", read_out, page.text, page.lang)
    except SARVAM_DOWN as error:
        raise unavailable("reading a page", error) from None
    return {"audio": base64.b64encode(audio).decode(), "starts": starts}


@lru_cache(maxsize=1000)  # about 15 KB each
def word_sound(text: str, lang: str) -> bytes:
    """A saved sound costs nothing, so only a new one counts towards the day."""
    return counted("words", sarvam.speak, text, lang)


class Word(BaseModel):
    text: str = Field(max_length=60)
    lang: str


@app.post("/api/say")
def say_word(word: Word, request: Request):
    """The sound of one word."""
    slow_down(visitor(request), "words")
    if word.lang not in sarvam.VOICES or not WORD.fullmatch(word.text):
        raise HTTPException(422, "We can’t say that word.")
    try:
        return Response(word_sound(word.text, word.lang), media_type="audio/mpeg")
    except SARVAM_DOWN as error:
        raise unavailable("saying a word", error) from None


class English(BaseModel):
    text: str = Field(max_length=600)
    lang: str
    speaker: Literal["Female", "Male"]


def translated(text: str, lang: str, speaker: str) -> str:
    made = sarvam.translate(text, lang, speaker)
    # Text that repeats itself can make the model go on and on.
    if not WORD.search(made) or len(made) > 3 * len(text) + 100:
        raise sarvam.SarvamError("Sarvam sent an unusable translation")
    return made


@app.post("/api/translate")
def translate_english(english: English, request: Request):
    """A reader's own English, in the language they want to read. Neither is saved."""
    slow_down(visitor(request), "translations")
    if english.lang not in sarvam.VOICES or not re.search(r"[A-Za-z]", english.text):
        raise HTTPException(422, "Type something in English.")
    try:
        text = counted("translations", translated, english.text, english.lang, english.speaker)
    except SARVAM_DOWN as error:
        raise unavailable("a translation", error) from None
    return {"text": text}


class Question(BaseModel):
    question: str = Field(min_length=1, max_length=200)
    # The page on screen. Empty on the home page.
    title: str = Field("", max_length=200)
    text: str = Field("", max_length=1500)
    translation: str = Field("", max_length=3000)
    meanings: dict[str, str] = Field({}, max_length=300)
    # The question before this one.
    asked_before: str = Field("", max_length=200)
    answered_before: str = Field("", max_length=1000)


@app.post("/api/ask")
def ask_owl(asked: Question, request: Request):
    """Gooba's answer to a typed question. Neither is saved."""
    slow_down(visitor(request), "questions")
    page = (
        asked.model_dump(include={"title", "text", "translation", "meanings"}) if asked.text else {}
    )
    before = (
        asked.model_dump(include={"asked_before", "answered_before"}) if asked.asked_before else {}
    )
    if not asked.question.strip() or len(str(page)) > 12_000:
        raise HTTPException(422, "Type a short question.")
    try:
        return {"answer": counted("questions", answer, asked.question, page, before)}
    except SARVAM_DOWN as error:
        raise unavailable("a question", error) from None


HEADERS = {
    # Without this, browsers can keep showing an old book or page after an update.
    "Cache-Control": "no-cache",
    "Content-Security-Policy": "default-src 'self'; img-src 'self' data:; media-src 'self' blob:; base-uri 'none'; "
    "form-action 'none'; object-src 'none'; frame-ancestors 'none'",
    "Strict-Transport-Security": "max-age=31536000",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "microphone=(self), camera=(), geolocation=()",
}


def from_another_site(request: Request) -> bool:
    """Whether a page that isn't ours made this request. A script can hide this; a browser can't."""
    origin = request.headers.get("origin")
    return bool(
        origin
        and origin != OUR_SITE
        and not re.fullmatch(OUR_COMPUTERS, origin)
        and urlsplit(origin).netloc != request.headers.get("host")
    )


@app.middleware("http")
async def add_headers(request, call_next):
    api = request.url.path.startswith("/api/")
    if api and request.method == "POST" and from_another_site(request):
        response = JSONResponse({"detail": "Open Anaganaga’s own site to use this."}, 403)
    else:
        response = await call_next(request)
    if api:
        response.headers["Cache-Control"] = "no-store"
    for name, value in HEADERS.items():
        response.headers.setdefault(name, value)
    if response.status_code == 200 and request.url.path.startswith("/fonts/"):
        response.headers["Cache-Control"] = "public, max-age=2592000"  # 30 days: fonts don't change
    return response


# "html" also shows web/404.html for an unknown address. That page's links start with /Anaganaga/,
# as on GitHub Pages, so the site answers there too.
site = StaticFiles(directory=Path(__file__).parent.parent / "web", html=True)
app.mount("/Anaganaga", site)
app.mount("/", site)
