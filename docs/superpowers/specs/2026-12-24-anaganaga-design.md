# Anaganaga design

Status: approved 24 Dec 2026.

Hackathon: Sarvam Year-End Hackathon, 25 to 30 Dec 2026. Track: Read More Books.

## Intent

Many people can speak or understand a language like Telugu or Kannada because they grew up with it or live around it, but cannot quite read it. They meet it every day on bus boards, shop signs and billboards. They already know the words and sounds. The script is what stops them from reading its signs, messages and books.

The first version supports Telugu and Hindi, with Kannada, Tamil, Marathi, Punjabi, Malayalam, Gujarati, Odia and Bengali as betas. Every list of languages, in the app and the docs, runs Telugu, Kannada, Tamil, Hindi, Marathi, Punjabi, Malayalam, Gujarati, Odia, Bengali. Telugu is the most complete and is used in the demo.

Anaganaga (అనగనగా, "once upon a time") starts a story in English letters and replaces them with the real script a few letters at a time. The story can be one we provide or a book the reader uploads. The examples below use Telugu.

The purpose is reading books. Learning letters is how the reader gets there, so the app measures pages read and books finished first, and letters second.

Promise: "Learn to read the language you already speak."

## Goals

1. A first-time visitor sees the script start to change in the sample story within 30 seconds, with no account and no microphone.
2. A person who speaks one of the languages but cannot read it can read some words in the script after one session. We measure this with at least one real learner.
3. A reader can read a line of a page aloud and see which words the app heard.
4. A reader always has a next page to read, and can go from the sample story to selections from published books, then to a chapter of their own.
5. When a reader returns, they are helped to remember what they read last time.
6. A reader can upload a chapter of their own book in any supported language and read it the same way.
7. A streak encourages one page a day.
8. The app is live at a public URL and submitted by 11:59 PM IST on 29 Dec.

## Non-goals

- Teaching a language to someone who does not understand it
- Languages other than Telugu, Kannada, Tamil, Hindi, Marathi, Punjabi, Malayalam, Gujarati, Odia and Bengali in the first version
- Stories generated for the reader's level
- Recording stories told by family or friends. This was planned and dropped on 25 December in favour of reading aloud
- Accounts, sharing links or syncing between devices
- Voiced characters or role play
- Reminders and notifications
- Voice cloning
- Native mobile apps

## What would make this a failure

- Readers learn letters and never finish a story.
- It feels like an alphabet drill. The story has to stay the main thing on screen.
- It marks a wrong reading as correct and the reader learns the letter wrongly.
- The text has mistakes. Someone who reads the language must check every built-in story. A language without a checker is labelled "beta".
- A reader's voice is stored or shared without them knowing.

## Users

- **Learner:** understands one of the languages when spoken, reads English letters, cannot read its script.
- **Judge:** may not know Telugu, and has little time. The sample story must work for them too, so tapping a word also shows its English meaning.

## How it works

### Bookshelf

The bookshelf is the home screen.

```
 Continue reading
   The seven fishes     page 4 of 6         [ Continue ]

 Your shelf                       you can read
   Sample story         finished
   My uploaded book     page 2 of 5            64%
   Vemana verses        new                    58%

 [ + Upload a book ]

 Streak: 4 days    This week: 9 pages    Finished: 1    Letters: 24
```

1. "You can read" is the share of a book's syllables that will appear in the script when the book is opened. It rises across the whole shelf as they read, so each page makes the other books easier. The numbers above are examples.
2. Every book can be opened at any time. Syllables the reader does not know yet appear in English letters, so no book is locked.
3. Uploaded books are split into pages of about 60 words, and built-in pages are shorter, so one page is a short sitting. The app remembers the page.

Books for the first version:

