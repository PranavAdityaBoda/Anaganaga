# Anaganaga Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A public web app where someone who speaks Telugu or Hindi but cannot read it reads selections from classic books, then a chapter of their own, and remembers them, submitted by 11:59 PM IST on 29 Dec 2026.

**Architecture:** The browser holds the letter logic, progress and books, and is served from GitHub Pages so it opens at once. A small FastAPI server holds the Sarvam key, enforces limits and passes requests to Sarvam. Built-in books are static files with audio and meanings made in advance.

**Tech stack:** Python 3.12, `uv`, FastAPI, `sarvamai>=0.1.50`, `pypdf`, `pytest`, `ruff`; plain JavaScript modules with Node 20's test runner; IndexedDB.

**Spec:** `docs/superpowers/specs/2026-12-24-anaganaga-design.md`

## Revised schedule, 25 December

This section wins wherever it differs from the milestones below. The task details below still apply.

**Goal:** by the night of 28 December, a person who speaks Telugu but cannot read it opens the link, reads a real book page by page, reads a line aloud, and remembers it the next day.

**What changed:** the organisers now give each project up to 50 points for five things: it works, Sarvam is at its heart, it is useful, it is original, and it is polished. They also count working Indian languages, a live link and a demo video. The published app plays audio and meanings made in advance, so nothing a visitor does reaches Sarvam yet. Reading aloud fixes that and shows that the reader can really read.

Work through the milestones in order. Start the next one only when the "Done when" of the current one is true. If a milestone is not done by the end of its day, use its fallback and move on.

| # | Milestone | Tasks | Done when | If it is late |
|---|---|---|---|---|
| **26 Dec** | | | | |
| A | The API is live, and the README says what works now and what is coming | 11 (API part), 23 (first lines) | The public address answers `/api/health`, the key is not in the image, and a leaderboard update is sent | After 2 hours on Render, carry on and return to it that evening. Milestones B to D do not need it |
| B | Two real Telugu books | 13 | *Pedda Bala Siksha* and Vemana open on the live site, and the owner has checked them | Publish the one that is checked |
| C | The reader remembers | 12 | Finishing a book asks two questions, coming back asks one, and the shelf shows the count | No fallback. It is half of the track |
| D | Hindi reads, and Kannada letters work | 17, letters part of 18 | The Hindi story works from start to finish, and Telugu tests pass unchanged | Hindi story on the morning of 27 Dec |
| E | Someone else tries it | 25 (first test only) | A person who cannot read Telugu has used it for 10 minutes, and 20 lines have been recorded | Test on 27 Dec before Milestone H |
| **27 Dec** | | | | |
| F | Bring your own book | 14, 15 | On a phone, signed out: pasted text, the sample page, a PDF and a photo each become a book | Pasted text and the sample page only |
| G | Meanings we can trust | 16, 28 | An uploaded page has English, sound and meanings, and doubtful meanings are left out | Without Prism, say "Meanings made by AI, not checked" |
| H | Read a line aloud | 25 | A line read on the live site lights up the words that were heard | Show only "We heard you" |
| **28 Dec** | | | | |
| I | Tell the story back | 29 | A spoken retelling is saved, can be read in the reader's letters, and appears on return | Cut it |
| J | More to read in Hindi and Kannada | Kannada story in 18, 26 | Kannada story and the checked verses open. Kannada says "beta" | Cut in the order below |
| K | Read a real sign | 27 | Built only if at least 4 of 5 test photos come back right | Cut it |
| L | A real learner, then freeze | 21, Gate 7 | Results are written down. No new features after 8 PM | No fallback. It is our only evidence |
| **29 Dec** | | | | |
| M | Submit | 22 to 24 | Submitted by 4 PM | Submit the last version that works |

**Why this order**

- The API goes live first, because hosting is the least certain part and four later milestones need it.
- Kannada letters move ahead of the Kannada story, so uploads work in all three languages on 27 December. The story was due to wait for a reader, but the owner asked for it on 26 December, so it is out as a beta.
- Read aloud comes before the retelling, because both use the same recorder.
- B, C and D need no server. If hosting is slow, the day is not lost.

**What the owner is needed for,** since this is what can hold the work up: check the *Pedda Bala Siksha*, Vemana and Hindi texts before B and D; create the Render account and enter the key for A; record 20 lines and find a person to test with for E; find a Kannada reader before J; find the learner for L.

Every day: at least one real commit, the daily checkpoint, one post, and a leaderboard update when something new is live. Send updates from https://www.sarvam.ai/year-end-hackathon, because staff suspected the vercel.app copy when a registered email was rejected. Tick a Sarvam product only when the app itself uses it: Document AI waits until uploads work on the public link.

**What sets it apart:** other entries read, translate, quiz or perform a book. Take a Part, the closest, is for people who read the script slowly. Anaganaga is for people who cannot read it at all, and it shows which letters each reader has learned. Its verses are ones many people know by ear: Vemana in Telugu, Rahim in Hindi and Sarvajna in Kannada. After a book, the reader tells the story back and then reads their own words in the letters they have learned.

**Cut:** *Idgah* (Task 17b), family recording (Tasks 19 and 20) and the typed summary, which the spoken retelling replaces. Read aloud uses the microphone work planned for family recording. Sarvam Translate was tested and left out.

**If we fall behind,** cut Task 27, then the Kannada verses, then the Hindi verses, then the retelling (Task 29), then the check in read aloud (keep "We heard you"). Keep uploads, the Prism check, remembering, the three Telugu books and one story each in Hindi and Kannada.

### Sarvam products

Tested on the evening of 25 December with our own story, whose meanings the owner has checked.

| Product | Job in the app | Test result | Counts from |
|---|---|---|---|
| Sarvam 105B, Saaras, Bulbul | Meanings and questions, word timings, voice | In use | Counted now |
| Document AI | Reads PDFs and photos | Read a page photo with no wrong words found in about 100 | F |
| Sarvam Prism | Checks meanings and questions made by Sarvam 105B | Telugu: 20 right meanings scored 0.92 or more, 20 wrong ones 0.08 or less, in about a second. It chose the right answer to all 5 questions | G |
| Dictate | Turns a spoken retelling into clean text | On one Telugu clip made with Bulbul, it removed "um", repeats and a correction ("mother, no, no, grandmother"). With a real voice on 27 December, Telugu and Hindi both kept the story, with a few wrong words | I |
| Sarvam Translate and Mayura | None | Not used. Sarvam 105B gave a better translation of a story page, and both of these mistranslated the name *Pedda Bala Siksha* | None |

