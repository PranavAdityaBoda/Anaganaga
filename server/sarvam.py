"""Every call to Sarvam goes through this file."""

import base64
import html
import io
import json
import os
import re
import zipfile
from functools import lru_cache

import httpx
from sarvamai import SarvamAI
from sarvamai.core import http_client

# When Sarvam says "too many requests", its library waits up to a minute, twice. A reader won't.
http_client.MAX_RETRY_DELAY_SECONDS = 2

VOICE_MODEL = "bulbul:v4-flash"
VOICES = {
    "te-IN": "tarun_te_narration",
    "kn-IN": "chaitra_kn_narration",
    "ta-IN": "gokul_ta_narration",
    "hi-IN": "roopa_hi_narration",
    "mr-IN": "mrunal_mr_narration",
    "pa-IN": "harpreet_pa_narration",
    "ml-IN": "anagha_ml_companion",  # Malayalam has no narration voice
    "gu-IN": "pooja_gu_conversational",  # nor has Gujarati
    "or-IN": "debasish_or_narration",
    "bn-IN": "roopa_bn_conversational",  # nor has Bengali
}


def code(lang: str) -> str:
    """Sarvam calls Odia "od-IN", except in Dictate, which uses "or-IN" as we do."""
    return "od-IN" if lang == "or-IN" else lang


class SarvamError(Exception):
    """Sarvam replied, but with nothing usable."""


@lru_cache
def client() -> SarvamAI:
    return SarvamAI(api_subscription_key=os.environ["SARVAM_API_KEY"], timeout=60)


def transcribe(audio: bytes, filename: str, lang: str) -> list[dict]:
    r = client().speech_to_text.transcribe(
        file=(filename, audio),
        model="saaras:v4",
        mode="transcribe",
        language_code=code(lang),
        timestamp_granularity="word",
    )
    return [w.model_dump() for w in r.words or []]


def hear(audio: bytes, filename: str, lang: str) -> str:
    """What was said, as text. Empty when nobody spoke."""
    r = client().speech_to_text.transcribe(
        file=(filename, audio), model="saaras:v4", mode="transcribe", language_code=code(lang)
    )
    return r.transcript or ""


def retell(audio: bytes, filename: str, lang: str) -> str:
    """Up to 30 seconds of someone telling a story, as clean sentences. Empty when nobody spoke."""
    r = client().dictate.transcribe(
        file=(filename, audio),
        language_code=lang,
        # A reader who is learning letters can't sound out "7".
        style={"rules": "Write numbers as words in the same script, never as digits."},
    )
    return r.text or ""  # the words as they were said, when Dictate couldn't tidy them


def speak(text: str, lang: str) -> bytes:
    r = client().text_to_speech.convert(
        text=text,
        language_code=code(lang),
        model=VOICE_MODEL,
        speaker=VOICES[lang],
        output_audio_codec="mp3",
    )
    return base64.b64decode(r.audios[0])


def ask_json(prompt: str, tries: int = 2) -> dict:
    # Reasoning can use up the reply and leave content empty, so try again.
    for _ in range(tries):
        r = client().chat.completions(
            model="sarvam-105b",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.2,
            max_tokens=4096,
            # Without JSON mode, long prompts spend the whole reply on reasoning.
            response_format={"type": "json_object"},
        )
        text = r.choices[0].message.content or ""
        found = re.search(r"\{.*\}", text, re.DOTALL)
        if r.choices[0].finish_reason == "stop" and found:
            try:
                return json.loads(found[0])
            except json.JSONDecodeError:
                pass
    raise SarvamError("Sarvam 105B did not return usable JSON")


def chat(system: str, question: str) -> str:
    """A short reply from Sarvam's conversation model, on Token Factory."""
    r = client().chat.completions_v2(
        model="sarvam-105b-conversations",
        messages=[{"role": "system", "content": system}, {"role": "user", "content": question}],
        temperature=0.2,
        max_tokens=300,
    )
    text = r.choices[0].message.content or ""
    if not text.strip():
        raise SarvamError("Sarvam sent an empty answer")
    return text


def translate(text: str, lang: str, speaker: str) -> str:
    """English in one of our languages. `speaker` decides endings such as रहा and रही in Hindi."""
    r = client().text.translate(
        input=text,
        source_language_code="en-IN",
        target_language_code=code(lang),
        speaker_gender=speaker,
        model="sarvam-translate:v1",  # Mayura leaves words such as "Sunday" in English
    )
    return r.translated_text


def sure(text: str, claims: dict[str, str]) -> dict[str, float]:
    """How likely Sarvam Prism thinks each claim about the text is, from 0 to 1."""
    r = client().decisions.create(
        model="sarvam-prism",
        state=text,
        questions={k: {"type": "noul", "instructions": q} for k, q in claims.items()},
    )
    return {k: r.answers[k].noul for k in claims}


def start_parse(data: bytes, filename: str, content_type: str, lang: str) -> str:
    job = client().doc_ai.parse(
        file=[(filename, data, content_type)], language=code(lang), output_format="md"
    )
    return job.job_id


def parse_result(job_id: str) -> tuple[str, str]:
    """Return (status, text). Text is empty until the job has finished."""
    status = client().doc_ai.get_status(job_id=job_id).status.lower()
    if status not in ("completed", "partially_completed"):
        return status, ""
    link = client().doc_ai.get_download_url(job_id=job_id)
    r = httpx.request(link.method or "GET", link.url, timeout=60)
    r.raise_for_status()
    return status, zip_text(r.content)


def zip_text(data: bytes) -> str:
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        names = sorted(
            (n for n in z.namelist() if n.endswith(".md")),
            key=lambda n: [int(d) for d in re.findall(r"\d+", n)],
        )
        text = "\n\n".join(z.read(n).decode("utf-8") for n in names)
    text = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", text)
    # Sarvam describes each picture in its own words ("In this picture..."). That is not the book.
    # ponytail: matches the openings seen so far; the reader can still delete others by hand.
    text = re.sub(
        r"^\*(ఈ చిత్ర|इस चित्र|या चित्रा|ਇਸ ਤਸਵੀਰ|இந்தப் படம்|இந்த படம்|ಈ ಚಿತ್ರ|ഈ ചിത്ര|આ ચિત્ર|ଏହି ଚିତ୍ର|এই ছবি|এই চিত্র)[^*]*\*$",
        "",
        text,
        flags=re.MULTILINE,
    )
    text = re.sub(r"<table>.*?</table>", table_text, text, flags=re.DOTALL)
    # Lines drawn across the page, and the marks of footnotes.
    text = re.sub(r"^[ \t]*[-_]{3,}[ \t]*$|\[\^\d+\]:?[ \t]*", "", text, flags=re.MULTILINE)
    text = re.sub(r"^#+\s*|\*+|`", "", text, flags=re.MULTILINE)
    return re.sub(r"\n{3,}", "\n\n", text).strip()


def table_text(table: re.Match) -> str:
    """One line of words for each table row."""
    rows = re.findall(r"<tr>(.*?)</tr>", table[0], re.DOTALL)
    lines = [" ".join(re.sub(r"<[^>]+>", " ", row).split()) for row in rows]
    return html.unescape("\n".join(line for line in lines if line))