| Book | Length | Source |
|---|---|---|
| Sample story in each language | about 5 short pages | Written for the app, checked by a reader of that language |
| Uploaded books | up to 10 pages at a time | The reader's own |
| *ఏడు చేపల కథ*, the seven fishes | 6 short pages | A traditional folk tale, told in our own words and checked |
| Vemana verses | 8 verses, one per page | Telugu Wikisource |
| *एक टोकरी भर मिट्टी*, Madhavrao Sapre, 1901 (Hindi) | 15 pages, complete | Hindi Wikisource |
| *ठाकुर का कुआँ*, Premchand, 1932 (Hindi) | 13 pages, shortened | Hindi Wikisource |
| *ಅನ್ನದೇವರ ರೈಲು ಪ್ರಯಾಣ*, Niranjana (Kannada, beta) | 12 pages, shortened | Kannada Wikisource, CC BY-SA 4.0 |
| Sarvajna's vachanas (Kannada, beta) | 3 verses, one per page | Kannada Wikisource |
| *காக்காய்ப் பார்லிமெண்ட்*, Subramania Bharati (Tamil, beta) | 11 pages, shortened | Tamil Wikisource |
| *புதிய கோணங்கி*, Subramania Bharati (Tamil, beta) | 10 pages, shortened | Tamil Wikisource |
| *उलटीकडून सुरुवात*, Hari Narayan Apte, 1915 (Marathi, beta) | 9 pages, shortened | Marathi Wikisource |
| *ईसाप*, Hari Narayan Apte (Marathi, beta) | 10 pages, shortened | Marathi Wikisource |
| *ਸ਼ਹਿਰ ਗਿਆ ਕਾਂ*, Iqbal Singh Hamjapur, 2013 (Punjabi, beta) | 11 pages, shortened | Punjabi Wikisource, CC BY-SA 4.0 |
| *ਆਲਸੀ ਮਾਣੋ ਬਿੱਲੀ*, Iqbal Singh Hamjapur, 2013 (Punjabi, beta) | 10 pages, shortened | Punjabi Wikisource, CC BY-SA 4.0 |
| *മണ്ണാങ്കട്ടയും കരിയിലയും*, the clod and the leaf (Malayalam, beta) | 8 pages | Folk tale, our wording |
| *മോതിരം*, from *വാസനാവികൃതി* by Vengayil Kunhiraman Nayanar, 1891 (Malayalam, beta) | 11 pages, retold | Malayalam Wikisource |
| *ચકો અને ચકી*, the two sparrows (Gujarati, beta) | 9 pages | Folk tale, our wording |
| *ઊંટ અને શિયાળ*, from a poem by Dalpatram (Gujarati, beta) | 11 pages, retold | Gujarati Wikisource |
| *ମାଙ୍କଡ଼ ଓ କୁମ୍ଭୀର*, the monkey and the crocodile (Odia, beta) | 8 pages | Panchatantra tale, our wording |
| *ରେବତୀ*, from Fakir Mohan Senapati (Odia, beta) | 11 pages, the opening retold | Odia Wikisource |
| *টুনটুনি আর রাজা*, from Upendrakishore Ray Chowdhury (Bengali, beta) | 9 pages, retold | Bengali Wikisource |
| *তোতাকাহিনী*, from Rabindranath Tagore (Bengali, beta) | 12 pages, retold | *লিপিকা*, 1922 |
| *తాబేలు, రెండు హంసలు*, the tortoise and the swans | 10 pages | Panchatantra tale, our wording |
| *ಋಷಿ ಮತ್ತು ಇಲಿ*, the sage and the mouse (Kannada, beta) | 10 pages | Hitopadesha tale, our wording |
| *சுட்ட பழமா, சுடாத பழமா?*, Avvaiyar and the jamun tree (Tamil, beta) | 8 pages | Traditional tale, our wording |
| *सियार और ढोल*, the jackal and the drum (Hindi) | 8 pages | Panchatantra tale, our wording |
| *हरवलेली छत्री*, the lost umbrella (Marathi, beta) | 8 pages | Written for the app |
| *ਊਠ ਤੇ ਗਿੱਦੜ*, the camel and the jackal (Punjabi, beta) | 9 pages | Folk tale, our wording |

The order matters. The sample story shows a new visitor how the letters change. *ఏడు చేపల కథ* is a folk tale many Telugu speakers heard as children, and its words keep coming back, which helps with new letters. On 27 December it replaced selections from *Pedda Bala Siksha*, a 1901 primer, because half of those pages were word lists with no story. Many Telugu speakers know Vemana's verses by ear, so reading them comes as recognition. Sarvajna's vachanas do the same for Kannada. On 26 December the owner asked for modern prose instead of more old verse, so Hindi has two short stories in place of Rahim's couplets, and Kannada has a satire. A shortened story leaves out sentences but does not rewrite them, and the shelf says so. [SOURCES.md](../../../content/SOURCES.md) lists every text.