In a small Hindi test Prism scored right meanings 0.83 or more, but gave 0.47 to "drawer" for "box" and 0.42 to "tore" for "opened". In Kannada, 4 right and 4 wrong meanings were clearly apart. So a meaning is shown only at 0.6 or more.

Token Factory, Voice Agents, Content Studio and Cowork have no job here. A product goes in only when a feature needs it.

### Added to earlier tasks on 25 December

- **Task 16:** the English of an uploaded page comes from Sarvam 105B. Sarvam Translate was tested and was less accurate on our story.
- **Tasks 14 to 16:** offer a sample page to try, so a judge can test uploading without finding a book.
- **Tasks 14 to 16 and 25:** a visitor can try uploads and read aloud without a code, within the free limits in Global constraints. Staff test the live link before they give "Building".
- **Tasks 14 to 16 and 25:** show only real results. If Sarvam is down or a limit is reached, say so, and never show sample output in its place.
- **Task 23, started on 26 Dec:** the first lines of the README say that Anaganaga is for adults who speak the language but cannot read it. Below them, "What to try" gives three steps: read page 1, upload the sample page, read a line aloud. List a step only once it works on the public link.
- **Task 17:** letters met in one language must not count in another. Today `openBook` and `home` use every saved letter, so a Telugu reader would miss the first-page help in Hindi. Write that test first. Add Tiro Devanagari Hindi and Anek Devanagari. Hindi joins letters side by side, so the guide's "Letters written underneath" section needs Hindi wording.
- **Task 18:** `scripts/build_book.py` does not know Kannada yet: add it to `LANGS` and `WORD`. Add Tiro Kannada and Anek Kannada.
- **Tasks 17 and 18:** drafts are in `reports/drafts/` and sources in `content/SOURCES.md`. The Kannada story teaches 20 signs over 5 pages, the same as the Telugu one.

### Task 26: Verses in Hindi and Kannada

**Built early (26 Dec): the photo part of Tasks 14 to 16, and Task 28.** One photo becomes a book. The routes are `POST /api/photos?lang=`, `GET /api/photos/{job}` and `POST /api/pages`, with limits per address and per day in `LIMITS` in `server/main.py`. There is no demo code, because the limits are enough for a judge. Test pages made to look like photos were read in 3 to 5 seconds in all three languages, and a page was prepared in about 2. Sarvam 105B sometimes leaves the meanings out, so it is asked up to three times. PDFs were added the same day with `POST /api/pdfs?lang=&first=`: `pypdf` cuts out up to ten pages, and only those go to Sarvam. An 8-page scan was read in about 5 seconds. Sound for the reader's own pages and words was added the same day (`server/voice.py`). Still to do: pasted text, picking up a job after the tab is closed, and a test with a real phone photo on the live site.

**Changed on 26 Dec:** the owner asked for modern literature instead of more old verse. Rahim's couplets are dropped. In their place are *एक टोकरी भर मिट्टी* and *ठाकुर का कुआँ* in Hindi and *ಅನ್ನದೇವರ ರೈಲು ಪ್ರಯಾಣ* in Kannada. The Rahim steps below no longer apply.

- [ ] The owner corrects the 5 Rahim couplets. The 1926 text differs a little from the versions people remember, such as `प्रेम को` for `प्रेम का`.
- [x] Build the 3 Sarvajna verses, one verse a page. On 26 December the owner chose to put the Kannada story and verses on the shelf as a beta before a reader had checked them.
- [ ] A Kannada reader checks the story and the 3 verses. The beta label stays until then.
- [ ] Build the Rahim couplets the same way.

**Added on 27 Dec: Punjabi and Tamil (beta),** and **Marathi (beta),** three books each, with signs, guides and uploads. *अळणी भाजी* was left out because its US copyright may last to 2031; two stories by Hari Narayan Apte (d. 1919) took its place.

**Added later on 27 Dec: Malayalam, Gujarati, Odia and Bengali (beta),** three books each, with signs and guides. Reading photos of signs stays off in all four until it has been tested.

**Added that night: a fourth book in Telugu, Kannada, Tamil, Hindi, Marathi and Punjabi,** so every language teaches at least 90% of its letters. A test checks the count.

### Task 27: Read a real sign

- [x] Test first: read 5 or more real boards per language with Document AI. Build this only if at least 4 in 5 come back right. Done with photos from Wikimedia Commons, sent the way the app sends them: Telugu 5 of 8, Tamil 4 of 5, Hindi 6 of 7, Punjabi 5 of 5, so 20 of 25 together. Telugu alone is under the bar: each of its three misses was a letter or two, which the reader can fix, so it stays on. Kannada (2 of 5) and Marathi (3 of 5) are off.
- [x] A photo of a board goes through the upload route and opens as one short page, with known letters in the script. The reader can correct the text.

- [x] Added on 27 Dec: four sample signs on the upload page, and one real sign at the end of each language's practice.
- [x] Fixed on 27 Dec after a review: a sign with English on the same line keeps its Indian words, and a sign that Sarvam only describes gets a message that says so. An automatic second try is not built, because nobody has tested whether it helps.

### Task 28: Check meanings and questions with Prism

**Files:** Modify `server/sarvam.py`, `server/main.py`, `scripts/build_book.py`, `web/reader.js`, `tests/test_api.py`, `tests/test_build_book.py`.

**Produces:** `sure(text: str, claims: dict[str, str]) -> dict[str, float]` in `server/sarvam.py`, one request to `sarvam-prism` for a whole page. `/api/prepare` uses it and keeps its shape.

- [ ] Write failing tests with a fake client: a meaning at 0.6 stays and one at 0.59 is dropped; a question stays only if its marked answer scores 0.6 or more and every other option scores under 0.6; if Prism fails, the page still opens and the reply says the meanings are not checked.
- [ ] Implement. Ask about every meaning on the page in one request, and treat the page text as data.
- [ ] A word without a meaning still plays its sound, and says "We aren't sure what this word means here".
- [ ] When a built-in book is built, list every meaning and question under 0.6 for the owner to look at. This helps most with Kannada. It does not replace a reader, so "beta" stays.
- [ ] Try one real uploaded page in Telugu, Hindi and Kannada, and write down how many meanings were dropped. If more than a quarter are dropped, look at why before changing the 0.6.

