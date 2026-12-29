"""The reading page in a real browser. Skipped unless Playwright is installed; see the README."""

import os
import socket
import threading
import time

import pytest
import uvicorn

from server.main import app

playwright = pytest.importorskip("playwright.sync_api")


@pytest.fixture(scope="module")
def site():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        port = s.getsockname()[1]
    server = uvicorn.Server(uvicorn.Config(app, port=port, log_level="error"))
    thread = threading.Thread(target=server.run, daemon=True)
    thread.start()
    while not server.started:
        time.sleep(0.05)
    yield f"http://127.0.0.1:{port}"
    server.should_exit = True
    thread.join()


@pytest.fixture
def page(site):
    with playwright.sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=os.environ.get("CHROMIUM"),
            # A microphone that beeps, allowed without asking.
            args=["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
        )
        context = browser.new_context(base_url=site, reduced_motion="reduce")
        context.set_default_timeout(8000)
        page = context.new_page()
        page.errors = []
        page.on("pageerror", lambda e: page.errors.append(str(e)))
        page.on("console", lambda m: m.type == "error" and page.errors.append(m.text))
        yield page
        browser.close()


def test_a_page_opened_before_still_has_its_letters_and_buttons(page):
    page.goto("/#/te-sample/1")
    page.get_by_role("button", name="Show my first letters").click()
    page.get_by_role("button", name="Test me on these").wait_for()
    page.reload()
    page.locator(".story").wait_for()
    assert page.locator(".letter").count() > 0
    assert page.get_by_role("button", name="Next page").is_visible()
    assert page.errors == []


PAGE = {"translation": "Mother", "meanings": {"అమ్మ": "mother"}, "question": None, "checked": True}


def test_a_removed_book_does_not_come_back(page):
    page.goto("/#/")
    page.locator("#stories").wait_for()
    left = page.evaluate(
        """async (reply) => {
          const own = await import('./own.js')
          const { get, put } = await import('./store.js')
          const book = { id: 'own-1', own: true, lang: 'te-IN', pages: [{ text: 'అమ్మ' }] }
          await put('own', { [book.id]: book })
          let answer
          window.fetch = () => new Promise((done) => (answer = done))
          const json = (x) => new Response(JSON.stringify(x), { headers: { 'content-type': 'application/json' } })
          const meanings = own.prepare(book, 0)
          await own.forget(book)
          answer(json(reply))
          await meanings
          const shelf = Object.keys(await get('own'))
          await put('own', { [book.id]: book })
          const sound = own.pageSound('అమ్మ', 'te-IN')
          await new Promise((done) => setTimeout(done, 50))
          await own.forget(book)
          answer(json({ audio: '', starts: [0] }))
          await sound
          await new Promise((done) => setTimeout(done, 50))
          return [shelf, await get('clip:te-IN:అమ్మ') ?? null]
        }""",
        PAGE,
    )
    assert left == [[], None]


def test_listening_closes_the_meaning_of_a_word(page):
    page.goto("/#/te-sample/1")
    page.locator(".story .word").first.click()
    page.locator(".story [aria-pressed=true]").wait_for()
    page.get_by_role("button", name="Listen to this page").click()
    page.locator(".listen.on").wait_for()
    assert page.locator(".story [aria-pressed=true]").count() == 0
    assert "idle" in page.locator(".footnote").get_attribute("class")


def apart(a, b):
    return a["y"] + a["height"] <= b["y"] + 1 or b["y"] + b["height"] <= a["y"] + 1


@pytest.mark.parametrize("width", [320, 360, 390])
def test_a_meaning_covers_neither_its_word_nor_the_buttons(page, width):
    page.set_viewport_size({"width": width, "height": 640})
    page.goto("/#/te-sample/1")
    words = page.locator(".story .word")
    words.first.wait_for()
    page.get_by_role("button", name="Show my first letters").click()
    page.get_by_role("button", name="Test me on these").wait_for()
    note = page.locator(".footnote")
    for low in (90, 170, 260):  # how far up the screen the word is
        for n in range(words.count()):
            words.nth(n).evaluate(
                f"w => scrollBy(0, w.getBoundingClientRect().bottom - innerHeight + {low})"
            )
            words.nth(n).evaluate("w => w.click()")
            box = note.bounding_box()
            assert apart(box, words.nth(n).bounding_box()), (low, n)
            assert apart(box, page.locator(".bar").bounding_box()), (low, n)
            assert apart(box, page.locator(".english").bounding_box()), (low, n)
            words.nth(n).evaluate("w => w.click()")