Late on 27 December the owner asked for every language to teach at least 90% of its letters. Six were below that, from Telugu at 63% to Tamil and Hindi at 88%. Each got a fourth book, a short story chosen because it uses the missing letters in ordinary words. The README has the count for each language.

Vemana's verses are centuries old.

*Diddubatu* was considered and left for later. Its formal 1910 Telugu and heavy dialect are hard for a new reader, and its subject is a poor fit for a family app.

### Remembering the story

1. When a reader finishes a book, they see one line from it before and after, then choose what to do next: answer questions, tell the story back, read signs or pick a new story. Nothing starts by itself, and each part returns to this page. There are two questions, or four when the book has more than 8 pages. Pages not yet answered correctly come first, and the last page is included. When they return to a book on a later visit, they first see one question about the last page they read, with three answers.
2. A right answer opens the next page. A wrong answer shows the sentence that holds the answer, then opens the next page. It never blocks reading.
3. The shelf shows how many recall questions were answered correctly.
4. The reader can tell the story back in their own language, in up to 30 seconds. Sarvam Dictate removes the pauses and repeats. The app shows their words with the letters they know in the script, so they read something new that they already understand. It says the text came from their voice and may have mistakes. They can open the story in English, page by page, to compare. The app doesn't score the retelling, because a misheard word could make a right story look wrong. They can record again, keep it or skip it. A kept retelling is shown on the next visit. It is saved in the browser and does not change which letters count as learned.

Questions for built-in books are written in advance with Sarvam 105B and checked by a Telugu reader. Questions for uploaded books are prepared when the page is opened, and shown only if Sarvam Prism agrees with the answer.

### Reading screen

```
 Amma's story                          12 of 34 letters
 -------------------------------------------------------
   మా aమ్మ rojoo నాకు oక కtha cheppeది

   [ tap a word to hear it ]

 New letters here:   మ  ma      న  na      ా  aa
 -------------------------------------------------------
 [ Back ]                                  [ Next page ]
```

1. The first page opens in English letters. A button changes the first few letters in place, in front of the reader.
2. Each page introduces up to 4 new signs, with their sounds shown below the story. A button shows the page in English.
3. A syllable appears in Telugu only when the reader has been introduced to every sign in it. All other syllables stay in English letters.
4. Tapping a word plays it and shows its English-letter spelling and meaning.
5. After each page there is a quick check: up to four syllables in Telugu, each with up to three spellings to choose from. The wrong choices differ by one sign that the reader has seen. Whole words are not used, because someone who speaks the language could pick the real word without reading it.
6. A sign counts as learned after correct answers on two different pages, or on a page and in a test from "Practice". Only the sign that was confused is marked wrong. After two wrong answers in a row it goes back to English letters and is introduced again later.
7. The last page of a book suggests the next one, chosen by the highest "you can read" share.

### Visual design

Light orange is the colour of the site. The first version was turmeric yellow and the second peacock green. The owner found them too yellow and too plain.

| Element | Choice | Reason |
|---|---|---|
| Hero, footer, selected items | Light orange, `#ffd2a3` | The main colour |
| Section and reading backgrounds | Peach, `#fff0e1` | Keeps white story pages easy to see |
| Letter cards, book cover, progress | Orange, `#ff8a3c` | Marks the thing to look at |
| Text and buttons | Plum, `#2a1230` | Strong contrast on every orange |
| New letters, wrong answers | Rani pink, `#b4124f` | A common sari pairing with orange. It means new or wrong |
| Right answers | Green, `#1b7a43`, with a tick | Used for nothing else |
| English letters | Grey plum, `#705d74` | Temporary, but still easy to read |
| Headings, buttons, single letters | Anek, bold | One family drawn for English and Telugu |
| Stories | Tiro Telugu | A book face for longer reading |

The logo is an orange page with అ on it and one corner about to turn. It is also the tab icon. When the site opens, a page marked "a" turns over to show అ, and the name is wiped from "Anaganaga" to అనగనగా and back. Pointing at the logo plays it again.