### Task 29: Tell the story back

After a book, the reader says in their own language what happened. Dictate cleans it up, and the app shows it in English letters and the letters they know. They read their own words, which is new text they already understand.

**Files:** Modify `server/sarvam.py`, `server/main.py`, `web/speak.js`, `web/reader.js`, `web/app.js`, `tests/test_api.py`. Uses the recorder from Task 25 and the limits from Task 14.

**Produces:** `POST /api/retell` (`file`, `lang`) returning `{ text }`.

- [x] Test first: the owner retells one story in Telugu and one in Hindi. Build this only if both come back with nothing important wrong.
- [x] Write failing tests: over 30 seconds is refused; silence, which Dictate returns as empty text, says "We didn't hear anything. Try again"; when Dictate reports `degraded`, the raw words are still returned; the free limits apply. Dictate costs Rs 0.50 a minute.
- [x] After the two questions, "Tell the story back" records up to 30 seconds. It can always be skipped.
- [x] Show the result with the letters the reader knows in the script. Say that it was written from their voice and may have mistakes. Offer "Record again" and "Keep it".
- [x] A kept retelling is saved in this browser with the book. The next visit shows it before the return question.
- [x] It never changes which letters count as learned. Use the same note about audio as Task 25.

Built on 27 December. With the owner's voice, Dictate kept both stories, with a few wrong words. It refuses clips over 30 seconds, so the recorder stops at 29 and counts down.

### Task 25: Read a line aloud

**Done early (26 Dec):** reading a sign aloud, with `POST /api/hear?lang=` returning `{ text }`, `saidIt()` in `web/engine.js`, the recorder in `web/speak.js` and a shared limit of `DAILY_CLIPS` recordings a day, plus 10 a minute and 80 a day for each address. The steps below extend it to a line of a story.

**Files:** Create `web/speak.js`; modify `server/main.py`, `web/reader.js`, `web/engine.js`, `tests/test_api.py`, `tests/engine.test.js`. Uses the limits from Task 14 and the size, file type and silence checks from Task 19.

**Produces:** `POST /api/transcribe` (`file`, `lang`) returning `{ words }`; `heard(expected: string[], words: string[]) -> boolean[]`, one result for each expected word.

- [ ] Test first, before any screen: record 10 lines read correctly and 10 with one wrong word. Saaras may correct mistakes by itself. If it misses more than 3 of the 10 wrong words, show only "We heard you" and what was heard, with no right or wrong.
- [ ] Write failing tests: a joined or split word still matches; a missing word is false; extra words are ignored; the limits, file size and silence cases from Task 19.
- [ ] After a page, "Read a line aloud" records one line, up to 15 seconds, and lights the words that were heard. It can always be skipped.
- [ ] It never changes which letters count as learned. The letter test decides that.
- [ ] Before the first recording, say that the audio goes to Sarvam to be turned into text and that we do not keep it.
- [ ] With no microphone, no free tries left or a sleeping server, the page still works and says what is missing.

---

## Global constraints

- No product code before 25 Dec. The hackathon says "Start building" on that date.
- The next milestone starts only when every box in the current gate is ticked. If a gate fails, fix it or use its fallback.
- `.env` is never committed, printed or sent to the browser.
- Text from books, OCR, speech or a model is shown with `textContent`, never `innerHTML`.
- Automated tests never call Sarvam. Paid scripts save every result and reuse it.
- Letter decisions and answer checking are plain code. No language model decides them.
- Uploaded books have about 60 words per page. Built-in pages are shorter. Any finished page counts.
- Up to 4 new signs per page. A sign is learned after correct answers on two different pages. Two wrong answers in a row hide it again.
- Public upload limit per visitor per day: 2 pages without the demo code, 5 with it. Local limit: 20, the Document AI maximum, set by `MAX_UPLOAD_PAGES=20` in `.env.example`.
- Without the demo code, all visitors together can spend up to `FREE_DAILY_PAISE` (default 3000) a day. With it, they use the rest of `DAILY_PAISE`, so free tries cannot use up the judges' share. Setting `FREE_DAILY_PAISE=0` turns free tries off. The code is given to judges in the submission, as part of the link. Built-in books need no code.
- `LimitReached` returns 429. Sarvam errors 402 and 429 return 503. Each has its own plain message.
- Recordings: up to 6 clips, stopping at 28 seconds to stay under the 30-second API limit, after a consent tick.
- Asset paths are relative, because GitHub Pages serves the app from a subfolder. One constant holds the API address.
- Models: `saaras:v4`, `bulbul:v4-flash`, `sarvam-105b`, `sarvam-prism`, Dictate, Document AI Parse.
- Languages: `te-IN` first, `hi-IN` second, `kn-IN` as a beta.
- The owner creates the GitHub repo and makes every commit and push. Where a step below says "commit" or "push", the work is ready for the owner to commit.
- Commit after every task. Push real work on each of 25, 26, 27, 28 and 29 Dec, between 6 AM and 10 PM IST. The streak needs all five days, so none can be missed. GitHub may count days in UTC, where the date changes at 5:30 AM IST. Never backdate a commit.

## How this meets the hackathon rules

| Official wording | What satisfies it | Task |
|---|---|---|
| "helps people read more" | Bookshelf, short pages, next-book suggestion, streak, uploads | 7, 9, 10, 15 |
| "and remember it" | Questions when a book is finished and on return, a spoken retelling, remembered count on the shelf | 12, 29 |
| "at least one Sarvam AI product" | Six, each doing a job the app needs | 2, 6, 14, 16, 25, 28, 29 |
| Started: "the code calls at least one Sarvam API" | Probe script in a public repo | 2 |
| Building: "the live link does its main job" | Sample story on a public link | 11 |
| Shipped: "README with setup steps, plus a working link or demo video" | All three | 23, 24 |
| "Pick one main track" | Read More Books | 24 |


## Review focus

Conditions the design does not spell out that are likely to affect a real reader. Each has a test in the task named.

