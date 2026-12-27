"""A page read out loud, with the time each word is spoken."""

import logging
import re
from concurrent.futures import ThreadPoolExecutor
from difflib import SequenceMatcher

import httpx
from sarvamai.core.api_error import ApiError

from server import sarvam
from server.prepare import WORD

log = logging.getLogger(__name__)

BLOCKS = {
    "te-IN": 0xC00,
    "kn-IN": 0xC80,
    "ta-IN": 0xB80,
    "hi-IN": 0x900,
    "mr-IN": 0x900,
    "pa-IN": 0xA00,
    "ml-IN": 0xD00,
    "gu-IN": 0xA80,
    "or-IN": 0xB00,
    "bn-IN": 0x980,
}
PART = 220  # characters, about 20 seconds. Saaras times the words of clips up to 30 seconds.
BYTES_PER_SECOND = 16_000  # Bulbul's MP3s are always 128 kbit/s


def words_of(text: str, lang: str) -> list[str]:
    """The words written in the language's own script, which are the ones the reader can tap."""
    block = range(BLOCKS[lang], BLOCKS[lang] + 0x80)
    return [w for w in WORD.findall(text) if any(ord(c) in block for c in w)]


def word_starts(words: list[str], heard: list[dict]) -> list[float]:
    """When each word of a page is spoken, from the words Saaras heard in the page clip.

    Saaras may join, split or respell a word, so the two texts are matched letter by letter
    and a letter it missed gets a time between its neighbours.
    """
    said, clock = "", []
    for h in heard:
        word = "".join(WORD.findall(h["text"]))
        step = (h["end"] - h["start"]) / max(len(word), 1)
        clock += [h["start"] + i * step for i in range(len(word))]
        said += word
    text = "".join(words)
    blocks = SequenceMatcher(None, text, said, autojunk=False).get_matching_blocks()
    known = [(b.a + i, clock[b.b + i]) for b in blocks for i in range(b.size)]
    known = [(0, 0.0), *known, (len(text), heard[-1]["end"])]
    starts, at = [], 0
    for word in words:
        a, before = max(k for k in known if k[0] <= at)
        b, after = min(k for k in known if k[0] >= at)
        starts.append(round(before + (after - before) * (at - a) / max(b - a, 1), 2))
        at += len(word)
    return starts


def parts_of(text: str) -> list[str]:
    """Split a page into parts short enough to time, at the ends of sentences where possible."""
    parts = [""]
    for sentence in re.findall(r"[^.।॥!?]+[.।॥!?”’\"')]*", " ".join(text.split())) or [text]:
        pieces = [sentence] if len(sentence) <= PART else re.findall(r"\S+\s*", sentence)
        for piece in pieces:
            if parts[-1] and len(parts[-1]) + len(piece) > PART:
                parts.append("")
            parts[-1] += piece
    return [p.strip() for p in parts if p.strip()]


def read_out(text: str, lang: str) -> tuple[bytes, list[float]]:
    """The page as one MP3, and when each of its words starts."""

    def one(part: str) -> tuple[bytes, float, list[float]]:
        audio = sarvam.speak(part, lang)
        length = len(audio) / BYTES_PER_SECOND
        heard = []
        try:
            heard = sarvam.transcribe(audio, "part.mp3", lang)
        except (ApiError, httpx.HTTPError) as error:
            log.warning("Saaras could not time a page: %s", type(error).__name__)
        words = words_of(part, lang)
        # Without times, share the clip out by the length of each word.
        heard = heard or [{"text": "".join(words), "start": 0.0, "end": length}]
        return audio, length, word_starts(words, heard)

    # A part with nothing to pronounce, such as a row of stars, is left out.
    parts = [p for p in parts_of(text) if re.search(r"\w", p)]
    with ThreadPoolExecutor(3) as pool:
        spoken = list(pool.map(one, parts))
    at, starts = 0.0, []
    for _, length, begins in spoken:
        starts += [round(at + s, 2) for s in begins]
        at += length
    return b"".join(audio for audio, _, _ in spoken), starts
