# Anaganaga (అనగనగా)

Many of us can speak or understand a language like Telugu or Kannada but can't quite read it. We notice it on bus boards, shop signs and billboards, and in the books at home that we never open.

**Try it: https://pranavadityaboda.github.io/Anaganaga/** (no account needed)

Anaganaga helps you read it through stories. A book starts in English letters, and the real script replaces them a few letters at a time. You already know the words, so the letters are the only new part. Telugu comes first, then Hindi, then Kannada as a beta. The same method can work for other Indian scripts. In Telugu:

```
maa amma rojoo naaku oka katha cheppedi
మా aమ్మ rojoo నాకు oక కtha cheppeది
మా అమ్మ రోజూ నాకు ఒక కథ చెప్పేది
```

("My mother used to tell me a story every day.")

The aim is to read real books. Start with a short sample story, move on to selections from *Pedda Bala Siksha* (the classic Telugu primer) and Vemana's verses, or upload your own. Hindi will have Rahim's couplets and Kannada will have Sarvajna's vachanas. [SOURCES.md](content/SOURCES.md) says where each text comes from.

Built for the Read More Books track of the [Sarvam Year-End Hackathon](https://www.sarvam.ai/year-end-hackathon), December 2026.

> **Status: in progress, 25 December 2026.** One Telugu story, *Grandmother's letter*, works from start to finish on the live site: changing letters, word sounds and meanings, listening to a whole page, the letter test, the questions and signs at the end, the letter guide, the streak and saved progress. A Telugu speaker has checked the story, the meanings and the signs. All four Sarvam products have been tested with real input: a microphone recording from Chrome, photos of a printed page, and the story text. Reading a line aloud (Saaras) and uploading your own book (Document AI) are not built yet. More books and Hindi are next.

## What it does

- **Bookshelf.** See how much of each book you can already read, and continue where you stopped. The share rises as you learn letters.
- **Upload a book.** Add up to 20 pages at a time as a PDF, a photo or text. On the public demo, anyone can try 2 pages a day, and a demo code raises that to 5.
- **Keep a streak** by finishing one short page a day.
- **Read a story.** Each page introduces up to four new letters. No account or microphone is needed.
- **Tap any word** to hear it and see its meaning.
- **Check your progress** by matching words in the script to their sounds. Letters you miss are introduced again later.
- **Read a line aloud.** The app listens and lights up the words it heard. You can always skip it.
- **Read real signs.** At the end of a book you read a bus board, a shop board, a billboard and a book cover. The words weren't in the story, but you have met all their letters.
- **Look up a letter.** A pop-up on the reading page shows the letters you have met, and a guide shows every letter with each vowel.
- **Practice.** Go back over your letters or read the signs again whenever you like.
- **Remember what you read.** When you finish a book or come back to one, short questions bring back what you read.

## Quick start

You need Python 3.12, [`uv`](https://docs.astral.sh/uv/) and a [Sarvam API key](https://indus.sarvam.ai/key-management).

```bash
cp .env.example .env        # then add your SARVAM_API_KEY
uv sync
uv run --env-file .env uvicorn server.main:app --reload
```

Open http://localhost:8000. The built-in books work without an API key. Uploading and reading aloud need one.

Every push to `main` runs the letter tests and publishes `web/` on GitHub Pages. In the repo settings, set Pages to deploy from GitHub Actions once.

## Sarvam products used

| Product | Use |
|---|---|
| Saaras v4 | Times each word of the page audio, so words light up as they are read. Will also listen when you read a line aloud |
| Bulbul v4 Flash | Reads the words and pages of the built-in books |
| Sarvam 105B | Provides word meanings and recall questions |
| Document AI | Reads uploaded PDFs and page photos |

## Project structure

```
server/
  main.py          FastAPI routes, input limits and daily usage cap
  sarvam.py        calls to the Sarvam APIs
scripts/
  probe.py         calls each Sarvam product once
  build_book.py    turns a checked text into a finished book
content/           source texts and where they came from
web/
  index.html       page shell, header and footer
  languages.js     one spelling table per language
  engine.js        syllables, spelling, letter choice and coverage
  progress.js      letters learned, streak and recall
  store.js         saving in the browser
  app.js           loads the books, and switches between home and reader
  header.js        header highlight that follows the section on screen
  home.js          home page: hero, changing sentence, letters, stories, tests, FAQ
  guide.js         every letter in all its shapes, for looking things up
  scenes/          drawings for the signs at the end of a book
  reader.js        reading page, letter test, closing questions, signs and ending
  story.js         text in mixed letters, and fixed line breaks
  ink.js           the letter-change animation
  dom.js           small helper for building the page
  fonts/           Tiro Telugu and Anek Telugu, with their licences
  style.css        design values at the top, then each part of the site
  icon.svg, icon-180.png   the logo, also used as the tab and phone icon
  books/           built-in books with questions, meanings and audio
scripts/
  build_book.py    turns a checked text into a book, with meanings, questions and audio
  probe.py         checks an API key against all four products
content/           book texts and corrections, before they are built
.github/workflows/ tests and publishes the website
tests/
  engine.test.js   letter logic
  test_api.py      API routes with a fake Sarvam client
docs/superpowers/specs/   design document
```

## Design decisions

- **Plain code controls the letters.** A language model does not decide which letters to show or whether an answer is correct.
- **A syllable changes to the script only when the reader has been introduced to every sign in it.** This includes consonants written below another letter, which look different and are taught separately.
- **Uploaded books stay in the reader's browser.** Our server passes pages and voice clips to Sarvam for processing and does not store them.
- **Reading aloud never decides which letters you know.** Speech recognition can correct a mistake by itself, so the letter test decides that.
- **No book is locked.** Letters you do not know yet appear in English, so you can open any book.
- **Built-in books include their audio,** so they work when the API is unavailable.

The full reasoning is in the [design document](docs/superpowers/specs/2026-12-24-anaganaga-design.md). The [build plan](docs/superpowers/plans/2026-12-24-anaganaga-plan.md) lists the steps and checks.

## Tests

```bash
uv run pytest
uv run ruff check .
node --test tests/
```

The tests do not call Sarvam or use credits. To check your key, run `uv run --env-file .env python -m scripts.probe page.pdf` with a PDF of a Telugu page. It calls all four products and uses a small amount of credit.

## Limits

- It helps people who already understand the language when spoken. It does not teach a language from the beginning.
- Uploaded books are private and cannot be shared.
- Speech recognition can mishear, especially with strong dialects, so a line that isn't recognised doesn't mean you read it wrongly.
- Progress is saved in one browser and does not move between devices. Clearing browser data deletes it.

## Later

- More books, and new stories written for the reader's level
- Tamil, Malayalam, Bengali and other Indian scripts
- More meaning and listening support for people who understand only a little of the language