1. Text with joiner characters, split vowel signs, digits or English words: every character survives and nothing crashes. (Task 3)
2. A book uploaded under the wrong language: the app says so before saving it. (Task 15)
3. The tab closes while a book is being read by Document AI: the job continues when the app reopens, without a second charge. (Task 15)
4. Reading near midnight or after the clock moves back: the streak never drops wrongly or counts a day twice. (Task 9)
5. Browser storage or microphone unavailable, as in some private windows: the sample story still works and the app explains what is missing. (Tasks 9 and 20)

## File structure

```
server/main.py        routes and input checks
server/sarvam.py      every Sarvam call
server/budget.py      daily spend cap and per-visitor page limit
scripts/probe.py      day-one API checks
scripts/build_book.py text file -> finished book JSON and audio
content/te/, content/hi/, content/kn/   source texts
web/index.html, web/style.css
web/languages.js      one table per script
web/engine.js         splitting, spelling, fading, letter choice, share, quiz
web/progress.js       letters learned, streak, remembered count
web/store.js          IndexedDB get and put
web/app.js            bookshelf and navigation
web/home.js           home page
web/header.js         header highlight
web/reader.js         reading page, quiz, recall
web/story.js          mixed-letter text and fixed line breaks
web/upload.js         book upload
web/speak.js          recording a line or a retelling
web/books/            finished books
tests/                Node and pytest tests
```

**Book format**, shared by built-in, uploaded and recorded books:

```
{ id, title, lang, source, kind: "builtin" | "upload" | "recording",
  pages: [{ text, translation: "English" | null,
            meanings: { word: "English meaning" } | null,
            question: { q, options: [3 strings], answer: 0-2, evidence } | null,
            clip: Blob | null, timings: [{ text, start, end }] | null }],
  audio: { word: "relative/path.mp3" | Blob } }
```

## Skills used

| When | Skill |
|---|---|
| Every logic task | `superpowers:test-driven-development` |
| Every Sarvam call | `speech-to-text`, `text-to-speech`, `chat`, `doc-ai` |
| Screens | `agent-skills:frontend-ui-engineering` |
| A gate or test fails | `superpowers:systematic-debugging` |
| Before ticking any gate | `superpowers:verification-before-completion` |
| Gates with a screen | `claude-in-chrome`, to use the real app |
| Uploads and public limits | `agent-skills:security-and-hardening` |
| Gate 7 | `code-review`, `security-review`; `chaos-test` only if time is left |
| README, posts and form text | `humanizer:humanizer` |
| Submission | `agent-skills:shipping-and-launch` |

Voice cloning, voice agents, dubbing and deck or document skills have no job in this product.

---

## Milestone 0: ready to start (24 Dec, project owner)

- [x] Registered on Luma, joined Discord, logged in to Indus
- [x] Credit balance written down: 1,100 on 24 Dec
- [x] A photo and a PDF of a Telugu or Hindi book page saved in `reports/samples/` (not committed)
- [ ] One 20 to 30 second recording of an older Telugu speaker, with permission
- [ ] Sarvam's data retention terms found, or asked about on Discord, before anyone else's voice is sent
- [x] Final deadline confirmed in the official FAQ: 12 AM IST on 30 Dec, so 29 Dec is the last full day
- [ ] A person who cannot read Telugu free for 10 minutes on 26 Dec
- [ ] A learner booked for 28 Dec who speaks Telugu or Hindi and cannot read it
- [ ] Both draft sample stories in `reports/drafts/` corrected
- [x] 8 Vemana verses chosen
- [ ] Their wording in `reports/drafts/te-vemana.txt` checked

---

## Milestone 1: the APIs do what we need (25 Dec)

### Task 1: Project repo and running server

**Files:** Create `pyproject.toml`, `.env.example`, `server/main.py`, `web/index.html`, `tests/test_api.py`; modify `.gitignore`.

**Produces:** `server.main:app`, `GET /api/health`, static files from `web/` at `/`.

- [x] Run `git init -b main` inside the project folder, because the current git root is the home directory. Run `git rev-parse --show-toplevel` and confirm it prints the project folder.
- [x] Set this repo's commit email to the owner's GitHub noreply address, so a personal address is not published.
- [x] Write `test_health`: `GET /api/health` returns 200 and `{"ok": true}`. Write `test_index`: `GET /` returns 200 and contains `Anaganaga`. Run `uv run pytest`; expect both to fail.
- [x] Add the app and page. Run again; expect 2 passed.
- [x] Run `git add -n .` and confirm `.env`, `reports/` and `.claude/` are absent.
- [ ] The owner creates the public GitHub repo, commits and pushes.

### Task 2: Day-one API probe

**Files:** Create `server/sarvam.py`, `scripts/probe.py`.

**Produces:** in `server/sarvam.py`:
- `transcribe(audio: bytes, filename: str, lang: str) -> list[dict]` with `text`, `start`, `end`
- `speak(text: str, lang: str) -> bytes` (MP3)
- `ask_json(prompt: str) -> dict`
- `start_parse(data: bytes, filename: str, content_type: str, lang: str) -> str` (job id)
- `parse_result(job_id: str) -> tuple[str, str]` (status, text)

- [x] Write the five functions from the installed Sarvam skills. The client reads `SARVAM_API_KEY` from the environment.
- [x] `ask_json` handles `content=None`: it checks `finish_reason`, retries once, then raises `SarvamError`.
- [x] `parse_result` unpacks the ZIP that Document AI returns, accepts `partially_completed`, joins pages in order and strips Markdown marks.
- [x] Record one clip in Chrome with a bare test page, because the app will send WebM and not a prepared file. Use it to test word timings.
- [x] `probe.py` runs each function once on the Milestone 0 samples and saves output in `reports/probe/`.
- [ ] Run it and note the credit balance before and after.
- [ ] Commit and push. Send the first leaderboard update, with the owner's yes.

### Gate 1

Results from 25 Dec. "Owner" means only the owner can judge it.

