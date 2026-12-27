import base64
import logging
import os
import time
from collections import defaultdict, deque
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from functools import lru_cache
from ipaddress import IPv6Network, ip_address
from pathlib import Path
from typing import Annotated

import httpx
from fastapi import FastAPI, HTTPException, Query, Request, Response
from fastapi import Path as PathParam
from fastapi.concurrency import run_in_threadpool
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from sarvamai.core.api_error import ApiError

from server import counts, pdf, sarvam
from server.prepare import WORD, prepare
from server.voice import read_out, words_of

app = FastAPI(title="Anaganaga", docs_url=None, redoc_url=None, openapi_url=None)
log = logging.getLogger(__name__)

# This stops other websites, not scripts. The daily limits protect the credit from those.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://pranavadityaboda.github.io"],
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1)(:\d+)?",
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
PHOTO_BYTES = 6_000_000
PDF_BYTES = 20_000_000
# What one address may ask for in a minute and in a day, and what everyone together may in a day.
# A photo costs Rs 0.50, and so does each page of a PDF. Either becomes a few pages to read. Preparing a page costs about Rs 0.10.
# One person can finish every sign many times over within these.
LIMITS = {
    "clips": (10, 80, 400),
    "photos": (3, 10, 100),
    "pdfs": (2, 3, 10),
    "pages": (15, 60, 500),
    "readings": (4, 15, 40),  # about Rs 1 each
    "words": (30, 300, 2000),  # about Rs 0.02 each
    "checks": (90, 2000, 0),  # is it read yet? Free and asked every two seconds, so no shared limit
}
NOUNS = {
    "clips": "recordings",
    "photos": "photos",
    "pdfs": "PDFs",
    "pages": "page meanings",
    "readings": "page readings",
    "words": "word sounds",
    "checks": "checks on a page",
}
FALLBACK = {
    "clips": "You can still show the answer.",
    "photos": "The books on the shelves still work.",
    "pdfs": "You can still add a photo of a page.",
    "pages": "You can still read the page.",
    "readings": "You can still tap a word to hear it.",
    "words": "You can still read the page.",
    "checks": "The books on the shelves still work.",
}
recent: dict[tuple[str, str], deque] = defaultdict(deque)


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
    per_minute, per_day, _ = LIMITS[kind]
    now = time.monotonic()
    if len(recent) > 5000:  # keep the list small if someone sends made-up addresses
        recent.clear()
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


@contextmanager
def upload(request: Request, kind: str):
    """Limit uploads. A file we turn away doesn't count towards the visitor's day."""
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


async def body(request: Request, most: int, too_long: str) -> bytes:
    data = bytearray()
    async for part in request.stream():
        data += part
        if len(data) > most:
            raise HTTPException(413, too_long)
    return bytes(data)


@app.post("/api/hear")
async def hear(request: Request, lang: str):
    """Turn one short recording into text. The recording is not saved."""
    slow_down(visitor(request), "clips")
    if lang not in sarvam.VOICES:
        raise HTTPException(422, "We can’t listen in that language yet.")
    ending = CLIP_TYPES.get(request.headers.get("content-type", "").split(";")[0])
    if not ending:
        raise HTTPException(415, "We can’t use this kind of recording.")
    clip = await body(request, CLIP_BYTES, "That recording is too long. Say just the sign.")
    if not clip:
        raise HTTPException(422, "We didn’t hear anything. Try again.")
    await run_in_threadpool(take, "clips")
    try:
        text = await run_in_threadpool(sarvam.hear, clip, f"clip.{ending}", lang)
    except ApiError as error:
        log.warning("Sarvam could not transcribe a clip: %s", error.status_code)
        if error.status_code in (400, 422):
            raise HTTPException(422, "We couldn’t use that recording. Try again.") from None
        raise HTTPException(
            503, "Listening isn’t working right now. You can still show the answer."
        ) from None
    except (httpx.HTTPError, KeyError) as error:  # KeyError: the server has no API key
        log.warning("Could not reach Sarvam: %s", type(error).__name__)
        raise HTTPException(
            503, "Listening isn’t working right now. You can still show the answer."
        ) from None
    if not text.strip():
        raise HTTPException(422, "We didn’t hear anything. Try again.")
    return {"text": text}


