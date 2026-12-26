"""Cut the asked-for pages out of a PDF.

A PDF can be made to use endless time or memory when it is opened. So each one is opened in a
process of its own, with a limit on both and without the server's settings, one at a time.
"""

import io
import json
import resource
import subprocess
import sys
from pathlib import Path
from threading import Lock

from pypdf import PdfReader, PdfWriter

PAGES = 10  # read from one PDF at a time
SECONDS = 30  # a 300-page book takes well under one on a laptop, but the free server is slow
MEMORY = 256 * 1024 * 1024  # Render's free server has 512 MB for everything
DAMAGED = "We couldn’t open that PDF. Try another copy."
one_at_a_time = Lock()


class Unreadable(Exception):
    """Holds a message for the reader."""


class Busy(Exception):
    """Another PDF is still being opened."""


def cut(data: bytes, first: int) -> tuple[bytes, int, int]:
    """Up to ten pages as a PDF of their own, the last one's number, and how many there were."""
    if not one_at_a_time.acquire(timeout=SECONDS):
        raise Busy
    try:
        done = subprocess.run(
            [sys.executable, "-m", "server.pdf", str(first)],
            input=data,
            capture_output=True,
            timeout=SECONDS,
            cwd=Path(__file__).parent.parent,
            env={},
            check=False,
        )
    except subprocess.TimeoutExpired:
        raise Unreadable("That PDF takes too long to open. Try a smaller or simpler one.") from None
    finally:
        one_at_a_time.release()
    if done.returncode:
        raise Unreadable(DAMAGED)
    head, _, part = done.stdout.partition(b"\n")
    result = json.loads(head)
    if "problem" in result:
        raise Unreadable(result["problem"])
    return part, result["last"], result["of"]


def pages_from(data: bytes, first: int) -> tuple[bytes, int, int]:
    book = PdfReader(io.BytesIO(data))
    if book.is_encrypted:
        raise Unreadable("That PDF is locked with a password. Try one that isn’t.")
    total = len(book.pages)
    if first > total:
        pages = f"{total} page{'' if total == 1 else 's'}"
        raise Unreadable(f"That PDF has only {pages}. Start from an earlier one.")
    last = min(first + PAGES - 1, total)
    part = PdfWriter()
    for n in range(first - 1, last):
        part.add_page(book.pages[n])
    out = io.BytesIO()
    part.write(out)
    return out.getvalue(), last, total


def main() -> None:
    resource.setrlimit(resource.RLIMIT_AS, (MEMORY, MEMORY))
    try:
        part, last, total = pages_from(sys.stdin.buffer.read(), int(sys.argv[1]))
        head = {"last": last, "of": total}
    except Unreadable as problem:
        part, head = b"", {"problem": str(problem)}
    sys.stdout.buffer.write(json.dumps(head).encode() + b"\n" + part)


if __name__ == "__main__":
    main()  # a damaged file can fail in any way, and any failure is reported by the exit code