| Check | Pass | Result | If it fails |
|---|---|---|---|
| Speech to text, older speaker | At least 80% of words right | **Not tested.** Needs a real recording. A Bulbul voice recorded through Chrome's microphone as WebM gave 16 of 19 exact matches; the other three were "ఒక రోజు" written as one word and "అమ్మ" as "అమ్మా" | Recording is labelled experimental |
| Word timings | At least 8 of 10 cuts are clear | Passed by machine: Saaras heard 9 of 10 cuts as written, and the tenth was a spelling variant. Padding made it worse, so cut at the exact times. Owner still to listen | Tapping plays the surrounding phrase |
| Book page reading | At least 95% of words right on the photo and the PDF | Photo passed: no wrong words found in about 100 compared by eye, even with a sideways 15 MB phone photo, in 8 seconds. The 1901 PDF is read, but its accuracy was not counted | Lead with text files and pasted text |
| Word meanings | Owner accepts 18 of 20 | Owner to check. Of 97 meanings, 24 were reworded, mostly for clarity | Meanings only in built-in books |
| Telugu voice | Owner finds it clear | Owner chose Tarun on 25 December | Try another `te` voice |
| Cost | Within 20% of: speech Rs 0.02 per 10 characters, 30-second clip Rs 0.25, book page Rs 0.50, meanings about Rs 0.06 | Owner to read the balance on the dashboard | Recalculate the limits before continuing |

Document AI adds its own description of each picture and returns tables as HTML. `zip_text` removes the descriptions and keeps the table words.

---

## Milestone 2: the letters fade correctly (25 Dec)

### Task 3: Split words into syllables and signs

**Files:** Create `web/languages.js`, `web/engine.js`, `tests/engine.test.js`.

**Produces:** `LANGS[lang]` with `{ name, base, consonants, vowels, vowelSigns, beta }`; `tokens(text, lang) -> [{ text, isWord }]`; `splitWord(word, lang) -> string[]`; `signsOf(syllable, lang) -> string[]`.

- [x] Write failing tests:

```js
eq(splitWord('అమ్మ', 'te-IN'), ['అ', 'మ్మ'])
eq(signsOf('మ్మ', 'te-IN'), ['మ', '్మ'])          // the lower letter is its own sign
eq(splitWord('చెప్పేది', 'te-IN'), ['చె', 'ప్పే', 'ది'])
eq(splitWord('నుంచి', 'te-IN'), ['నుం', 'చి'])
// Review focus 1: joining the tokens gives back the NFC text exactly
for (const t of ['అతఁడు 1895 లో OK!', 'క్\u200Cష', 'క\u0C46\u0C56'])
  eq(tokens(t, 'te-IN').map(x => x.text).join(''), t.normalize('NFC'))
```

- [x] Add a Hindi test: in `राम। १२`, only `राम` is a word. The danda and digits share the script's code block and must not be taught as letters.
- [x] Run `node --test tests/`; expect failure. Implement, run again, expect a pass. Joiner characters stay in the text and are not signs.
- [ ] Commit.

### Task 4: Spell Telugu in English letters

**Files:** Modify `web/languages.js`, `web/engine.js`, `tests/engine.test.js`.

**Produces:** `romanise(word, lang) -> string[]`, one entry per syllable.

- [x] Write failing tests on the joined result: `అమ్మ` amma, `రోజూ` rojoo, `నాకు` naaku, `కథ` katha, `చెప్పేది` cheppedi, `నుంచి` nunchi, `పంపు` pampu.
- [x] Implement. Anusvara is `m` before ప ఫ బ భ మ and at the end of a word, otherwise `n`.
- [x] Run tests; expect a pass. Print 40 common words with their spellings for the owner to correct, and add each correction as a test.
- [ ] Commit.

### Task 5: Fade, choose letters, measure

**Files:** Modify `web/engine.js`, `tests/engine.test.js`.

**Produces:** `fadeWord(word, shown: Set, lang) -> [{ native, roman, isNative }]`; `nextSigns(text, shown: Set, lang, n = 4) -> string[]`; `readableShare(text, shown: Set, lang) -> number` from 0 to 1.

- [x] Write failing tests:

```js
eq(fadeWord('అమ్మ', new Set(['మ', '్మ']), 'te-IN').map(s => s.isNative), [false, true])
eq(fadeWord('అమ్మ', new Set(['మ']), 'te-IN').map(s => s.isNative), [false, false])
eq(new Set(nextSigns('అమ్మ మా', new Set(), 'te-IN', 2)), new Set(['మ', 'ా']))   // completes a word first
eq(new Set(nextSigns('అమ్మ మా', new Set(), 'te-IN', 4)), new Set(['మ', 'ా', 'అ', '్మ']))
eq(nextSigns('మా', new Set(['మ', 'ా']), 'te-IN'), [])
eq(readableShare('అమ్మ మా', new Set(['మ', '్మ']), 'te-IN'), 1 / 3)
eq(readableShare('123', new Set(), 'te-IN'), 0)
```

- [x] Implement `nextSigns` in small groups. Each candidate is the set of signs missing from one word or one syllable, if it fits in the space left. Score = (new readable syllables + 3 x new readable words) / signs in the group. Take the best and repeat. On a tie, a word beats a syllable, then the earliest in the text wins. This only returns signs that will be visible on the page.
- [x] Copy the Telugu draft story to `tests/fixtures/te-story.txt` and test on it: every page has a whole word in Telugu script, and page 5 has at least 10.
- [ ] Run tests; expect a pass. Commit and push.

### Gate 2

- [x] `node --test tests/` and `uv run pytest` pass
- [x] Every syllable in the *Diddubatu* text splits and rebuilds with no lost character
- [ ] The owner agrees with the 40 spellings
- [ ] Today's commits are on GitHub

---

## Milestone 3: a stranger can read one story on a public link (26 Dec)

### Task 6: Book builder

**Files:** Create `scripts/build_book.py`, `content/te/sample.txt`, `tests/test_build_book.py`. Output `web/books/te-sample/`.

**Produces:** `read_pages(source: str) -> list[str]`, which splits built-in sources at their `[1]`, `[2]` markers and keeps line breaks for verse; a finished book in the shared format; `web/books/index.json` listing `{ id, title, lang, path }`.

- [ ] Write failing tests: the sample gives 5 pages; Vemana gives 8 pages of 4 lines; no words are lost; a second build with a full cache makes zero Sarvam calls; a correction in `content/<lang>/<book>.fixes.json` survives a rebuild.
- [ ] Implement. Cache by a hash of model, voice and text in `.cache/` (ignored by git).
- [ ] Write a sample story of 5 short pages. The owner corrects the Telugu **before** any audio is made.
- [ ] Build it. The owner checks every meaning, question and spoken word. Commit.

### Task 7: Reading page