The header is solid white and stays at the top, so the page never shows through it. It gets shorter once the page scrolls, and an orange highlight slides to the section on screen. On phones the links are behind a Menu button.

The home page has a hero, one sentence that changes from English letters to the script, four letters at a time, a shelf of stories for each language (one shown at a time, with a button for each language), two tests, the letters the first story teaches, an FAQ and a footer with the line that ends Telugu stories. The name has a page of its own. The hero is an open book that teaches the four letters of page 1. The sentence uses the same code that chooses letters in the reader, and so does the letter board, which always matches the real book. There are no invented numbers, quotes or logos.

The letter change is the main animation. New letters arrive one at a time. For each one, the English letters lift away, the real letter is written in from left to right in pink, and the ink dries to dark. A page takes three to four seconds. Only the letter being written is pink. The hero, the changing sentence and the name in the footer use the same animation when they come into view. The hero text also fades in once. With reduced motion switched on, letters change at once and stay pink for two and a half seconds so the reader can find them.

Line breaks are set before the letters change, with room for the wider of the two spellings, so words never jump to another line. Tapping a letter in the list turns it pink everywhere it appears on the page.

The letter test can be skipped with "Next page". A letter missed in the test is asked once more. A letter missed twice goes back to English and is taught again on the next page that uses it, including pages opened before. The test spells each syllable as in its word on the page. When two letters share an English spelling (ట and త), the answers say how they differ, once the reader has met both. The book ends with questions about its pages, then the signs described below, then one line of the book as it looked at the start and as it looks now. The line is the one with the most script in it.

### Out on the street

People who speak a language but cannot read it notice this most on signs. So a book ends with a section of its own. The story steps back and the reader answers the questions from memory. Then they read the signs: a bus board, a snack stall, a film billboard and, after the short stories, a book cover. The words never appear in the story, and the reader has met every letter in them. They type what each one says in English letters, or say it, then see it syllable by syllable.

- There are no answers to choose from, because a choice can be guessed. The end says how many signs were read, and whether some sounds were shown.
- Added on 28 December: a typed answer, so signs work without a microphone. Plain code in the browser compares it with the sign. Vowel length, doubled letters, spaces and pairs such as t and th or v and w don't matter. The consonants must match, and about one vowel for every four letters may be off. In the shortest signs a vowel can be missing or extra, but not a different one, except an English "o" for a long "aa" ("coffee" for ಕಾಫಿ). It can't tell ద from డ, since both are typed "da". The letter test checks that.
- Signs only, no people talking. The reader already understands the spoken language, so speech would test nothing.
- A sign is shown only if the reader has met all its letters. If none qualify, the book goes straight to its ending.
- *Grandmother's letter* has కాకినాడ, వడ, వాన and తెనాలి. A test checks that the story teaches their letters and never uses the words.
- The reader can also say the sign into the microphone. Saaras writes down what it heard and plain code compares that with the sign. A wrong or misheard word shows "We heard" with its sounds, and the reader can try again or show the answer. It never changes which letters count as learned.
- The length of a final vowel is ignored, because Saaras wrote వడ as వడా. In a test with made-up voices on 26 December, all 12 correct signs matched and 22 of 24 misread ones did not. Saaras corrected the other two misread signs by itself. Real voices are still to be tested.
- A recording stops after five seconds. A silent one is not sent, because Saaras makes up a sound for it. The server does not save recordings.
- The home page links straight to the signs in each language. They can be tried before the story, and letters the reader hasn't met come with their sounds.
- Added on 27 December: practice ends with a photo of a real sign, one per language. Its words are typed in, so nothing has to read the photo, and Kannada and Marathi have one too. After a story it shows only if the reader has met all its letters.
- Another entry, Board Padho, teaches from photos of shop signs. Here the signs use only letters the story teaches, and the story stays the main thing.

### Help with letters

