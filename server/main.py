import logging
import os
from datetime import datetime, timedelta, timezone
from pathlib import Path

import httpx
from fastapi import FastAPI, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sarvamai.core.api_error import ApiError

from server import sarvam

app = FastAPI(title="Anaganaga")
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
used = {"day": None, "clips": 0}


def take_clip() -> None:
    """Count one recording against today's limit, which everyone shares.

    A clip costs Rs 0.25 at most, so 400 a day can never cost more than Rs 100.
    ponytail: held in memory, so a restart gives a new allowance. Use a stored count if that is abused.
    """
    today = datetime.now(IST).date()
    if used["day"] != today:
        used.update(day=today, clips=0)
    if used["clips"] >= int(os.environ.get("DAILY_CLIPS", "400")):
        raise HTTPException(
            429, "Today’s free recordings are used up. You can still show the answer."
        )
    used["clips"] += 1


@app.post("/api/hear")
async def hear(request: Request, lang: str):
    """Turn one short recording into text. The recording is not saved."""
    if lang not in sarvam.VOICES:
        raise HTTPException(422, "We can’t listen in that language yet.")
    ending = CLIP_TYPES.get(request.headers.get("content-type", "").split(";")[0])
    if not ending:
        raise HTTPException(415, "We can’t use this kind of recording.")
    clip = bytearray()
    async for part in request.stream():
        clip += part
        if len(clip) > CLIP_BYTES:
            raise HTTPException(413, "That recording is too long. Say just the sign.")
    if not clip:
        raise HTTPException(422, "We didn’t hear anything. Try again.")
    take_clip()
    try:
        text = await run_in_threadpool(sarvam.hear, bytes(clip), f"clip.{ending}", lang)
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


@app.middleware("http")
async def check_for_new_files(request, call_next):
    """Without this, browsers can keep showing an old book or page after an update."""
    response = await call_next(request)
    response.headers.setdefault("Cache-Control", "no-cache")
    return response


app.mount("/", StaticFiles(directory=Path(__file__).parent.parent / "web", html=True))