@pytest.mark.parametrize("size", [(360, 640), (375, 600), (390, 664)])
def test_a_meaning_stays_on_a_short_screen(page, size):
    page.set_viewport_size({"width": size[0], "height": size[1]})
    page.goto("/#/ta-kakkai/1")
    words = page.locator(".story .word")
    words.first.wait_for()
    for n in range(words.count()):
        words.nth(n).click()
        box = page.locator(".footnote").bounding_box()
        assert box["y"] >= 0 and box["y"] + box["height"] <= size[1], n
        words.nth(n).evaluate("w => w.click()")


def test_the_home_page_comes_back_by_itself(page):
    page.clock.install()
    page.route("**/te-sample/book.json", lambda route: route.abort())
    page.goto("/")
    page.locator(".failed").first.wait_for()
    page.clock.run_for(11_000)  # one book is still missing, so nothing reloads
    playwright.expect(page.locator(".failed").first).to_be_visible()
    page.unroute("**/te-sample/book.json")
    page.clock.run_for(11_000)
    page.locator("#stories").wait_for()


def test_the_start_links_show_before_the_books_load(page):
    page.route("**/book.json", lambda route: None)  # held back
    page.goto("/")
    page.get_by_role("link", name="Read in Kannada").click()
    page.wait_for_timeout(300)
    page.unroute("**/book.json")  # which lets them go
    page.get_by_role("button", name="Show my first letters").wait_for()
    assert "kn-sample" in page.url


def test_a_story_told_back_is_kept_and_shown_another_day(page):
    page.clock.install(time="2026-12-27T10:00:00")
    page.route("**/api/retell?*", lambda r: r.fulfill(json={"text": "రవికి ఒక పెట్టె దొరికింది."}))
    page.goto("/#/te-sample/5")
    page.get_by_role("button", name="Finish the book").click()
    page.get_by_role("button", name="Tell the story back").click()
    page.get_by_role("button", name="Start recording").click()
    page.get_by_text("seconds left").wait_for()
    page.wait_for_timeout(1500)  # the microphone beeps once a second
    page.get_by_role("button", name="Stop").click()
    page.get_by_text("Your story, in your words").wait_for()
    page.get_by_text("See what happened in the story").click()
    playwright.expect(page.get_by_text("Page 1. Ravi knows Telugu well.")).to_be_visible()
    page.get_by_role("button", name="Keep it", exact=True).click()
    page.get_by_text("You finished the book").wait_for()
    assert page.get_by_role("button", name="Tell the story back").count() == 0
    page.clock.set_system_time("2026-12-28T10:00:00")
    page.goto("/#/te-sample/1")
    page.get_by_text("How you told this story").wait_for()
    page.get_by_role("button", name="Continue").click()
    page.locator(".story .word").first.wait_for()
    assert page.errors == []


def test_the_end_of_a_book_offers_more_and_a_new_story(page):
    page.goto("/#/te-sample/5")
    page.get_by_role("button", name="Finish the book").click()
    page.get_by_text("You finished the book").wait_for()
    page.get_by_role("button", name="Answer 2 questions").click()
    page.get_by_role("button", name="Skip the rest").click()
    page.get_by_role("button", name="Answer 2 questions").click()  # skipped, so still offered
    for _ in range(2):
        page.locator(".options button").first.click()
        page.get_by_role("button", name="Continue").click()
    page.get_by_text("You finished the book").wait_for()
    assert page.get_by_role("button", name="Answer").count() == 0
    page.get_by_role("link", name="Choose a new story").click()
    page.locator("#stories").wait_for()
    page.wait_for_timeout(600)
    assert -5 <= page.locator("#stories").bounding_box()["y"] < 200
    assert page.errors == []


