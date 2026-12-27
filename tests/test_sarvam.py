import io
import zipfile
from types import SimpleNamespace

import pytest

from server import sarvam


def reply(content, finish="stop"):
    msg = SimpleNamespace(content=content)
    return SimpleNamespace(choices=[SimpleNamespace(message=msg, finish_reason=finish)])


def fake_chat(monkeypatch, replies):
    it = iter(replies)
    chat = SimpleNamespace(completions=lambda **kw: next(it))
    monkeypatch.setattr(sarvam, "client", lambda: SimpleNamespace(chat=chat))


def test_ask_json_retries_once_when_content_is_missing(monkeypatch):
    fake_chat(monkeypatch, [reply(None, "length"), reply('```json\n{"a": 1}\n```')])
    assert sarvam.ask_json("x") == {"a": 1}


def test_ask_json_gives_up_after_two_bad_replies(monkeypatch):
    fake_chat(monkeypatch, [reply(None, "length"), reply("not json")])
    with pytest.raises(sarvam.SarvamError):
        sarvam.ask_json("x")


def test_zip_text_joins_pages_in_number_order_and_strips_markdown():
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("page_10.md", "పది")
        z.writestr("page_2.md", "## రెండు **మాట**")
        z.writestr("metadata/page_2.json", "{}")
    assert sarvam.zip_text(buf.getvalue()) == "రెండు మాట\n\nపది"


def test_zip_text_drops_rules_and_footnote_marks():
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("page_1.md", "వాన పడింది.\n\n---\n\n[^1]: రవి నవ్వాడు.\n- ఒకటి")
    assert sarvam.zip_text(buf.getvalue()) == "వాన పడింది.\n\nరవి నవ్వాడు.\n- ఒకటి"


def test_ask_json_uses_json_mode(monkeypatch):
    sent = {}

    def completions(**kw):
        sent.update(kw)
        return reply('{"a": 1}')

    chat = SimpleNamespace(completions=completions)
    monkeypatch.setattr(sarvam, "client", lambda: SimpleNamespace(chat=chat))
    sarvam.ask_json("x")
    assert sent["response_format"] == {"type": "json_object"}


def test_zip_text_keeps_table_words_and_drops_picture_descriptions():
    page = (
        "<table>\n <tr>\n  <th>సీత</th>\n  <th>సేవ</th>\n </tr>\n"
        " <tr>\n  <td>అప్పము</td>\n  <td></td>\n </tr>\n</table>\n\n"
        "*ఈ చిత్రంలో ఇద్దరు మహిళలు ఉన్నారు.*\n\n*రైతులతో పాండే*\n\nవాన పడలేదు. 5 < 6"
    )
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("page_1.md", page)
    assert sarvam.zip_text(buf.getvalue()) == (
        "సీత సేవ\nఅప్పము\n\nరైతులతో పాండే\n\nవాన పడలేదు. 5 < 6"
    )