- **New letters.** Each card shows the letter, its sound and up to three other shapes it takes on that page, such as ద with ది. A new vowel sign or lower letter has its own card only when no other card shows it, so nothing appears twice.
- **Same spelling, different sound.** ద and డ are both "da" in English letters, so the card says "tongue on the teeth" or "tongue curled back".
- **Your letters.** A button under the new letters opens the letters met so far in a pop-up, so the page underneath never moves. Each letter appears once, in alphabetical order. Pointing at one or tapping it shows its other shapes. The button is hidden during a letter test, because it would give the answers away.
- **The full guide** at `#/guide/te-IN` shows every vowel, consonant and lower letter, built from the same table as the stories. Tapping a consonant shows it with each vowel. Letters the reader has met are orange.
- The interface says "with each vowel" and never "mark", which readers found odd.

### Practice

A section on the home page has two tests to come back to. "Test my letters" asks up to eight questions on letters from any page, with missed and unlearned ones first. "Read the signs" opens the signs at any time. The language can be changed above the sentence, the tests and the letters, and one choice changes all three. A right answer in a test counts the same as one on a page, so a letter is learned after one page and one test, or two pages.

### Choosing the next letters

Pick the small group of signs that completes the most whole words and syllables on the page for its size, up to 4 signs. Whole words count for more, because recognising a full word is the reward. Letters missed twice come back beside the new ones, up to 4 more, in a row below the cards.

A simulation on the draft books compared this with choosing single signs by syllables only, 3 per page:

| After the sample story | Syllables only, 3 per page | Whole words first, 4 per page |
|---|---|---|
| Syllables of the last page in script | 42% | 60% |
| Whole words of the last page in script | 4 of 25 | 13 of 25 |
| Whole words on pages 2 and 3 | none | 4 on each page |

The simulation counts what appears on screen. It does not show how much a person remembers.

### Reading a line aloud

1. After a page, the reader can choose "Read a line aloud". It can always be skipped.
2. Before the first recording, the app says that the audio goes to Sarvam to be turned into text and that we do not keep it.
3. The reader records one line, up to 15 seconds.
4. Saaras returns the words it heard. Plain code compares them with the line and lights the words that match.
5. The result does not change which letters count as learned. The letter test decides that.

Saaras may correct a mistake by itself. Before this is built, we test it with 10 lines read correctly and 10 with one wrong word. If it misses more than 3 of the 10 wrong words, the app shows only what it heard, with no right or wrong.

This stays under the 30-second limit of the simple Saaras endpoint, so there are no background jobs to manage.

### Uploading a book

Built on 26 December: one photo at a time, or up to ten pages of a PDF from a page the reader chooses, steps 2 to 5. A page or a word can be heard. A page is read in parts of about 20 seconds, because Saaras only times the words of clips up to 30 seconds, and the browser saves the result. If Saaras fails, the time is shared out by the length of each word. Text files are not built. Pasting text, added on 28 December, covers them: up to 50,000 characters at a time, with no upload and no Document AI. One address can send 10 photos and 3 PDFs a day. A PDF can be up to 10 MB, and one locked with a password is refused.

Typing in English was added on 28 December, for a reader with nothing to paste. They type up to 600 characters and pick a language, and Sarvam Translate writes it in that language. It then opens like any other added page. Mayura was tried on the same sentences in all ten languages and left words such as "Sunday" in English, so it isn't used. The reader says whether a man or a woman is speaking, because Hindi, Marathi, Punjabi and Gujarati verbs change with it. A reply more than three times as long as the English is refused, because repetitive text can make the model repeat itself. The page says Sarvam did the translation. It costs Rs 2 for 1,000 characters.

A photo of a sign was added on 27 December. Document AI reads documents, so on a whole street photo it often described the scene or returned nothing. The reader drags a box around the sign, and the browser puts that part on a white page before sending it. Plain code then drops descriptions of the photo, long numbers and English words. The cut-out photo is kept with the page in the browser. Four sample photos, in Telugu, Tamil, Hindi and Punjabi, are there for someone with no sign nearby. Each opens with the box already drawn and is read by Sarvam like any other photo. They differ from the practice photos, and each shows its photographer and licence. Gujarati and Bengali were turned on on 28 December, after at least 4 of 5 real signs in each came back fully right. Kannada, Marathi, Malayalam and Odia stay off until they pass the same test.