def test_what_was_read_is_shown_from_the_top(page):
    page.set_viewport_size({"width": 360, "height": 640})
    reply = {"done": True, "text": "అమ్మ కథ చెప్పింది.", "partial": False}
    page.route("**/api/photos?*", lambda r: r.fulfill(json={"job": "job-12345678"}))
    page.route("**/api/photos/*", lambda r: r.fulfill(json=reply))
    page.goto("/#/add")
    page.locator("input[type=file]").first.set_input_files("web/icon-180.png")
    page.get_by_role("button", name="Read this page").click()
    read = page.get_by_text("Here’s what we read")
    read.wait_for()
    assert 64 <= read.bounding_box()["y"] < 200
    assert page.errors == []


def test_pasted_text_becomes_pages_without_an_upload(page):
    sent = []
    page.on("request", lambda r: sent.append(r.url) if "/api/p" in r.url else None)
    page.route("**/api/pages", lambda r: r.fulfill(status=503, json={"detail": "Off"}))
    page.goto("/#/add")
    page.get_by_role("button", name="Paste text").click()
    box, start = (
        page.get_by_label("Paste your text here"),
        page.get_by_role("button", name="Start reading"),
    )
    start.click()
    page.get_by_text("Paste some text first").wait_for()
    box.fill("amma katha cheppindi")
    start.click()
    page.get_by_text("We couldn’t find any text in our ten languages").wait_for()
    box.fill("அம்மா " + "in English " * 200)
    start.click()
    page.get_by_text("too much here that isn’t Tamil").wait_for()
    box.fill("அ" * 50001)
    start.click()
    page.get_by_text("up to 50,000 characters").wait_for()
    # Telugu was picked, and the text decides the language.
    box.fill("அம்மா கதை சொன்னாள். " * 30)
    page.get_by_label("What should we call it?").fill("Amma’s story")
    start.click()
    page.locator(".story .word").first.wait_for()
    book = page.evaluate(
        "import('./store.js').then((s) => s.get('own')).then((o) => Object.values(o)[0])"
    )
    assert (book["lang"], book["english"], len(book["pages"])) == ("ta-IN", "Amma’s story", 2)
    assert not [u for u in sent if "/api/photos" in u or "/api/pdfs" in u]


@pytest.mark.parametrize("size", [100, 125, 150, 200])
def test_large_text_never_runs_off_the_side(page, size):
    page.set_viewport_size({"width": 360, "height": 720})
    for route, ready in [("/#/", ".shelf"), ("/#/add", ".samples")]:
        page.goto(route)
        page.locator(ready).first.wait_for()
        page.evaluate("s => (document.documentElement.style.fontSize = s + '%')", size)
        menu = page.locator(".menu").bounding_box()
        assert menu["x"] + menu["width"] <= 360
        assert page.evaluate("document.documentElement.scrollWidth") <= 360


@pytest.mark.parametrize("width", [360, 1280])
def test_the_meaning_of_a_word_does_not_cover_the_english(page, width):
    page.set_viewport_size({"width": width, "height": 720})
    page.goto("/#/hi-kuan/2")
    english = page.locator(".english")
    if english.get_attribute("open") is None:
        english.locator("summary").click()
    page.locator(".story .word").last.click()
    meaning = page.locator(".footnote:not(.idle)").bounding_box()
    text = english.locator("p").bounding_box()
    assert (
        meaning["y"] + meaning["height"] <= text["y"] + 1
        or meaning["y"] >= text["y"] + text["height"]
    )
    assert page.errors == []


def test_the_opening_words_show_before_the_books_load(page):
    page.route("**/book.json", lambda route: None)  # the books never arrive
    page.goto("/")
    playwright.expect(page.locator("h1")).to_be_visible()
    page.goto("/#/te-sample/1")
    page.reload()
    playwright.expect(page.locator("h1")).to_be_hidden()