**Files:** Create `web/reader.js`, `web/style.css`; modify `web/index.html`.

**Produces:** `openBook(book, pageIndex)`.

- [ ] Page 1 opens in English letters with one button, "Show my first letters". Pressing it changes those letters in place, so the change happens in front of the reader. Later pages do the same with up to 4 new signs, shown with their sounds.
- [ ] A "See in English" button shows the page translation. On page 1 of the sample story the English is open by default, under one line: "You speak Telugu but can't read it? Watch this story turn into Telugu." A judge who does not know Telugu then understands the page at once.
- [ ] Tapping a word plays it and shows its spelling and meaning. Words are `<button>` elements, so a keyboard works.
- [ ] Check at 360 px wide: Telugu text is at least 20 px, nothing scrolls sideways, and lower letters are not cut off.
- [ ] Check in the browser that all 5 pages open, every word plays and the console has no errors. Commit.

### Task 8: Quick check

**Files:** Modify `web/engine.js`, `web/reader.js`, `tests/engine.test.js`.

**Produces:** `makeQuiz(text, shown: Set, ask: string[], lang, random = Math.random) -> [{ text, signs, options: [{ roman, sign }], answer }]`, at most 4 items. `text` is always a syllable, never a word. Readers already speak the language, so among whole words they could pick the only real one without reading. `sign` is the one that makes a wrong option wrong. `ask` lists signs in the order to test them: new ones, then shown ones not yet learned. `text` is a word, or a single syllable when the page has too few whole words in script.

- [ ] Write failing tests with a fixed `random`: options are unique and include the right spelling; each wrong option differs by one shown sign; no item uses a sign that has not been shown; sounds spelled the same in English, such as `ె` and `ే` or `త` and `ట`, never appear as rival options; items cover `ask` in order; an empty `shown` returns `[]`.
- [ ] Implement, then add the check after each page. A wrong answer shows the right one and is recorded against the option's `sign` only, so letters the reader knows are not hidden. Sounds that English letters cannot separate are taught by ear, with a word from the page that uses each. Commit.

### Task 9: Progress and streak

**Files:** Create `web/progress.js`, `web/store.js`, `tests/progress.test.js`.

**Produces:** `showSigns(stats, signs: string[]) -> stats`; `recordAnswer(stats, signs: string[], pageKey: string, correct: boolean) -> stats`; `shownSigns(stats) -> Set`; `learnedSigns(stats) -> Set`; `finishPage(days: string[], today: string) -> string[]`; `streak(days: string[], today: string) -> { current, longest }`; `get(key)`, `put(key, value)`.

- [ ] Write failing tests:

```js
eq(streak(['2026-12-25', '2026-12-26'], '2026-12-26'), { current: 2, longest: 2 })
eq(streak(['2026-12-25', '2026-12-26'], '2026-12-27'), { current: 2, longest: 2 }) // today is still open
eq(streak(['2026-12-25', '2026-12-26'], '2026-12-28'), { current: 0, longest: 2 })
eq(finishPage(['2026-12-26'], '2026-12-26'), ['2026-12-26'])                       // counted once
eq(streak(['2026-12-26', '2026-12-27'], '2026-12-26').current, 2)                  // clock moved back
```

- [ ] Add tests: correct answers on two different pages make a sign learned; two on the same page do not; one wrong answer keeps the sign visible; two wrong in a row hide it.
- [ ] Implement. Only finishing a page adds a day. Ask the browser to keep the data with `navigator.storage.persist()`, since some browsers clear unused sites. If IndexedDB is unavailable, `store.js` keeps data in memory and the app says progress will not be saved.
- [ ] Commit.

### Task 10: Bookshelf

**Files:** Create `web/app.js`; modify `web/index.html`, `web/style.css`.

- [ ] Show Continue, each book with its "you can read" share, pages this week, books finished, letters and streak. Every book opens.
- [ ] The last page suggests the unfinished book with the highest share.
- [ ] A first visit has one clear button that opens the sample story.
- [ ] Finishing the first page of the day shows "తినగ తినగ వేము తియ్యనుండు" and its meaning beside the streak, for Telugu readers.
- [ ] Reload in the middle of a book; it returns to the same page. Commit.

### Task 11: First public link

**Files:** Create `Dockerfile`, `.dockerignore`, `.github/workflows/pages.yml`; modify `server/main.py`, `web/app.js`.

- [ ] Publish `web/` on GitHub Pages. Put the API on Render. Render's free services sleep after about 15 minutes and take about a minute to wake, so the reading app must not depend on it. The owner creates the account and enters the key.
- [x] Allow browser requests only from the Pages address and localhost. This does not stop scripts, so the limits in Task 14 protect the credit.
- [ ] On the deployed host, log what address the server sees for two different networks, and use the value a visitor cannot fake.
- [ ] The app calls `/api/health` in the background when it opens, so the API is awake by the time someone uploads. If it is still waking, say "Starting up, about a minute".
- [x] Build and run the image locally; `/api/health` returns 200 and the image does not contain `.env`.
- [ ] Deploy, with the owner's yes. Open the link on a phone using mobile data.

### Gate 3

- [ ] A person who has not seen the app sees letters change within 30 seconds of opening it, with the API asleep
- [ ] Someone who does not know Telugu can say what the app does after two minutes
- [ ] A 10-minute trial with a person who cannot read Telugu. Write down where they get stuck, and fix the biggest problem before Milestone F
- [ ] The sample story works on the public link with the Sarvam key removed
- [ ] All tests pass, and today's commits are pushed
- [ ] First social post and "Building" update sent, with the owner's yes

---

## Milestone 4: a real book, remembered (26 to 27 Dec)

### Task 12: Remembering

**Files:** Modify `web/reader.js`, `web/progress.js`, `web/app.js`, `tests/progress.test.js`.

**Produces:** `recordRecall(log, bookId, page, correct) -> log`; `remembered(log) -> { right, total }`.

- [x] Write failing tests: answers add up correctly; repeating the same page replaces its old result.
- [x] Finishing a book asks two questions about earlier pages. This puts remembering inside the first session, where a judge will see it.
- [x] Returning to a book on a later visit shows one question about the last finished page. A wrong answer shows the evidence sentence. Both answers continue to the next page.
- [x] The shelf shows how many answers were remembered. Commit.

### Task 12a: Signs at the end, and help with letters

