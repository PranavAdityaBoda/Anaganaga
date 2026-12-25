"""Call each Sarvam product once and save what comes back in reports/probe/.

Run: uv run --env-file .env python -m scripts.probe path/to/book-page.pdf
Uses about Rs 1 to 2 of credit.
"""

import json
import mimetypes
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from server import sarvam

OUT = Path("reports/probe")
TEXT = "మా అమ్మ రోజూ నాకు ఒక కథ చెప్పేది."
PROMPT = f"""Give the English meaning of each word in this Telugu sentence, as used here.
Reply with JSON only: {{"translation": "...", "meanings": {{"word": "meaning"}}}}
Sentence: {TEXT}"""


def voice() -> str:
    audio = sarvam.speak(TEXT, "te-IN")
    (OUT / "speech.mp3").write_bytes(audio)
    words = sarvam.transcribe(audio, "speech.mp3", "te-IN")
    (OUT / "words.json").write_text(json.dumps(words, ensure_ascii=False, indent=1))
    return f"Bulbul: {len(audio)} bytes\nSaaras: {words}"


def meanings() -> str:
    result = sarvam.ask_json(PROMPT)
    (OUT / "meanings.json").write_text(json.dumps(result, ensure_ascii=False, indent=1))
    return f"Sarvam 105B: {result}"


def document(page: Path) -> str:
    kind = mimetypes.guess_type(page.name)[0] or "application/pdf"
    job = sarvam.start_parse(page.read_bytes(), page.name, kind, "te-IN")
    status, text = "", ""
    for _ in range(60):
        status, text = sarvam.parse_result(job)
        if status in ("completed", "partially_completed", "failed", "rejected"):
            break
        time.sleep(1)
    (OUT / f"{page.stem}.txt").write_text(text)
    return f"Document AI: {status}, {len(text)} characters\n{text[:300]}"


def main(page: Path) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor() as pool:
        jobs = [pool.submit(voice), pool.submit(meanings), pool.submit(document, page)]
        for job in jobs:
            print(job.result())


if __name__ == "__main__":
    main(Path(sys.argv[1]))