def test_a_sign_opens_with_its_photo_above_the_words(page):
    sent = []
    reply = {"done": True, "text": "తిరుపతి\n\nThis image shows a board.", "partial": False}
    page.route(
        "**/api/photos?*",
        lambda r: (
            sent.append(r.request.post_data_buffer),
            r.fulfill(json={"job": "job-12345678"}),
        ),
    )
    page.route("**/api/photos/*", lambda r: r.fulfill(json=reply))
    page.route("**/api/pages", lambda r: r.fulfill(json=PAGE))
    page.goto("/#/add")
    page.locator("input[type=file]").nth(2).set_input_files("web/icon-180.png")
    photo = page.locator(".cutter canvas")
    photo.scroll_into_view_if_needed()
    box = photo.bounding_box()
    page.mouse.move(box["x"] + 20, box["y"] + 20)
    page.mouse.down()
    page.mouse.move(box["x"] + 120, box["y"] + 70)
    page.mouse.up()
    playwright.expect(page.locator(".frame")).to_be_visible()
    page.get_by_role("button", name="Kannada").click()
    page.get_by_role("button", name="Read this sign").click()
    page.get_by_text("Kannada signs came back wrong").wait_for()
    assert sent == []
    page.get_by_role("button", name="Telugu").click()
    page.get_by_role("button", name="Read this sign").click()
    playwright.expect(page.get_by_label("The sign", exact=True)).to_have_value("తిరుపతి")
    page.get_by_role("button", name="Start reading").click()
    page.locator(".story .word").wait_for()
    # The box was twice as wide as it was tall, and so is the photo above the story.
    size = page.locator(".snap").evaluate(
        "i => i.decode().then(() => i.naturalWidth / i.naturalHeight)"
    )
    assert 1.8 < size < 2.2
    assert len(sent) == 1 and page.errors == []


def test_a_sample_sign_opens_with_its_box_drawn(page):
    page.goto("/#/add")
    page.get_by_role("button", name="Tamil sign").click()
    playwright.expect(page.locator(".frame")).to_be_visible()
    playwright.expect(page.get_by_role("button", name="Tamil", exact=True)).to_have_attribute(
        "aria-pressed", "true"
    )
    playwright.expect(page.locator(".credit")).to_contain_text("CC BY-SA 3.0")
    assert page.errors == []


def test_practice_ends_with_a_real_sign(page):
    page.goto("/#/te-sample/signs")
    for _ in range(4):
        page.get_by_role("button", name="Show the answer").click()
        page.get_by_role("button", name="Next").click()
    page.get_by_text("What is this place?").wait_for()
    shown = page.locator(".scene img").evaluate("i => i.decode().then(() => i.naturalWidth)")
    assert shown == 800
    sign = page.get_by_label("What the sign says, in English letters")
    sign.fill("vada")
    sign.press("Enter")
    page.get_by_text("which doesn’t match the sign").wait_for()
    sign.fill("rythu bazar")
    page.get_by_role("button", name="Check", exact=True).click()
    page.get_by_text("Right", exact=True).wait_for()
    page.get_by_text("Rythu Bazar").wait_for()
    page.get_by_role("button", name="Finish").click()
    page.get_by_text("That’s all the signs").wait_for()
    page.get_by_text("You read 1 of 5 signs, with some sounds shown.").wait_for()
    assert page.errors == []


@pytest.mark.parametrize("size", [(360, 596), (360, 640), (375, 600), (390, 664), (390, 780)])
def test_the_owl_never_covers_the_check_button(page, size):
    page.set_viewport_size({"width": size[0], "height": size[1]})
    page.goto("/#/te-sample/signs")
    check = page.get_by_role("button", name="Check", exact=True).bounding_box()
    owl = page.get_by_role("button", name="Gooba, the helper owl").bounding_box()
    # Side by side, so no scroll position can overlap them.
    assert check["x"] + check["width"] <= owl["x"]
    assert page.evaluate("document.documentElement.scrollWidth") <= size[0]