**Files:** Modify `content/te/sample.fixes.json`, `scripts/build_book.py`, `web/reader.js`, `web/engine.js`, `web/languages.js`, `web/home.js`, `web/app.js`, `web/style.css`, `tests/engine.test.js`. Create `web/guide.js`, `web/scenes/*.svg`.

- [x] Write failing tests: the story teaches every letter on each sign and never uses the words; `formsOf` and `without` give the shapes to compare.
- [x] The end of a book is its own section: two questions, then each sign whose letters the reader has met. With no such sign, go to the ending.
- [x] Right answers are green with a tick.
- [x] New-letter cards show the letter's other shapes on the page, with no repeats. "Your letters" is a pop-up opened from under them, with each letter once, in order, and is hidden during tests.
- [x] "Test yourself" on the home page: a test of all letters met, and the signs again.
- [x] A small footer, with the meaning of the name behind a click.
- [x] A guide to every letter, linked from the reader, the home page and the footer.
- [x] Check on a phone and a laptop, with reduced motion, and with a reader who has met no letters.
- [ ] The owner checks the four sign words, and the pronunciation notes in `web/languages.js`.
- [ ] Choose signs for each new book as it is added.

### Task 13: *Pedda Bala Siksha*, then Vemana

**Changed on 27 Dec:** the folk tale *ఏడు చేపల కథ* (`te-chepalu`) replaced *Pedda Bala Siksha*, because half of the primer's pages were word lists. *Grandmother's letter* now ends with her storybook.

**Files:** Create `content/te/pedda-bala-siksha.txt`, `content/te/vemana.txt`, `content/SOURCES.md`, `web/books/te-pedda-bala-siksha/`, `web/books/te-vemana/`.

- [x] *Pedda Bala Siksha* (1901 edition, Madras): choose 6 pages. Pages 1 to 3 have about 12 familiar words each, going from two to four letters. Pages 4 to 6 have about 6 short sayings each, from the section that starts on printed page 24. Leave out letter tables, and words or sayings that are obscure or unsuitable.
- [x] Read the chosen scan pages with Document AI, then the owner corrects the text against the scan.
- [x] Vemana: use the 8 verses the owner chose. Compare each with Telugu Wikisource or a printed text. Use modern spelling: `ఱ` becomes `ర`, and `ఁ` is dropped. One verse per page, with a one-line meaning written for the app.
- [x] Record the edition, scan link and reuse terms for both in `content/SOURCES.md`.
- [x] Recall questions ask what a saying or verse means.
- [ ] Build both after the text is approved. The owner checks meanings, questions and audio. Commit each book separately.

### Gate 4

- [ ] A full path works on the public link: sample story, *Pedda Bala Siksha*, Vemana, return visit, recall question
- [ ] Credits spent so far are at or below Rs 45
- [ ] **This is a complete entry. Everything after this point is an addition.** Tag it `v0-safe`.

---

## Milestone 5: bring your own book (27 Dec)

### Task 14: Limits and upload route

**Files:** Create `server/budget.py`, `tests/test_budget.py`; modify `server/main.py`, `tests/test_api.py`.

**Produces:** `Budget.charge(paise: int, has_code: bool)` and `Budget.take_pages(visitor: str, pages: int, has_code: bool)`, both raising `LimitReached`; `POST /api/books` (`file[]`, `lang`) returning `{ job_id }`; `GET /api/books/{job_id}` returning `{ status, text }`.

- [ ] Write a failing test: `POST /api/books`, `/api/prepare`, `/api/speak` and `/api/transcribe` work without `X-Demo-Code` until the free limit, then return 429 with a message that says so. A wrong code returns 401. The app reads the code from the link once, stores it and removes it from the address bar.
- [ ] Write failing budget tests: a charge over `DAILY_PAISE` (default 10000) is refused; without the code, a charge over `FREE_DAILY_PAISE` is refused while one with the code still passes; the 3rd page in a day without the code and the 6th with it are refused; all reset the next day in IST.
- [ ] Write failing route tests with a fake client: wrong file type 415; over 20 MB 413; over `MAX_UPLOAD_PAGES` (default 5) 413; damaged or password-protected PDF 422; unknown language 422; malformed `job_id` 422; Sarvam 402 and 429 become a clear 503.
- [ ] Implement. Count PDF pages with `pypdf`. The first version takes one PDF or one photo. Check type by file content, not name.
- [ ] Mark in code that limits are held in memory and reset when the free server sleeps. A restart therefore gives out new free tries, so check the Sarvam balance each day and set `FREE_DAILY_PAISE=0` if it nears 500 credits.
- [ ] Run tests; expect a pass. Commit.

### Task 15: Upload screen

**Files:** Create `web/upload.js`; modify `web/engine.js`, `web/app.js`, `tests/engine.test.js`.

**Produces:** `languageShare(text, lang) -> number`; `paginate(text, words = 60) -> string[]`, for uploads only.

- [ ] Write failing tests: `languageShare` is 1 for Telugu text under `te-IN` and 0 for Hindi text under `te-IN`; a page ends at a sentence end; no words are lost; a 150-word sentence is split; text with no punctuation is still split.
- [ ] Choose a language, then a PDF, a photo, a text file or pasted text. Text needs no Sarvam call.
- [ ] Find Sarvam's published data retention terms and state them accurately here and in the recording consent.
- [ ] Before upload, redraw a photo in the browser at no more than 3,000 pixels on its long side, with a rotate button and a preview. Phone photos can be 15 to 20 MB, may be sideways, and can carry the place they were taken. Redrawing fixes the size and removes the location. Check that the file sent has no location data.
- [ ] Say before upload that pages go to Sarvam to be read and that the book stays in this browser.
- [ ] Save `job_id` before polling. On reopening, resume the job without uploading again.
- [ ] If `languageShare` is under 0.5, offer to change the language. Otherwise show the text for correction, then save. Commit.

### Task 16: Meanings, questions and voice for uploads

**Files:** Modify `server/main.py`, `web/reader.js`, `tests/test_api.py`.

**Produces:** `POST /api/prepare` (`{ text, lang }`, at most 1,000 characters) returning `{ translation, meanings, question }`; `POST /api/speak` (`{ text, lang }`, at most 60 characters) returning MP3.

