import base64
import io
import logging
import os
import time
from collections import defaultdict, deque
from datetime import datetime, timedelta, timezone
from functools import lru_cache
from pathlib import Path
from typing import Annotated

import httpx
from fastapi import FastAPI, HTTPException, Query, Request, Response
from fastapi import Path as PathParam
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from pypdf import PdfReader, PdfWriter
from sarvamai.core.api_error import ApiError

from server import sarvam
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


@app.get("/api/health")
def health():
    return {"ok": True}


IST = timezone(timedelta(hours=5, minutes=30))
CLIP_TYPES = {"audio/webm": "webm", "audio/mp4": "mp4", "audio/ogg": "ogg"}
# Five seconds is far less, even when a browser ignores the bit rate we ask for.
CLIP_BYTES = 200_000
PHOTO_BYTES = 6_000_000
PDF_BYTES = 20_000_000
PDF_PAGES = 10  # read from one PDF at a time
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
}
NOUNS = {
    "clips": "recordings",
    "photos": "photos",
    "pdfs": "PDFs",
    "pages": "page meanings",
    "readings": "page readings",
    "words": "word sounds",
}
FALLBACK = {
    "clips": "You can still show the answer.",
    "photos": "The books on the shelves still work.",
    "pdfs": "You can still add a photo of a page.",
    "pages": "You can still read the page.",
    "readings": "You can still tap a word to hear it.",
    "words": "You can still read the page.",
}
used = {"day": None}
recent: dict[tuple[str, str], deque] = defaultdict(deque)


def visitor(request: Request) -> str:
    """The address a request came from. Render is behind Cloudflare, which sets the first header itself.

    ponytail: without that header the address can be faked, and then only the shared daily limit holds.
    """
    forwarded = request.headers.get("x-forwarded-for", "").split(",")[0].strip()
    direct = request.client.host if request.client else "unknown"
    return request.headers.get("cf-connecting-ip") or forwarded or direct


def slow_down(who: str, kind: str) -> None:
    """Stop one address from using up everyone's share. Every request counts, even a bad one."""
    per_minute, per_day, _ = LIMITS[kind]
    now = time.monotonic()
    if len(recent) > 5000:  # keep the list small if someone sends made-up addresses
        recent.clear()
    times = recent[who, kind]
    while times and now - times[0] > 86400:
        times.popleft()
    if len(times) >= per_day:
        raise HTTPException(429, f"You’ve used today’s {NOUNS[kind]}. {FALLBACK[kind]}")
    if len(times) >= per_minute and now - times[-per_minute] < 60:
        raise HTTPException(429, f"That’s a lot of {NOUNS[kind]} at once. Try again in a minute.")
    times.append(now)


def take(kind: str) -> None:
    """Count one request against today's limit, which everyone shares.

    ponytail: held in memory, so a restart gives a new allowance. Use a stored count if that is abused.
    """
    today = datetime.now(IST).date()
    if used["day"] != today:
        used.clear()
        used["day"] = today
    if used.get(kind, 0) >= int(os.environ.get(f"DAILY_{kind.upper()}", LIMITS[kind][2])):
        raise HTTPException(429, f"Today’s free {NOUNS[kind]} are used up. {FALLBACK[kind]}")
    used[kind] = used.get(kind, 0) + 1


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
    take("clips")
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
    slow_down(visitor(request), "photos")
    if lang not in sarvam.VOICES:
        raise HTTPException(422, "We can’t read that language yet.")
    photo = await body(request, PHOTO_BYTES, "That photo is too big. Try a smaller one.")
    if not photo.startswith(b"\xff\xd8\xff"):  # the app always sends a JPEG
        raise HTTPException(415, "We can’t use this kind of photo.")
    take("photos")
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
    slow_down(visitor(request), "pdfs")
    if lang not in sarvam.VOICES:
        raise HTTPException(422, "We can’t read that language yet.")
    data = await body(request, PDF_BYTES, "That PDF is too big. The most we can take is 20 MB.")
    if b"%PDF-" not in data[:1024]:
        raise HTTPException(415, "That file isn’t a PDF.")
    part, last, total = await run_in_threadpool(cut, data, first)
    take("pdfs")
    job = await start(part, "book.pdf", "application/pdf", lang, "PDF")
    return {"job": job, "first": first, "last": last, "of": total}


def cut(data: bytes, first: int) -> tuple[bytes, int, int]:
    """The asked-for pages as a PDF of their own, the last one's number, and how many there were."""
    try:
        book = PdfReader(io.BytesIO(data))
        if book.is_encrypted:
            raise HTTPException(422, "That PDF is locked with a password. Try one that isn’t.")
        total = len(book.pages)
        if first > total:
            pages = f"{total} page{'' if total == 1 else 's'}"
            raise HTTPException(422, f"That PDF has only {pages}. Start from an earlier one.")
        last = min(first + PDF_PAGES - 1, total)
        part = PdfWriter()
        for n in range(first - 1, last):
            part.add_page(book.pages[n])
        out = io.BytesIO()
        part.write(out)
    except HTTPException:
        raise
    except Exception as error:  # noqa: BLE001, a damaged file can fail in any way
        log.warning("Could not open a PDF: %s", type(error).__name__)
        raise HTTPException(422, "We couldn’t open that PDF. Try another copy.") from None
    return out.getvalue(), last, total


@app.get("/api/photos/{job}")
def photo_text(job: Annotated[str, PathParam(pattern=r"^[\w-]{8,80}$")]):
    """The text of a photo or a PDF, once it has been read. A job's name can't be guessed."""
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


@app.post("/api/pages")
def prepare_page(page: Page, request: Request):
    """English, meanings and a question for one page of a reader's own book."""
    slow_down(visitor(request), "pages")
    if page.lang not in sarvam.VOICES or not WORD.search(page.text):
        raise HTTPException(422, "There’s nothing on this page we can look up.")
    take("pages")
    try:
        return prepare(page.text, page.lang)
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
    return response


app.mount("/", StaticFiles(directory=Path(__file__).parent.parent / "web", html=True))