def unavailable(what: str, error: Exception) -> HTTPException:
    log.warning("Sarvam could not help with %s: %s", what, type(error).__name__)
    return HTTPException(503, "This isn’t working right now. Try again in a few minutes.")


SARVAM_DOWN = (ApiError, httpx.HTTPError, sarvam.SarvamError, KeyError)  # KeyError: no API key


@app.post("/api/photos")
async def read_photo(request: Request, lang: str):
    """Start reading a photo of a page. The photo is passed on and not saved here."""
    with upload(request, "photos"):
        if lang not in sarvam.VOICES:
            raise HTTPException(422, "We can’t read that language yet.")
        photo = await body(request, PHOTO_BYTES, "That photo is too big. Try a smaller one.")
        if not photo.startswith(b"\xff\xd8\xff"):  # the app always sends a JPEG
            raise HTTPException(415, "We can’t use this kind of photo.")
    await run_in_threadpool(take, "photos")
    return {"job": await start(photo, "page.jpg", "image/jpeg", lang, "photo")}


async def start(data: bytes, name: str, kind: str, lang: str, what: str) -> str:
    try:
        return await run_in_threadpool(sarvam.start_parse, data, name, kind, lang)
    except SARVAM_DOWN as error:
        if isinstance(error, ApiError) and error.status_code in (400, 422):
            raise HTTPException(422, f"We couldn’t read that {what}. Try another.") from None
        raise unavailable(f"a {what}", error) from None


@app.post("/api/pdfs")
async def read_pdf(request: Request, lang: str, first: Annotated[int, Query(ge=1)] = 1):
    """Start reading up to ten pages of a PDF. The rest of it goes nowhere, and none is saved."""
    with upload(request, "pdfs"):
        if lang not in sarvam.VOICES:
            raise HTTPException(422, "We can’t read that language yet.")
        data = await body(request, PDF_BYTES, "That PDF is too big. The most we can take is 20 MB.")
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
    await run_in_threadpool(take, "pdfs")
    job = await start(part, "book.pdf", "application/pdf", lang, "PDF")
    return {"job": job, "first": first, "last": last, "of": total}


@app.get("/api/photos/{job}")
def photo_text(request: Request, job: Annotated[str, PathParam(pattern=r"^[\w-]{8,80}$")]):
    """The text of a photo or a PDF, once it has been read. A job's name can't be guessed."""
    slow_down(visitor(request), "checks")
    try:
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
    take("pages")
    try:
        return prepare(page.text, page.lang, page.sign)
    except SARVAM_DOWN as error:
        raise unavailable("a page", error) from None


@app.post("/api/read")
def read_page(page: Page, request: Request):
    """One page of a reader's own book, read out loud, with the time each word starts."""
    slow_down(visitor(request), "readings")
    if page.lang not in sarvam.VOICES or not words_of(page.text, page.lang):
        raise HTTPException(422, "There’s nothing on this page we can read out.")
    take("readings")
    try:
        audio, starts = read_out(page.text, page.lang)
    except SARVAM_DOWN as error:
        raise unavailable("reading a page", error) from None
    return {"audio": base64.b64encode(audio).decode(), "starts": starts}


word_sound = lru_cache(maxsize=1000)(sarvam.speak)  # about 15 KB each


class Word(BaseModel):
    text: str = Field(max_length=60)
    lang: str


@app.post("/api/say")
def say_word(word: Word, request: Request):
    """The sound of one word."""
    slow_down(visitor(request), "words")
    if word.lang not in sarvam.VOICES or not WORD.fullmatch(word.text):
        raise HTTPException(422, "We can’t say that word.")
    take("words")
    try:
        return Response(word_sound(word.text, word.lang), media_type="audio/mpeg")
    except SARVAM_DOWN as error:
        raise unavailable("saying a word", error) from None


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


@app.middleware("http")
async def add_headers(request, call_next):
    response = await call_next(request)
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