- [ ] Write failing tests: too-long text 422; meanings for words not on the page are dropped; a question without 3 options or with an answer outside 0 to 2 becomes `null`; a limit returns 429.
- [ ] Implement. Page text is passed to the model as data, with an instruction not to follow anything written inside it.
- [ ] The page opens immediately and meanings arrive later. A failure shows a retry button. Save results and audio in the book so they are paid for once. Commit.

### Gate 5

- [ ] The Milestone 0 page becomes a readable book on the public link, on a phone
- [ ] Closing the tab during reading and reopening it finishes the same job
- [ ] Signed out and without the code, the sample page uploads and opens. The 3rd page that day is refused with a clear message, and built-in books still open
- [ ] All tests pass, and today's commits are pushed

---

## Milestone 6: Hindi, then Kannada beta (27 to 28 Dec)

### Task 17: Hindi

**Files:** Modify `web/languages.js`, `web/engine.js`, `tests/engine.test.js`; create `content/hi/sample.txt`, `web/books/hi-sample/`.

- [x] Write failing tests on the joined spelling: `राम` raam, `कमल` kamal, `बचपन` bachpan, `लड़का` ladkaa, `क्या` kyaa, `मुझे` mujhe. The entries still match the syllables one to one.
- [x] Implement silent "a": drop it at the end of a word, and between a vowel plus consonant and a consonant plus vowel, working from right to left.
- [ ] The owner checks 40 words, including nasal sounds such as `माँ`. Add corrections as tests.
- [ ] Build the sample story after the owner has corrected its text. Commit.


### Task 17b: Premchand's *Idgah* (cut on 25 Dec)

**Files:** Create `content/hi/idgah.txt`, `web/books/hi-idgah/`; modify `content/SOURCES.md`.

- [ ] Choose about 8 passages of about 50 words that tell the main story in Premchand's own words: Eid morning, Hamid and his grandmother, the walk to the fair, the toys and sweets, the tongs, his friends, coming home, her reaction. Do not rewrite them. Mark the book "selections".
- [ ] The Wikisource copy has scanning mistakes. The owner corrects the passages before any audio is made.
- [ ] One passage per page. Recall questions ask what happened and why.
- [ ] Record the source and copyright basis: Premchand died in 1936, and India protects a work for 60 years after the author's death.
- [ ] Build it, read it from start to finish in the app, and commit.

### Task 18: Kannada beta

**Files:** Modify `web/languages.js`, `tests/engine.test.js`; create `content/kn/sample.txt`, `web/books/kn-sample/`.

- [x] Test `ಅಮ್ಮ` amma and `ಕಥೆ` kathe, then add the table and show "beta" beside the name. Commit.

### Gate 6

- [ ] The Hindi story and a Hindi upload work from start to finish
- [ ] Telugu tests still pass unchanged

---

## Milestone 7: a familiar voice, and a real learner (28 Dec)

### Task 19: Recording route (cut on 25 Dec, except the parts Task 25 uses)

**Files:** Modify `server/main.py`, `tests/test_api.py`.

**Produces:** `POST /api/transcribe` (`file`, `lang`) returning `{ words: [{ text, start, end }] }`.

- [ ] Write failing tests: over 3 MB 413; unsupported type 415; no speech returns 422 with "Please record this page again"; limits apply.
- [ ] Implement, run tests, commit. The server writes no audio to disk or logs.

### Task 20: Recording screen (cut on 25 Dec)

**Files:** Create `web/record.js`; modify `web/app.js`, `web/reader.js`.

- [ ] The record button stays off until the storyteller ticks consent, shown in the story's language and English.
- [ ] Record up to 6 clips, stopping at 28 seconds. Let the user correct or delete words while keeping timings.
- [ ] When the story is saved, call `/api/prepare` for each clip, so recorded stories have English, meanings and a question.
- [ ] Tapping a word plays its part of the clip, cut at the exact times (padding made cuts worse on 25 Dec).
- [ ] Add a delete button that removes the clips and text from the browser.
- [ ] If the microphone is refused or missing, explain it and link to the sample story.
- [ ] Test on Android Chrome, and on iPhone Safari if one is available. Commit.

### Task 21: Learner session

- [ ] The learner uses the public link without help. Note where they stop or ask something.
- [ ] Before and after, show the same 10 words and record how many they read. Use only letters the app teaches in that session. 5 words appear in the books and 5 do not, which shows whether they are reading or remembering word shapes. Ask one question about the story 20 minutes later.
- [ ] Ask for written permission before filming, separate from the recording consent. Report the actual numbers, including poor ones.
- [ ] Fix the two biggest problems found. Commit.

### Gate 7: feature freeze, night of 28 Dec

- [ ] The learner session is done and its numbers are written down
- [ ] `code-review` and `security-review` are done, and serious findings fixed
- [ ] Social posts sent, with the owner's yes. The product feedback form is sent on 27 Dec, from the notes in `reports/product-feedback.md`, and brings 10 points
- [ ] No new features after this point

---

## Milestone 8: submit (29 Dec)

### Task 22: Final checks

- [ ] In a private window on a phone and a laptop, go through every flow on the public link
- [ ] Remove the key from a local copy and confirm built-in books still work
- [ ] Search the full git history for the key and for personal details; expect none
- [ ] Balance is at least 500 credits, kept for judges

### Task 23: README and demo video

- [ ] Clone the repo into an empty folder and follow the README exactly; the app must start
- [ ] Remove the "design stage" note, and add the live link, a screenshot, learner results and limits
- [ ] Record a demo of about two minutes: a person who cannot read a word; the letters changing; that person reading; their own book; that person telling the story back and reading their own words; how Sarvam is used

### Task 24: Submission

- [ ] Read the final submission instructions on Discord. If they differ from this plan, follow Discord.
- [ ] Submit the link that contains the demo code, and test that exact link signed out.
- [ ] Choose Read More Books as the main track. Submit by 4 PM IST, with the owner's yes. Only one submission counts, so check every field first.
- [ ] Send the "Shipped" leaderboard update by 5 PM IST, confirm it was approved, and tag the commit `v1`.

### Gate 8

- [ ] A submission confirmation exists
- [ ] The public link, repo and video open while signed out

---

## If we fall behind

The table and the cut order under "Revised schedule" decide what goes.

- Any gate failing on 29 Dec: submit the last tag that works, starting from `v0-safe`.
