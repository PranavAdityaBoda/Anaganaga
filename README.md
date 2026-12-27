# Anaganaga (అనగనగా)

**For adults who speak a language like Telugu but cannot read it.**

Many of us can speak or understand a language like Telugu or Kannada but can't quite read it. We notice it on bus boards, shop signs and billboards, and in the books at home that we never open.

**Try it: https://anaganaga.onrender.com/** (no account needed)

Watch the two-minute demo:
https://github.com/user-attachments/assets/084630ea-4a43-44c2-859b-39fc0d719c1d


Or see how a story works in [this 38-second clip](https://x.com/Sonic135792/status/2137087929759805928).

Anaganaga helps you read it through stories. A book starts in English letters, and the real script replaces them a few letters at a time. You already know the words, so the letters are the only new part. It works in Telugu, Kannada, Tamil, Hindi, Marathi and Punjabi. The same method can work for other Indian scripts. In Telugu:

```
maa amma rojoo naaku oka katha cheppedi
మా aమ్మ rojoo నాకు oక కtha cheppeది
మా అమ్మ రోజూ నాకు ఒక కథ చెప్పేది
```

("My mother used to tell me a story every day.")

The aim is to read real books. In Telugu, start with a short story, then read the folk tale of the seven fishes and Vemana's verses. [SOURCES.md](content/SOURCES.md) says where each text comes from.

Built for the Read More Books track of the [Sarvam Year-End Hackathon](https://www.sarvam.ai/year-end-hackathon), December 2026.

> **Status: in progress, 27 December 2026.** Three books each in Telugu, Kannada (beta), Tamil (beta), Hindi, Marathi (beta) and Punjabi (beta) work from start to finish.

## What to try

1. Pick a language, open *Grandmother's letter* and read page 1. Press "Show my first letters" and watch them change.
2. Tap any word to hear it, or press "Listen to this page".
3. Finish the book, answer the questions about it, and read four street signs in letters you have just learned.
4. Under Stories, press "Add a page or a sign" and take a photo of any printed page in one of the six languages, or add a PDF. To read a sign without going out, choose one of the sample photos there.

## What works now

- **Eighteen books in six languages,** three in each. Every language starts with a short story written for this app. Then:
  - Telugu: *ఏడు చేపల కథ*, the folk tale of the seven fishes, and eight of Vemana's verses
  - Kannada (beta): *ಅನ್ನದೇವರ ರೈಲು ಪ್ರಯಾಣ* by Niranjana and three of Sarvajna's verses
  - Tamil (beta): *காக்காய்ப் பார்லிமெண்ட்* and *புதிய கோணங்கி* by Subramania Bharati
  - Hindi: *ठाकुर का कुआँ* by Premchand and *एक टोकरी भर मिट्टी* by Madhavrao Sapre
  - Marathi (beta): *उलटीकडून सुरुवात* and *ईसाप* by Hari Narayan Apte
  - Punjabi (beta): *ਸ਼ਹਿਰ ਗਿਆ ਕਾਂ* and *ਆਲਸੀ ਮਾਣੋ ਬਿੱਲੀ* by Iqbal Singh Hamjapur

  "Beta" means nobody who reads that language has checked the text yet. Letters learned in Hindi count in Marathi too, because both use the same script. Each page introduces up to four new letters. No account is needed.
- **Tap any word** to hear it and see its meaning, or listen to the whole page while the words light up.
- **Check your progress** by matching letters to their sounds. Letters you miss twice go back to English and are taught again on the next page that uses them, even one you have already read.
- **Remember what you read.** When you finish a book, you can answer two questions about it, or four for a longer book. After another reading, the questions are about other pages. Coming back on another day starts with one question about the last page you finished.
- **Stop or keep going at the end.** The last page shows a line from the book as it looked when you started and as it looks now. From there you choose: answer questions, tell the story back, read signs or pick a new story.
- **Tell the story back.** At the end of a book you can say what happened in your own words, for up to 30 seconds. The app writes it down and shows it in the letters you know. You can open the story in English, page by page, to see what you left out. If you keep it, you see it again the next day you open the book, with any letters you've learned since. It isn't scored, and you can skip it.
- **Read real signs.** Bus boards, shop boards, billboards and book covers come with the short stories and the modern ones. The words aren't in the story, but the story teaches all their letters. You can also try them before the story, with help on the letters you haven't met. Say the sign into your microphone and the app tells you whether it heard the right word.
- **End practice on a real sign.** The last sign in each language's practice is a photo of a real one, such as a farmers' market board or a police station.
- **Read a sign you saw.** Take a photo of a real sign in Telugu, Tamil, Hindi or Punjabi and drag a box around it. It opens as one short page with your photo above the words. If there's no sign nearby, try one of the four sample photos.
- **Read pages of your own.** Take a photo of a page in any of the six languages, or choose a PDF and the page to start from. The app reads the photo, or up to ten pages of the PDF, you fix anything that looks wrong, and it opens in English letters like the other stories. Every word gets a meaning, except the ones the app isn't sure about. You can listen to the whole page or tap a word to hear it. The page is saved only in your browser.
- **A shelf for each language, and a streak.** Each book says how hard it is. See how much of each book you can already read, continue where you stopped, and count the days you read in a row.
- **Look up a letter** in a guide that shows every letter with each vowel.

## Coming next

- A check of the Kannada, Tamil, Marathi and Punjabi books by people who read them.

## Quick start

You need Python 3.12, [`uv`](https://docs.astral.sh/uv/) and a [Sarvam API key](https://indus.sarvam.ai/key-management).

```bash
cp .env.example .env        # then add your SARVAM_API_KEY
uv sync
uv run --env-file .env uvicorn server.main:app --reload
```

Open http://localhost:8000. The books work without an API key. You need one to build new books.

Every push to `main` runs the letter and server tests and publishes `web/` on GitHub Pages. In the repo settings, set Pages to deploy from GitHub Actions once.

## Sarvam products used

| Product | Use |
|---|---|
| Saaras v4 | Times each word of the page audio, so words light up as they are read. Also writes down what you say when you read a sign, and plain code compares it with the sign |
| Bulbul v4 Flash | Reads words and whole pages out loud, in the built-in books and in your own pages |
| Sarvam 105B | Provides word meanings and recall questions, for the built-in books and for your own pages |
| Document AI | Reads photos of pages and signs, and PDFs, into text |
| Dictate | Writes down your retelling of a story as clean sentences, without the pauses and repeats |
| Sarvam Prism | Checks each meaning and question made for your own page. Anything it scores under 0.6 is left out |

## Project structure

```
Dockerfile         the API server, without any key inside
server/
  main.py          FastAPI routes, input limits and daily usage cap
  sarvam.py        calls to the Sarvam APIs
  prepare.py       English, meanings and a question for a page, and the Prism check
  voice.py         reads a page out loud and times its words
  pdf.py           cuts pages out of a PDF, in a process with time and memory limits
  counts.py        how much everyone has used today, in memory
web/
  index.html       page shell, header, footer and the opening words of the home page
  start.js         hides those words when the link goes to a book or another page
  languages.js     one spelling table per language
  engine.js        syllables, spelling, letter choice and coverage
  progress.js      letters learned, streak and recall
  store.js         saving in the browser
  app.js           loads the books, and switches between home and reader
  header.js        header highlight that follows the section on screen
  home.js          home page: hero, changing sentence, letters, stories, tests, FAQ
  guide.js         every letter in all its shapes, for looking things up
  scenes/          drawings for the signs at the end of a book
  signs/           photos of real signs, and how the practice ones sound
  signs.js         what those photos say, and who took them
  speak.js         records the microphone and asks the server what was said
  own.js           reads a photo or PDF and keeps its pages in the browser
  reader.js        reading page, letter test, closing questions, signs and ending
  story.js         text in mixed letters, and fixed line breaks
  ink.js           the letter-change animation
  dom.js           small helper for building the page
  fonts/           Tiro and Anek for each script, with their licences
  404.html         shown for an address that doesn't exist
  style.css        design values at the top, then each part of the site
  icon.svg, icon-180.png   the logo, also used as the tab and phone icon
  books/           built-in books with questions, meanings and audio
scripts/
  build_book.py    turns a checked text into a book, with meanings, questions and audio
  probe.py         checks an API key with Bulbul, Saaras, Sarvam 105B and Document AI
content/           book texts, corrections and where the texts came from
.github/workflows/ tests and publishes the website
tests/
  engine.test.js   letter logic
  test_api.py      API routes with a fake Sarvam client
  test_browser.py  the reading and upload pages in a real browser
docs/superpowers/specs/   design document
```

## Design decisions

- **Plain code controls the letters.** A language model does not decide which letters to show or whether an answer is correct.
- **A syllable changes to the script only when the reader has been introduced to every sign in it.** This includes consonants written below another letter, which look different and are taught separately.
- **What goes where is on one page.** "Privacy and terms", linked in the footer, says what stays in the browser, what goes to Sarvam and what the server remembers.
- **Our server stores no uploads.** It passes pages and voice clips to Sarvam for processing, and the finished book is saved only in the reader's browser. Limits, below, says how long Sarvam keeps a file.
- **Reading aloud never decides which letters you know.** Speech recognition can correct a mistake by itself, so the letter test decides that.
- **No book is locked.** Letters you do not know yet appear in English, so you can open any book.
- **The opening words are in the page itself,** so they show before the stories have loaded. The larger fonts load after the stories.
- **Built-in books include their audio,** so they work when the API is unavailable.

The full reasoning is in the [design document](docs/superpowers/specs/2026-12-24-anaganaga-design.md). The [build plan](docs/superpowers/plans/2026-12-24-anaganaga-plan.md) lists the steps and checks.

## Tests

```bash
uv run pytest
uv run ruff check .
node --test
```

The browser tests are skipped unless Playwright is there. To run them:

```bash
uv run --with playwright playwright install chromium
uv run --with playwright pytest tests/test_browser.py
```

Set `CHROMIUM` to the path of a Chromium program to use that one instead.

`DAILY_CLIPS` in `.env` limits how many recordings all visitors can send in a day (400 by default). A recording costs Rs 0.25 at most. The counts are kept in memory, so they start again when the server restarts. One address can send 10 a minute and 80 a day. `DAILY_RETELLS` (200) does the same for stories told back, which cost Rs 0.25 each, and one address can send 15 a day. `DAILY_PHOTOS` (200) and `DAILY_PAGES` (500) do the same for photos and for preparing pages, and one address can send 10 photos a day. A photo costs Rs 0.50. `DAILY_PDFS` (20) does it for PDFs, and one address can send 3 a day. A PDF costs up to Rs 5, because each of its ten pages costs as much as a photo. A photo or PDF that our server turns away, such as one locked with a password, doesn't count towards that address's day. A call to Sarvam that fails doesn't count towards the shared limit, and neither does a word whose sound the server already has. At most 20 calls to Sarvam run at once. When Sarvam is slow and all 20 are taken, the next reader is asked to try again in a minute, and the built-in books keep opening. PDFs can be up to 10 MB. `DAILY_READINGS` (100) limits pages read out loud, which cost about Rs 1 each, and `DAILY_WORDS` (2000) limits single words, about Rs 0.02 each. One address can ask for 15 pages and 300 words a day. The browser saves each sound, so playing it again is free.

The live site was also checked on a real phone on 27 December (OnePlus 13, Chrome 159, mobile data). All 148 pages opened with nothing cut off. The first text showed in about 1.4 seconds with nothing saved. Uploads, sample signs, sound and the messages for a lost connection worked too. It has not been tried on an iPhone or in Safari. A browser test checks that text can be enlarged to 200% on the home and upload pages without anything running off the side.

The tests do not call Sarvam or use credits. To check your key, run `uv run --env-file .env python -m scripts.probe page.pdf` with a PDF of a Telugu page. It calls Bulbul, Saaras, Sarvam 105B and Document AI, and uses a small amount of credit.

## Limits

- It helps people who already understand the language when spoken. It does not teach a language from the beginning.
- Your own pages are saved only in your browser and cannot be shared. Nobody proofreads them.
- A photo or PDF passes through our server to Sarvam, and we don't store it. Sarvam's Document AI [keeps files, and the text it reads from them, for 45 days by default](https://docs.sarvam.ai/doc-ai/resources/data-retention), so don't send private documents.
- A sign can be misread. In our test, 20 of 25 signs in Telugu, Tamil, Hindi and Punjabi came back fully right, each cut out closely. In a later review with six other photos, Sarvam described three of the signs instead of reading them. The app then says so and asks for another photo. Kannada (2 of 5) and Marathi (3 of 5) did worse, so signs in those two are turned off. The app shows how the words sound before you start, and you can fix the text.
- Tamil writes “b” and “p” with one letter, and does the same for “d” and “t” and for “g” and “k”. The app knows the common borrowed words that start with the softer sound, such as பஸ் (bus). On your own pages, a rarer one can be spelled with the harder sound.
- Speech recognition can mishear, especially with strong dialects, so a sign that isn't recognised doesn't mean you read it wrongly. A story told back can have wrong words too. In our test with one real voice, Telugu and Hindi both kept the story, but a few words came back wrong, such as గడ్డి మీద for గడ్డిమేటు. The other four languages haven't been tried with a real voice.
- Progress is saved in one browser and does not move between devices. Clearing browser data deletes it. The site also has a copy on GitHub Pages, which keeps separate progress, so share the address at the top of this page.

## Later

- More books, and new stories written for the reader's level
- Malayalam, Bengali and other Indian scripts
- Pasting text
- More meaning and listening support for people who understand only a little of the language

## Licence

The code is under the [MIT licence](LICENSE). It doesn't cover the stories, their audio and the photos of signs, whose terms are listed in [`content/SOURCES.md`](content/SOURCES.md), or the fonts, whose licences are in `web/fonts/`.