def test_the_owl_greets_once_answers_and_only_hints_in_a_test(page):
    asked = []

    def reply(route):
        asked.append(route.request.post_data_json)
        route.fulfill(json={"answer": "It means king."})

    page.route("**/api/ask", reply)
    page.goto("/#/te-chepalu/1")
    page.get_by_text("New to Telugu letters?").wait_for()
    page.get_by_role("button", name="I’ll stay here").click()
    owl = page.get_by_role("button", name="Gooba, the helper owl")
    owl.click()
    page.get_by_label("Ask your own question").fill("what does raaju mean")
    page.keyboard.press("Enter")
    page.get_by_text("It means king.").wait_for()
    assert asked[0]["meanings"]["రాజు (raaju)"] == "king"
    page.get_by_role("button", name="Ask something else").click()
    page.get_by_text(
        "Your question, your last one with its answer and this page go to Sarvam."
    ).wait_for()
    page.keyboard.press("Escape")
    assert owl.get_attribute("aria-expanded") == "false"
    page.get_by_role("button", name="Show my first letters").click()
    page.get_by_role("button", name="Test me on these").click()
    page.locator(".margin .ask").wait_for()
    owl.click()
    page.get_by_text("Say each answer out loud").wait_for()
    assert page.get_by_label("Ask your own question").count() == 0
    page.reload()
    page.locator(".story").wait_for()
    page.wait_for_timeout(3000)
    assert page.locator(".bubble").is_hidden()
    assert page.errors == []


def test_pressing_start_twice_adds_one_book_and_remove_takes_it_away(page):
    page.route("**/api/pages", lambda r: r.fulfill(status=503, json={"detail": "Off"}))
    page.goto("/#/add")
    page.get_by_role("button", name="Paste text").click()
    page.get_by_label("Paste your text here").fill("అమ్మ కథ చెప్పింది.")
    page.get_by_role("button", name="Start reading").evaluate("b => { b.click(); b.click() }")
    page.locator(".story .word").first.wait_for()
    page.goto("/#stories")
    playwright.expect(page.get_by_role("button", name="Remove", exact=True)).to_have_count(1)
    # Removing it redraws the shelf, even on a link to a place on the home page.
    page.get_by_role("button", name="Remove", exact=True).click()
    page.get_by_role("button", name="Remove it for good?").click()
    playwright.expect(page.get_by_text("Remove it for good?")).to_have_count(0)
    playwright.expect(
        page.get_by_role("link", name="Add a page or a sign", exact=True)
    ).to_be_in_viewport()


def test_the_letter_test_uses_a_book_that_has_the_letters(page):
    page.route("**/api/pages", lambda r: r.fulfill(status=503, json={"detail": "Off"}))
    page.goto("/#/te-sample/1")
    page.get_by_role("button", name="Show my first letters").click()
    playwright.expect(page.get_by_role("button", name="Test me on these")).to_be_enabled()
    page.goto("/#/add")
    page.get_by_role("button", name="Paste text").click()
    page.get_by_label("Paste your text here").fill("ఝషం")  # none of the letters met so far
    page.get_by_role("button", name="Start reading").click()
    page.locator(".story .word").first.wait_for()
    page.goto("/#test")
    page.get_by_role("link", name="Test my letters").click()
    page.get_by_text("How does this sound?").wait_for()


def test_a_recording_of_a_skipped_sign_is_not_sent(page):
    sent = []
    page.route("**/api/hear?*", lambda r: (sent.append(1), r.fulfill(json={"text": "x"})))
    page.goto("/#/te-sample/signs")
    page.get_by_role("button", name="Say it").click()
    page.get_by_role("button", name="Stop", exact=True).wait_for()
    page.goto("/#/te-sample/1")
    page.wait_for_timeout(6000)  # a recording stops by itself after five seconds
    assert not sent


def test_the_owl_waits_for_a_slow_answer(page):
    page.clock.install()
    late = []
    page.route("**/api/ask", late.append)
    page.goto("/")
    page.get_by_role("button", name="Gooba, the helper owl").click()
    page.get_by_label("Ask your own question").fill("what is this")
    page.get_by_role("button", name="Ask", exact=True).click()
    page.clock.run_for(50_000)  # the free server takes about this long to wake up
    late[0].fulfill(json={"answer": "A reading app."})
    playwright.expect(page.get_by_text("A reading app.")).to_be_visible()


