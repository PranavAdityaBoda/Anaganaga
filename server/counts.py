"""How many of each thing everyone has used today. Only totals, and only in memory.

ponytail: a restart gives a new allowance. Use a stored count if that is abused.
"""

from datetime import date
from threading import Lock

used: dict[tuple[date, str], int] = {}
lock = Lock()


def add_one(kind: str, today: date) -> int:
    """Count one more and return today's total."""
    with lock:
        for old in [k for k in used if k[0] != today]:
            del used[old]
        used[today, kind] = used.get((today, kind), 0) + 1
        return used[today, kind]


def give_back(kind: str, today: date) -> None:
    """Take one off again, for a call that failed."""
    with lock:
        if used.get((today, kind)):
            used[today, kind] -= 1
