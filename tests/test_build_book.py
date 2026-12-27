import json

import pytest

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
    assert build_book.typeset("'கா' என்றால் \"'அது'\"") == "‘கா’ என்றால் “‘அது’”"


def test_each_word_is_spoken_once_and_old_clips_are_removed(tmp_path, monkeypatch):
    spoken = []
    monkeypatch.setattr(build_book, "CACHE", tmp_path / "cache")
    monkeypatch.setattr(build_book.sarvam, "speak", lambda w, _: spoken.append(w) or w.encode())
    out = tmp_path / "audio"
    first = build_book.voice(["అమ్మ", "కథ", "అమ్మ"], "te-IN", out)
    assert sorted(spoken) == ["అమ్మ", "కథ"]
    assert (out / first["కథ"]).read_bytes() == "కథ".encode()
    again = build_book.voice(["అమ్మ"], "te-IN", out)
    assert len(spoken) == 2  # nothing new to pay for
    assert [f.name for f in out.iterdir()] == [again["అమ్మ"]]


def test_word_starts_survive_words_saaras_joined_or_misheard():
    words = ["రవి", "ఉత్తరం", "తెరిచాడు"]
    exact = [{"text": w, "start": i, "end": i + 1} for i, w in enumerate(words)]
    assert build_book.word_starts(words, exact) == [0, 1, 2]
    joined = [{"text": "రవిఉత్తరం", "start": 0, "end": 2}, {"text": "తెరిచాడు.", "start": 2, "end": 3}]
    assert build_book.word_starts(words, joined)[2] == 2
    missed = [exact[0], exact[2]]
    starts = build_book.word_starts(words, missed)
    assert starts == sorted(starts) and starts[2] == 2


def test_a_fully_corrected_page_does_not_ask_the_model(monkeypatch):
    monkeypatch.setattr(build_book, "prepare", lambda *_: pytest.fail("asked the model"))
    fix = {"translation": "Mother.", "meanings": {"అమ్మ": "mother"}, "question": None}
    book = build_book.build("కథ\n\n[1]\nఅమ్మ", "te-x", "te-IN", {"1": fix})
    assert book["pages"][0] == {"text": "అమ్మ", **fix}


def test_a_meaning_is_kept_when_the_model_drops_an_invisible_joiner():
    page = build_book.clean({"meanings": {"ఎక్స్ప్రెస్": "express train"}}, "గౌతమి ఎక్స్\u200cప్రెస్")
    assert page["meanings"] == {"ఎక్స్\u200cప్రెస్": "express train"}