def test_a_late_answer_does_not_follow_the_reader_to_another_page(page):
    held = []
    page.route("**/api/ask", held.append)
    page.goto("/#/te-chepalu/1")
    page.get_by_role("button", name="I’ll stay here").click()

    def ask(question):
        page.get_by_role("button", name="Gooba, the helper owl").click()
        page.get_by_label("Ask your own question").fill(question)
        with page.expect_request("**/api/ask") as sent:
            page.keyboard.press("Enter")
        return sent.value.post_data_json

    ask("Who is this?")
    page.goto("/#/te-chepalu/2")
    page.wait_for_timeout(300)
    held[0].fulfill(json={"answer": "A king."})
    page.wait_for_timeout(300)
    assert "asked_before" not in ask("And the other one?")


def test_the_owl_takes_no_question_once_a_test_is_open(page):
    asked = []
    page.route("**/api/ask", lambda r: (asked.append(1), r.fulfill(json={"answer": "x"})))
    page.goto("/#/te-sample/1")
    page.get_by_role("button", name="Show my first letters").click()
    playwright.expect(page.get_by_role("button", name="Test me on these")).to_be_enabled()
    page.get_by_role("button", name="Gooba, the helper owl").click()
    page.get_by_label("Ask your own question").fill("what does this say")
    page.get_by_role("button", name="Test me on these").evaluate("b => b.click()")
    page.get_by_text("How does this sound?").wait_for()
    page.get_by_role("button", name="Ask", exact=True).click()
    page.get_by_text("Say each answer out loud").wait_for()
    assert not asked


def test_pasted_lines_stay_apart(page):
    page.route("**/api/pages", lambda r: r.fulfill(status=503, json={"detail": "Off"}))
    page.goto("/#/add")
    page.get_by_role("button", name="Paste text").click()
    line = "అమ్మ నాకు చాలా మంచి కథ చెప్పింది అని రవి అన్నాడు"
    page.get_by_label("Paste your text here").fill(f"{line}\n{line}\n{line}")
    page.get_by_role("button", name="Start reading").click()
    page.locator(".story .word").first.wait_for()
    assert page.locator(".story br:not(.turn)").count() == 2


def test_the_owl_stays_open_while_the_books_load(page):
    held = []
    page.route("**/books/index.json", held.append)
    page.goto("/", wait_until="commit")
    page.get_by_role("button", name="Gooba, the helper owl").click()
    page.get_by_label("Ask your own question").fill("what is this")
    held[0].continue_()
    page.locator(".farewell .ending").wait_for()  # added once the books are in
    playwright.expect(page.get_by_label("Ask your own question")).to_be_visible()


def test_english_becomes_a_page_in_the_chosen_language(page):
    asked = []

    def reply(route):
        asked.append(route.request.post_data_json)
        if len(asked) == 1:
            return route.fulfill(status=503, json={"detail": "Try again in a few minutes."})
        route.fulfill(json={"text": "मैं घर आ रहा हूँ।"})

    page.route("**/api/translate", reply)
    page.route(
        "**/api/pages",
        lambda r: r.fulfill(
            json={"translation": "I am coming home.", "meanings": {}, "checked": True}
        ),
    )
    page.goto("/#/add")
    page.get_by_role("button", name="Type in English").click()
    make = page.get_by_role("button", name="Turn it into a page")
    make.click()
    page.get_by_text("Type something first").wait_for()
    page.locator(".picker").get_by_role("button", name="Hindi").click()
    page.get_by_label("Type in English").fill("I'm coming home")
    page.get_by_label("Who is speaking?").select_option("Male")
    make.click()
    page.get_by_text("Try again in a few minutes").wait_for()  # and the text is still there
    make.click()
    page.get_by_text("Sarvam turned your English into Hindi").wait_for()
    assert asked[1] == {"text": "I'm coming home", "lang": "hi-IN", "speaker": "Male"}
    assert page.locator(".story .word").count() == 5
    page.goto("/#stories")
    page.get_by_text("I'm coming home").first.wait_for()
    assert [e for e in page.errors if "503" not in e] == []