1. The reader picks a language and uploads a PDF, a page photo or a text file.
2. Sarvam Document AI turns PDFs and photos into text. Text files skip this step.
3. The reader sees the text, can correct it, and saves it to the shelf. It is split into pages of about 60 words like any other book.
4. Word meanings and the recall question are prepared one page at a time, when the reader opens the page. Word audio is made on the first tap.
5. Nobody checks an uploaded book by hand, so Sarvam Prism scores each meaning Sarvam 105B writes. Meanings under 0.6 are left out, and the word says "We aren't sure what this word means here". If Prism is unavailable, the page says its meanings are not checked. On 25 December it told 20 right Telugu meanings from 20 wrong ones without a mistake.

Document AI Parse accepts 20 pages per request and costs Rs 0.50 per page on the pay-as-you-go plan. The app takes up to 10 pages at a time, to protect the credits. The next ten are added as another book.

Uploaded books are private to that browser. There is no sharing, because many uploads will be copyrighted.

### Gooba, the owl

Added on 27 December, after someone new to the app opened a hard book first and needed the app explained. The owl sleeps in the bottom right corner. On a first visit it asks once whether it can help, and it suggests the short first story once to someone who opens a harder book with no letters yet.

- Common questions have answers written in the app. They work without the server.
- A typed question goes to Sarvam 105B with the open page's text, English and word meanings. The answer is limited to the app, the page and its language. Nothing is saved.
- Questions about letters are answered from our own letter table, in the browser. In a trial on 28 December the model gave the wrong letter or number twice in 22 questions. The question before goes along with a new one, so "and the other one?" works.
- While a letter test, a story question, a sign or a retelling is open, the owl gives a general hint and takes no typed questions, so it can't give the answer away.
- On a phone it hides while a word's meaning or the letters are open.

### Streak

A day counts when the reader finishes one page of any book. Opening the app or answering a quick check alone does not count. The shelf shows the current streak and the longest one. Days use the reader's local date.

## Coverage test

A throwaway script counted signs in 12,868 words from Telugu Wikipedia articles. Consonants written under another letter count as separate signs, because they look different. The sample had 95 signs.

| Signs introduced | Syllables readable | Whole words readable |
|---|---|---|
| 10 | 30% | 2% |
| 20 | 60% | 18% |
| 25 | 70% | 31% |
| 30 | 76% | 39% |
| 40 | 87% | 63% |
| 50 | 94% | 82% |

In *Diddubatu* alone, the 10 most common signs cover 36% of syllables, 20 cover 69% and 30 cover 87%. That count includes a few words of page headings.

These figures describe the text. They do not show how fast people learn. A short story uses fewer signs than a set of Wikipedia articles, so the numbers will differ.

### Other languages

The same splitting and fading code ran on 671 to 1,259 words of Wikipedia text in each of six languages. It split every word without losing a character.

| Language | Syllables readable with 20 signs | With 30 signs | English spelling |
|---|---|---|---|
| Telugu | 60% | 78% | Good in the test sentence |
| Kannada | 56% | 74% | Good in the test sentence |
| Hindi | 60% | 76% | Needs rules for silent "a" and nasal sounds |
| Bengali | 58% | 74% | Needs its own sound rules |
| Tamil | 68% | 88% | Needs rules, because one letter can have several sounds |
| Malayalam | 47% | 66% | Needs rules for some joined letters |

Telugu and Hindi were built first, because the project owner can check both. Hindi needs a few extra spelling rules. Kannada needs little extra work but has no checker yet, so it is labelled "beta". Marathi, added on 27 December, uses the Hindi table with ळ, ऱ and its own spelling rules (शब्द is "shabda", ज्ञ is "dnya"), and is a beta for the same reason. Progress is stored by script, so letters learned in Hindi count in Marathi. When an uploaded page is in this script, the language the reader chose decides which one it is. Punjabi and Tamil were added the same day. Punjabi drops the final "a" as Hindi does, and has two marks of its own: tippi adds "n" or "m", and addak doubles the next letter. Tamil writes joined letters side by side, so each one is its own syllable, and க, ச, ட, த, ப and ற change sound with their neighbours. One function (`tamilSound`) decides that, and the letter notes tell the reader. Malayalam was added later that day. Six of its letters (ൻ, ർ and others) have no vowel and stand alone, so each is its own syllable and its own lesson. A word that ends in a bare consonant is said with a short “u” (കത്ത് is "katthu"), and ട, റ, ങ and ഞ change sound with their neighbours. The three books, read in order, teach 33 of the 36 consonants. Its voice is a conversational one, because Bulbul has no Malayalam narration voice. Gujarati, Odia and Bengali followed the same night. Gujarati drops the final "a" as Hindi does. Odia keeps it, so ଘର is "ghara". Bengali is spelled the way it is said and not letter by letter: a bare consonant ends in "o", many joined letters double (সত্য is "shotto"), and `bengaliBlend` holds those rules. Whether a Bengali word keeps its last "o" depends on the word, so the common verbs are listed and a rare one can be spelled without it. Read in order, the three books teach 44 of 47 letters in Gujarati, 46 of 48 in Odia and 44 of 46 in Bengali, counting consonants and vowels that stand alone. Sarvam calls Odia `od-IN` everywhere except Dictate, so `server/sarvam.py` translates our `or-IN`.

