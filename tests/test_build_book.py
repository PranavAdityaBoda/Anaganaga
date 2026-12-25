import json

from scripts import build_book

SOURCE = "శీర్షిక\n\n[1]\nఅమ్మ కథ.\n\n[2]\nఒకటి\nరెండు\n"


def fake_ask(calls):
    def ask(prompt):
        calls.append(prompt)
        return {
            "translation": "Mother's story.",
            "meanings": {"అమ్మ": "mother", "కథ": "tale", "లేదు": "not on the page"},
            "question": {"q": "Who?", "options": ["a", "b", "c"], "answer": 1, "evidence": "x"},
        }

    return ask


def test_read_pages_keeps_every_line():
    assert build_book.read_pages(SOURCE) == ["అమ్మ కథ.", "ఒకటి\nరెండు"]


def test_second_build_costs_nothing_and_fixes_survive(tmp_path, monkeypatch):
    calls = []
    monkeypatch.setattr(build_book.sarvam, "ask_json", fake_ask(calls))
    monkeypatch.setattr(build_book, "CACHE", tmp_path / "cache")
    fixes = {"1": {"meanings": {"కథ": "story"}}}
    first = build_book.build(SOURCE, "b", "te-IN", fixes)
    again = build_book.build(SOURCE, "b", "te-IN", fixes)
    assert len(calls) == 2  # one per page, once
    assert first == again
    assert first["title"] == "శీర్షిక"
    assert first["pages"][0]["meanings"] == {"అమ్మ": "mother", "కథ": "story"}
    json.dumps(first)


def test_a_bad_question_is_dropped():
    bad = {"q": "Who?", "options": ["a", "b"], "answer": 5}
    assert build_book.clean({"question": bad}, "అమ్మ")["question"] is None


def test_typeset_makes_quotes_curly_everywhere():
    page = {"text": '"నేనే" అనుకున్నాడు. "రవీ."', "options": ["Ravi's box"], "answer": 0}
    assert build_book.typeset(page) == {
        "text": "“నేనే” అనుకున్నాడు. “రవీ.”",
        "options": ["Ravi’s box"],
        "answer": 0,
    }