def test_a_translation_in_the_wrong_script_can_be_tried_again(page):
    page.route("**/api/translate", lambda r: r.fulfill(json={"text": "मैं घर आ रहा हूँ।"}))
    page.goto("/#/add")
    page.get_by_role("button", name="Type in English").click()
    page.get_by_label("Type in English").fill("I'm coming home")
    page.get_by_role("button", name="Turn it into a page").click()
    page.get_by_text("There’s no Telugu here to read").wait_for()
    playwright.expect(page.get_by_role("button", name="Turn it into a page")).to_be_enabled()
    playwright.expect(page.locator(".picker").get_by_role("button", name="Hindi")).to_be_enabled()


def test_the_language_can_be_changed_after_a_page_is_read(page):
    text = "నమ్మ కథ"
    page.route("**/api/photos?*", lambda r: r.fulfill(json={"job": "job-12345678"}))
    page.route(
        "**/api/photos/*", lambda r: r.fulfill(json={"done": True, "text": text, "partial": False})
    )
    page.route("**/api/pages", lambda r: r.fulfill(status=503, json={"detail": "Off"}))
    page.goto("/#/add")
    photo = "web/signs/te-try.jpg"
    page.locator("input[type=file]").first.set_input_files(photo)
    page.get_by_role("button", name="Read this page").click()
    page.get_by_text("Here’s what we read").wait_for()
    page.locator("input[type=file]").first.set_input_files(photo)
    hindi = page.locator(".picker").get_by_role("button", name="Hindi")
    playwright.expect(hindi).to_be_visible()
    hindi.click()
    with page.expect_request("**/api/photos?lang=hi-IN"):
        page.get_by_role("button", name="Read this page").click()
    page.get_by_text("It’s in Telugu, so we’ve switched to that.").wait_for()


def test_a_late_translation_does_not_pull_the_reader_back(page):
    held = []
    page.route("**/api/translate", held.append)
    page.goto("/#/add")
    page.get_by_role("button", name="Type in English").click()
    page.get_by_label("Type in English").fill("hello")
    page.get_by_role("button", name="Turn it into a page").click()
    page.goto("/#/name")
    held[0].fulfill(json={"text": "నమస్కారం"})
    page.wait_for_timeout(500)
    assert page.url.endswith("#/name")


def test_the_end_of_a_book_counts_the_letters_gained(page):
    page.goto("/#/te-sample/1")
    page.get_by_role("button", name="Show my first letters").click()
    page.get_by_role("button", name="Test me on these").wait_for()
    met = page.locator(".opener").inner_text().split("(")[1].rstrip(")")
    page.goto("/#/te-sample/5")
    page.get_by_role("button", name="Finish the book").click()
    page.get_by_text(
        f"You started this book with no Telugu letters. Now you have {met}."
    ).wait_for()


def test_a_language_without_sign_photos_says_so_before_a_photo_is_chosen(page):
    chosen = []
    page.on("filechooser", chosen.append)
    page.goto("/#/add")
    page.get_by_role("button", name="Kannada", exact=True).click()
    page.get_by_role("button", name="Choose a photo of a sign").click()
    page.get_by_text("too many Kannada signs came back wrong").wait_for()
    assert chosen == []
    for language in ("Telugu", "Gujarati", "Bengali"):
        page.get_by_role("button", name=language, exact=True).click()
        with page.expect_file_chooser():
            page.get_by_role("button", name="Choose a photo of a sign").click()
    assert page.errors == []


def test_the_owl_answers_about_letters_without_the_server(page):
    asked = []
    page.route("**/api/ask", lambda r: asked.append(1) or r.fulfill(json={"answer": "No."}))
    page.goto("/#/te-chepalu/1")
    page.get_by_role("button", name="I’ll stay here").click()
    page.get_by_role("button", name="Gooba, the helper owl").click()
    page.get_by_label("Ask your own question").fill("How is ద different from డ?")
    page.keyboard.press("Enter")
    page.get_by_text("డ is “da” (retroflex: tongue curled back).").wait_for()
    assert asked == [] and page.errors == []