## Approaches considered

| Approach | Trade-off | Decision |
|---|---|---|
| Fade the script into a story | Needs careful spelling and syllable rules | **Chosen.** The reader understands the text from the first page |
| Teach letters with flashcards, then stories | Simple to build | Rejected. Several apps already do it, and reading starts late |
| Show Telugu with English letters underneath | Easiest to build | Rejected. Readers can ignore the Telugu |

| Checking method | Trade-off | Decision |
|---|---|---|
| Choose the right spelling | No microphone, always gives a clear answer | **Chosen** as the check that counts |
| Read aloud and compare with Saaras | More natural, but Saaras may correct mistakes | Added as optional practice. It does not count towards letters learned |

## Architecture

```
Browser (HTML, CSS, JavaScript, no build step)
  languages.js one spelling table per language
  engine.js    split syllables, spell in English letters, choose letters, measure coverage
  app.js       screens and playback
  speak.js     recording a line or a retelling
  books/       built-in books, questions, meanings and word audio
  IndexedDB    uploaded books, page reached, letters, recall answers
      |
      v
FastAPI server on another host (holds the Sarvam key)
  POST /api/hear         audio clip  -> the words that were heard        (Saaras v4)
  POST /api/photos       photo of a page -> job id                       (Document AI)
  POST /api/pdfs         PDF and a first page -> job id                  (Document AI)
  GET  /api/photos/{id}  whether either is done, and the text            (Document AI)
  POST /api/pages        page text -> word meanings, recall question     (Sarvam 105B, checked by Prism)
  POST /api/read         page text -> the page read out, and word times  (Bulbul v4 Flash, Saaras v4)
  POST /api/say          one word   -> its sound                         (Bulbul v4 Flash)
  POST /api/retell       audio clip  -> the reader's retelling           (Dictate)
```

### Decisions

- **The letter logic is plain code.** A language model never decides which letters to show or whether an answer is right.
- **The letter logic lives only in the browser.** Pages change instantly and there is one copy of the rules to test.
- **The server stores no recordings or books.** Uploaded pages go to Sarvam to be read, and the text stays in the browser. A line read aloud or a retelling goes to Sarvam for transcription, and we do not keep the audio. The app tells the reader this before the first recording. Sarvam's own data retention needs checking before launch.
- **Built-in books ship with audio made in advance by Bulbul.** They work without API calls, so a judge can use them even if our credits run out.
- **The app and the API are hosted separately.** The app is on GitHub Pages and opens at once. The API is on a free host that sleeps when idle, and only uploads and reading aloud need it.
- **Python 3.12, `uv`, FastAPI and plain JavaScript** keep the project small, with no build step.

### Sarvam products

| Product | Use |
|---|---|
| Saaras v4 | Hears a line read aloud, and times the words in the built-in page audio |
| Bulbul v4 Flash | Speaks words in the built-in books |
| Sarvam 105B | Provides word meanings and recall questions |
| Document AI | Reads uploaded books |
| Sarvam 105B Conversations, through Token Factory | Answers questions typed to Gooba |
| Sarvam Translate | Turns a reader's own English into a page |
| Sarvam Prism | Checks the meanings and questions made for uploaded books |
| Dictate | Turns a spoken retelling into clean text |