def test_a_lost_connection_does_not_lose_a_photo(page):
    checks = []

    def check(route):
        checks.append(1)
        if len(checks) == 1:
            return route.abort()
        if len(checks) == 2:
            return route.fulfill(status=503, json={"detail": "We’re busy right now."})
        route.fulfill(json={"done": True, "text": "అమ్మ కథ చెప్పింది.", "partial": False})

    sent = []
    page.route(
        "**/api/photos?*", lambda r: (sent.append(1), r.fulfill(json={"job": "job-12345678"}))
    )
    page.route("**/api/photos/*", check)
    page.goto("/#/add")
    page.locator("input[type=file]").nth(0).set_input_files("web/icon-180.png")
    page.get_by_role("button", name="Read this page").click()
    box = page.get_by_label("The page", exact=True)
    playwright.expect(box).to_have_value("అమ్మ కథ చెప్పింది.", timeout=12000)
    assert (len(sent), len(checks)) == (1, 3)


def test_a_photo_that_cannot_be_read_is_not_checked_again(page):
    checks = []
    page.route("**/api/photos?*", lambda r: r.fulfill(json={"job": "job-12345678"}))
    page.route(
        "**/api/photos/*",
        lambda r: (checks.append(1), r.fulfill(status=422, json={"detail": "Try a sharper copy."})),
    )
    page.goto("/#/add")
    page.locator("input[type=file]").nth(0).set_input_files("web/icon-180.png")
    page.get_by_role("button", name="Read this page").click()
    page.get_by_text("Try a sharper copy.").wait_for()
    assert len(checks) == 1


def test_a_sample_sign_keeps_its_own_language_and_meaning(page):
    asked = []
    page.route(
        "**/api/photos?*",
        lambda r: (asked.append(r.request.url), r.fulfill(json={"job": "job-12345678"})),
    )
    page.route(
        "**/api/photos/*",
        lambda r: r.fulfill(json={"done": True, "text": "గౌతమి", "partial": False}),
    )
    page.route("**/api/pages", lambda r: r.fulfill(json=PAGE))
    page.route("**/api/say", lambda r: r.fulfill(body=b"", content_type="audio/mpeg"))
    page.goto("/#/add")
    page.get_by_role("button", name="Telugu sign").click()
    page.locator(".frame").wait_for()
    page.get_by_role("button", name="Punjabi", exact=True).click()
    page.get_by_role("button", name="Read this sign").click()
    page.get_by_label("The sign", exact=True).wait_for()
    assert "lang=te-IN" in asked[0]
    playwright.expect(page.locator(".credit")).to_contain_text("Adityamadhav83")
    page.get_by_role("button", name="Start reading").click()
    page.locator(".story .word").click()
    page.get_by_text("a name for the Godavari river").wait_for()
    assert page.errors == []


def test_the_stories_open_when_saved_pages_cannot_be_read(page):
    page.add_init_script("""
        const get = IDBObjectStore.prototype.get
        IDBObjectStore.prototype.get = function (key) {
          if (key === 'own') throw new DOMException('lost', 'UnknownError')
          return get.call(this, key)
        }
        const every = window.setInterval
        window.retries = 0
        window.setInterval = (f, ms) => (ms === 10000 && window.retries++, every(f, ms))""")
    page.goto("/#/te-sample/1")
    page.locator(".story .word").first.wait_for()
    assert page.evaluate("window.retries") == 0


def test_a_letter_with_no_example_word_can_be_tapped(page):
    page.goto("/#/")
    page.locator(".board").wait_for()
    page.evaluate("""async () => {
      const { put } = await import('./store.js')
      const met = { shown: true, pages: [], misses: 0 }
      await put('state', { stats: { ऑ: met, क: met }, lang: 'hi-IN' })
    }""")
    page.reload()
    page.locator(".board button", has_text="ऑ").click()
    page.get_by_text("You met it in another book.").wait_for()
    assert page.errors == []


def test_the_h_sign_is_not_said_to_remove_a_vowel(page):
    page.goto("/#/")
    page.locator("#stories").wait_for()
    notes = page.evaluate("""async () => {
      const { describe } = await import('./reader.js')
      return [describe('ः', 'दुः', 'hi-IN')[2], describe('ః', 'దుః', 'te-IN')[2], describe('्', 'क्', 'hi-IN')[2]]
    }""")
    assert notes == [
        "दु with a light “h” after it",
        "దు with a light “h” after it",
        "क without the “a”",
    ]