Sarvam Translate and Mayura were tested for the English of each page and are not used for that. On our checked story they were less accurate than Sarvam 105B, which does this job.

## Errors and limits

| Case | Behaviour |
|---|---|
| Microphone refused | Explain how to allow it. The page still works without it |
| Long clip | The recorder stops at 15 seconds |
| No speech found | Ask the reader to try that line again |
| Sarvam returns 402 (no credit) | Say live features are unavailable. Sample stories keep working |
| Sarvam returns 429 or 5xx | Retry once, then show a retry button |
| Upload over the page limit | Say what the limit is and ask for fewer pages |
| Uploaded page has no text in the chosen language | Say so and offer to change the language or upload again |
| Meanings or question cannot be prepared | The page still opens and fades. Show a retry button for meanings |
| Sign missing from our spelling table | Show the syllable in Telugu, keep it tappable, and log it to the browser console |

The server limits upload size, text length, requests per visitor and total Sarvam calls per day. There is no database. The daily totals are kept in memory and start again when the server restarts. At most 20 calls to Sarvam run at once, which leaves server threads free to send books when Sarvam hangs. If the books don't load, the page tries again every ten seconds and opens once they arrive. A PDF can be made to use endless time or memory, so each is opened in its own process, one at a time, with 30 seconds and 256 MB. Anyone can try uploads and read aloud without a code: 2 pages per visitor per day, from a small daily amount that all visitors share. The demo code, which judges receive in the submission link, raises this to 5 pages and uses a separate share of the daily limit. Limits held in memory reset when the free server sleeps, so the owner checks the Sarvam balance each day and can turn free tries off with one setting. When Sarvam is down or a limit is reached, the app says so and never shows sample output as a real result.

## Testing

- `engine.js` with Node's built-in test runner: syllable splitting, stacked consonants, spelling, letter choice and coverage
- A check that every syllable in the sample stories can be split, spelled and rebuilt without losing a character
- API routes with `pytest` and a fake Sarvam client: success, oversized input, 402, 429 and the daily cap
- A manual check on Android Chrome and desktop Chrome, and on iPhone Safari if one is available

## Tests to run first on 25 Dec

| Question | Pass | If it fails |
|---|---|---|
| Does Saaras notice a wrong word when a line is read aloud? (moved to 26 Dec) | At least 7 of 10 wrong words noticed | Show what was heard, with no right or wrong |
| Do word timings cut clean audio? | At least 8 of 10 tapped words are clear, cut at the exact times | Play the whole phrase around the word |
| Does Document AI read a real Telugu book page well enough? | At least 95% of words right on a clear photo and a PDF | Offer text files and pasted text, and mark photos as experimental |
| Are 105B's word meanings right? | A reader accepts 18 of 20 | Show meanings only in built-in books |

## Schedule

The [build plan](../plans/2026-12-24-anaganaga-plan.md) has the dates, checks and cut order.

## Risks

- **Demand is not well proven.** We found individual posts and one informal survey, and no reliable percentage. The demo should rely on a real learner.
- **English-letter spelling varies between people.** We use one simple table, and the learner session will show which spellings confuse people.
- **Older Telugu is harder.** Vemana's verses have some old words, and tap-for-meaning covers them.
- **The scope is large for one person.** Telugu has to work from start to finish by 26 Dec before other languages are added.
- **Other reading apps accept page photos.** This one is for people who cannot read the script yet, and the demo should show that first.
- **Five days cannot prove a reading habit.** We can show pages read and recall in one learner session, and should claim no more.
- **Apps for heritage speakers already teach scripts.** Matra does this for Hindi with lessons on letters and sight words. Anaganaga differs by starting inside a book and letting readers bring their own.
- **Browsers can clear saved data.** Progress and uploaded books live in one browser. The app asks for lasting storage and says this limit plainly.
- **Another entry could add a similar feature.** The script changing inside a real story and measured letter progress are the parts to finish well.

## Open questions

1. Who can check the Kannada text? The project owner checks Telugu and Hindi.
2. Who is the learner for the demo?

## Builder's calls

These were not discussed and can be changed: the name, 4 new signs per page, correct answers on two pages per sign, the first three languages, one page a day for the streak, 20 pages per upload, 15 seconds per line read aloud, 60 words per book page and the choice of books.
