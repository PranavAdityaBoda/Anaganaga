import { el, picker } from './dom.js'
import { alphabet, letterCards, nextSigns, readableShare, signsOf, soundsIn, splitWord } from './engine.js'
import { still, wait, writeIn } from './ink.js'
import { LANGS } from './languages.js'
import { learnedSigns, shownSigns, streak } from './progress.js'
import { describe, pairs } from './reader.js'
import { REAL } from './signs.js'
import { mixed, setLines } from './story.js'

const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const allText = (book) => book.pages.map((p) => p.text).join(' ')
const share = (book, known) => Math.round(100 * readableShare(allText(book), known, book.lang))

// Run `start` once, when the node first scrolls into view.
function whenSeen(node, start) {
  new IntersectionObserver(([entry], watcher) => {
    if (!entry.isIntersecting) return
    watcher.disconnect()
    start()
  }, { threshold: 0.4 }).observe(node)
}

// What a new reader has met after each page, worked out by the same code as the reader.
function lessons(book) {
  const known = new Set()
  return book.pages.map((page) => {
    const fresh = nextSigns(page.text, known, book.lang, 4, page.teach)
    fresh.forEach((s) => known.add(s))
    return { fresh, known: new Set(known) }
  })
}

const exampleOf = (sign, text, known, lang) =>
  mixed(text, lang, new Set()).syllables.find((s) => s.signs.includes(sign) && s.signs.every((x) => known.has(x)))?.native ?? sign

// The open book in the hero: page 1 of a story, taught while you watch.
function openSpread(book, number) {
  const { lang, pages: [page] } = book
  const fresh = nextSigns(page.text, new Set(), lang, 4, page.teach)
  const known = new Set(fresh)
  const { nodes, syllables } = mixed(page.text, lang, new Set())
  const text = el('p', { class: 'story' }, ...nodes)
  const natives = syllables.filter((s) => s.signs.every((x) => known.has(x))).map((s) => s.native)
  const letters = letterCards(fresh, natives, lang).map(({ sign, forms }) => {
    const [glyph, sound] = describe(sign, exampleOf(sign, page.text, known, lang), lang, soundsIn(page.text, lang))
    const item = el('li', { class: 'waiting' }, el('span', { class: 'glyph', lang: lang.slice(0, 2) }, glyph), el('i', {}, sound))
    item.signs = [sign, ...forms.flatMap((f) => signsOf(f, lang).slice(1))]
    return item
  })
  const node = el('div', { class: 'spread', 'aria-hidden': 'true' },
    el('div', { class: 'leaf' }, el('p', { class: 'note' }, 'New letters'), el('ul', {}, ...letters)),
    el('div', { class: 'leaf' }, text, el('p', { class: 'meaning' }, page.translation),
      el('p', { class: 'foot' }, el('span', {}, `${book.english}, in ${LANGS[lang].name}`), el('span', {}, `Page ${number}`))))
  // `going` turns false when the reader presses Stop.
  async function play(going) {
    await document.fonts.load('1em Tiro', page.text).catch(() => {})
    setLines(text, syllables, known)
    await wait(1300)
    const met = new Set()
    for (const sign of fresh) {
      if (!going()) return
      met.add(sign)
      const card = letters.find((l) => l.signs.includes(sign))
      letters.forEach((l) => l.classList.toggle('current', l === card))
      card.classList.remove('waiting')
      const ready = syllables.filter((s) => !s.done && s.signs.every((x) => met.has(x)))
      ready.forEach((s, n) => {
        s.done = true
        writeIn(s.syl, s.native, { lang: lang.slice(0, 2), delay: n * 70 })
      })
      if (!still()) await wait(1250)
    }
    letters.forEach((l) => l.classList.remove('waiting', 'current'))
  }
  return { node, play }
}

// The first story of each language, one after another, starting at the reader's own.
// Choosing a language stops the tour.
function openBooks(firsts, from, onTurn, choose) {
  const all = firsts.map((_, i) => (from + i) % firsts.length)
  const spreads = firsts.map((book, i) => openSpread(book, i + 1))
  const stack = el('div', { class: 'spreads' }, ...spreads.map((s) => s.node))
  const pick = picker(firsts.map((b) => b.lang), (lang) => {
    start([firsts.findIndex((b) => b.lang === lang)])
    choose(lang)
  })
  const stop = el('button', { class: 'quiet stop', type: 'button', onclick: () => (playing ? end() : start(all)) })
  let run = 0
  let playing = false
  function end() {
    run++
    playing = false
    stop.textContent = 'Play again'
  }
  function turn(i) {
    const fresh = openSpread(firsts[i], i + 1)
    spreads[i].node.replaceWith(fresh.node)
    spreads[i] = fresh
    spreads.forEach((s) => s.node.classList.toggle('on', s === fresh))
    pick.press(firsts[i].lang)
    onTurn(firsts[i].lang)
    const mine = run
    return fresh.play(() => mine === run)
  }
  async function start(order) {
    const mine = ++run
    playing = true
    stop.textContent = 'Stop'
    for (const [n, i] of order.entries()) {
      if (n) await wait(2600)
      if (mine !== run || !stack.isConnected) return
      await turn(i)
      if (mine !== run) return
      if (still()) break
    }
    end()
  }
  pick.node.append(stop)
  return { node: el('div', { class: 'opened' }, stack, pick.node), tour: () => start(all) }
}

// One sentence going from English letters to the script, a few letters at a time,
// picked by the same code as the stories. It plays once it is on screen.
const LINES = {
  'te-IN': { text: 'చిరిగిన చొక్కా అయినా తొడుక్కో, కానీ ఒక మంచి పుస్తకం కొనుక్కో.', meaning: 'Wear a torn shirt if you must, but buy a good book.' },
  'kn-IN': { text: 'ದೇಶ ಸುತ್ತು, ಕೋಶ ಓದು.', meaning: 'Travel the country, read books.' },
  'ta-IN': { text: 'ஓதுவது ஒழியேல்.', meaning: 'Never stop reading. From Avvaiyar’s Aathichoodi.' },
  'hi-IN': { text: 'पढ़ोगे लिखोगे बनोगे नवाब।', meaning: 'Read and write, and you’ll be a nawab.' },
  'mr-IN': { text: 'वाचाल तर वाचाल.', meaning: 'If you read, you’ll be saved. वाचाल means both.' },
  'pa-IN': { text: 'ਕਿਤਾਬਾਂ ਸਾਡੀਆਂ ਸਭ ਤੋਂ ਚੰਗੀਆਂ ਦੋਸਤ ਹਨ।', meaning: 'Books are our best friends.' },
  'ml-IN': { text: 'വായിച്ചു വളരുക.', meaning: 'Read and grow. The slogan of Kerala’s library movement.' },
  'gu-IN': { text: 'વાંચે ગુજરાત.', meaning: 'Gujarat reads. The name of a reading campaign in the state.' },
  'or-IN': { text: 'ବହି ପଢ଼ନ୍ତୁ, ଆଗକୁ ବଢ଼ନ୍ତୁ।', meaning: 'Read books, move ahead.' },
  'bn-IN': { text: 'লেখাপড়া করে যে, গাড়ি ঘোড়া চড়ে সে।', meaning: 'Those who study will ride in cars and on horses.' },
}

function growth(lang, again, stop) {
  const LINE = LINES[lang]
  const line = el('p', { class: 'story' })
  const all = new Set(signsOf(LINE.text, lang))
  let syllables = []
  let run = 0
  function reset() {
    const start = mixed(LINE.text, lang, new Set())
    syllables = start.syllables
    line.replaceChildren(...start.nodes)
    setLines(line, syllables, all)
  }
  async function play() {
    const mine = ++run // a second press starts over
    await document.fonts.load('1em Tiro', LINE.text).catch(() => {})
    if (mine !== run) return
    reset()
    const known = new Set()
    for (let fresh; (fresh = nextSigns(LINE.text, known, lang)).length;) {
      await wait(1100)
      if (mine !== run || !line.isConnected) return
      fresh.forEach((s) => known.add(s))
      syllables.filter((s) => !s.done && s.signs.every((x) => known.has(x))).forEach((s, n) => {
        s.done = true
        writeIn(s.syl, s.native, { lang: lang.slice(0, 2), delay: n * 70 })
      })
    }
  }
  reset()
  const toggle = el('button', { class: 'action second', type: 'button', onclick: () => (toggle.textContent === 'Stop' ? halt() : again()) }, 'Watch it again')
  const panel = el('div', { class: 'growth' }, line, el('p', { class: 'meaning' }, LINE.meaning),
    toggle)
  document.fonts.load('1em Tiro', LINE.text).then(() => {
    let width = 0
    new ResizeObserver(([box]) => {
      if (width !== box.contentRect.width) setLines(line, syllables, all)
      width = box.contentRect.width
    }).observe(line)
  })
  const halt = () => {
    run++
    stop()
    toggle.textContent = 'Watch it again'
  }
  return { node: panel, play, halt, press: (on) => (toggle.textContent = on ? 'Stop' : 'Watch it again') }
}

// The sentence of each language in turn, once it is on screen. Choosing a language stays on it.
function sentences(langs, first, choose) {
  const panels = langs.map((lang) => growth(lang, () => select(lang), () => run++))
  const pick = picker(langs, choose)
  const stack = el('div', { class: 'spreads' }, ...panels.map((p) => p.node))
  let run = 0
  let seen = false
  let at = langs.indexOf(first)
  function show(i) {
    at = i
    panels.forEach((p, n) => p.node.classList.toggle('on', n === i))
    pick.press(langs[i])
  }
  async function play() {
    const mine = run
    panels[at].press(true)
    await panels[at].play()
    if (mine === run) panels[at].press(false)
  }
  function select(lang) {
    run++
    show(langs.indexOf(lang))
    if (seen) play()
  }
  show(at)
  whenSeen(stack, async () => {
    seen = true
    const mine = ++run
    for (let n = 1; ; n++) {
      await play()
      if (mine !== run || n === langs.length || still()) return
      await wait(3000)
      if (mine !== run || !stack.isConnected) return
      show((at + 1) % langs.length)
    }
  })
  return { node: el('div', {}, pick.node, stack), select }
}

// Every letter the book teaches. Ones the reader has met are filled in.
function board(book, taught, met, books) {
  const short = book.lang.slice(0, 2)
  const says = el('div', { class: 'says', role: 'status' })
  const all = new Set([...taught.at(-1).known, ...met]) // letters met in other books belong here too
  const shelf = [book, ...books.filter((b) => b.lang === book.lang && b !== book)]
  const words = mixed(shelf.map(allText).join(' '), book.lang, new Set()).nodes.flatMap((n) => [...(n.querySelectorAll?.('.group > span') ?? [])]).filter((w) => w.dataset.native)
  const tiles = alphabet(all, book.lang).map(({ sign, glyph, forms }) => {
    const page = taught.findIndex(({ fresh }) => fresh.includes(sign))
    const [, sound, note] = describe(sign, glyph, book.lang)
    const word = words.find((w) => signsOf(w.dataset.native, book.lang).includes(sign))
    const tile = el('button', { type: 'button', class: met.has(sign) ? 'met' : '', lang: short, 'aria-pressed': 'false', 'aria-label': `${glyph}, ${sound}`, onclick: () => {
      tiles.forEach((t) => t.setAttribute('aria-pressed', t === tile))
      says.replaceChildren(
        el('b', { lang: short }, glyph),
        el('p', {}, el('i', {}, sound), note ? `${note[0].toUpperCase()}${note.slice(1)}` : ''),
        el('p', {}, `${page < 0 ? 'You met it in another book' : `You meet it on page ${page + 1}`}${word ? `, in ${word.textContent}, ${meaning(shelf, word.dataset.native)}` : ''}.`),
        forms.length ? pairs(forms, book.lang) : '')
    } }, glyph)
    return tile
  })
  tiles[0].click()
  return el('div', { class: 'letterbox' }, says, el('div', { class: 'board' }, ...tiles))
}
const meaning = (books, word) => `“${books.flatMap((b) => b.pages).map((p) => p.meanings?.[word]).find(Boolean) ?? word}”`

function entry(book, at, known, remove) {
  const status = at?.done ? 'Finished' : at ? `You’re on page ${at.page + 1}` : 'Not started'
  const href = `#/${book.id}/${(at && !at.done ? at.page : 0) + 1}`
  return el('li', {},
    el('a', { class: 'jacket', href, tabindex: '-1', 'aria-hidden': 'true' }, el('span', { lang: book.lang.slice(0, 2) }, book.title), el('b', { lang: book.lang.slice(0, 2) }, splitWord(book.title.split(' ').at(-1), book.lang)[0])),
    el('div', {},
      el('h4', {}, el('a', { href }, book.english)),
      el('p', { class: 'native' }, ...mixed(book.title, book.lang, known).nodes),
      el('p', { class: 'blurb' }, book.blurb ?? '',
        ...(book.credit ?? []).flatMap(([label, href]) => [' ', el('a', { href, rel: 'noopener', target: '_blank' }, label)])),
      el('p', { class: 'under' }, `${book.level ? `${book.level}. ` : ''}${count(book.pages.length, 'page')}. ${status}${known.size ? `, ${share(book, known)}% in ${LANGS[book.lang].name} script for you` : ''}.`),
      el('div', { class: 'actions' },
        el('a', { class: 'action', href }, at?.done ? 'Read it again' : at ? 'Continue reading' : 'Start reading'),
        book.own ? removal(book, remove) : null)))
}

// Asks once more on the button itself, because a removed page can't be brought back.
function removal(book, remove) {
  const button = el('button', { class: 'quiet', type: 'button', onclick: () => {
    if (button.textContent === 'Remove') button.textContent = 'Remove it for good?'
    else remove(book)
  }, onblur: () => (button.textContent = 'Remove') }, 'Remove')
  return button
}

// A shelf for each language, with its books standing on it.
function rack(lang, books, state) {
  const { name, native, beta } = LANGS[lang]
  const known = shownSigns(state.stats, lang)
  return el('section', { class: 'rack', 'data-lang': lang },
    el('header', {},
      el('h3', {}, `${name} `, el('span', { lang: lang.slice(0, 2) }, native)),
      beta ? el('p', { class: 'under' }, `A beta: nobody who reads ${name} has checked these books yet.`) : null),
    el('ol', { class: 'shelf' }, ...books.filter((b) => b.lang === lang && !b.own).map((b) => entry(b, state.books[b.id], known))))
}

// Pages the reader added, on a shelf of their own.
function ownRack(books, state, remove) {
  return el('section', { class: 'rack' },
    el('header', {}, el('h3', {}, 'Your own pages')),
    books.length ? el('ol', { class: 'shelf' }, ...books.map((b) => entry(b, state.books[b.id], shownSigns(state.stats, b.lang), remove))) : null,
    el('p', {}, 'Take a photo of a page you’ve always wanted to read, or of a sign you pass every day, add a PDF, paste some text, or type something in English. It opens like the stories above.'),
    el('a', { class: 'action', href: '#/add' }, books.length ? 'Add another page or sign' : 'Add a page or a sign'))
}

// Two tests to come back to: the letters met so far, and signs with words from outside the story.
function tests(book, tested, known) {
  const { lang, scenes = [] } = book
  const card = (picture, heading, text, link) => el('li', {}, picture, el('div', {}, el('h3', {}, heading), el('p', {}, text), link))
  const signs = scenes.length ? [...scenes, REAL[lang]] : []
  const ready = signs.every((s) => readableShare(s.text, known, lang) === 1)
  return el('ul', { class: 'tests' },
    card(el('p', { class: 'sample', lang: lang.slice(0, 2), 'aria-hidden': 'true' }, SAMPLES[lang][0]), 'Your letters',
      tested ? 'Up to eight questions on the letters you’ve met. The ones you’re less sure of come first.' : `Read the first page of a ${LANGS[lang].name} story, then test the letters you met there.`,
      tested ? el('a', { class: 'action', href: `#/${tested.id}/letters` }, 'Test my letters') : el('a', { class: 'action', href: `#/${book.id}/1` }, 'Read the first page')),
    card(el('p', { class: 'sample led', lang: lang.slice(0, 2), 'aria-hidden': 'true' }, SAMPLES[lang][1]), 'Signs on the street',
      `${count(signs.length, 'sign')} to read out loud, the last from a real photo. ${ready ? 'The words aren’t in the story, but you’ve met all their letters.' : 'You can try them now. Letters you haven’t met yet come with their sounds.'}`,
      el('a', { class: 'action', href: `#/${book.id}/signs` }, 'Read the signs')))
}

const QUESTIONS = [
  ['Do I need to speak the language?', 'It works best if you understand it when it’s spoken, because you can hear each word in your head before you can read it. If you don’t, every page has an English translation and a meaning for each word.'],
  ['Do I need an account?', 'No. Your place and your letters are saved in this browser, on this device. The site has two addresses, pranavadityaboda.github.io/Anaganaga and anaganaga.onrender.com, and each one saves separately, so keep to one of them.'],
  ['What if I forget a letter?', 'Miss it twice in a row and it goes back to English letters. The next page that uses it teaches it to you again, even one you’ve already read.'],
  ['Will I learn every letter?', 'Nearly. The stories in each language teach at least nine in ten of its letters. Most of the ones left out are rare, and the guide to all the letters shows them too.'],
  ['Can I skip the tests?', 'Yes. Every page has a link to the next one, so you can just keep reading.'],
]

// Pictures of a letter's shapes, and of "bus", for the practice cards.
const SAMPLES = { 'te-IN': ['క కి కా', 'బస్సు'], 'kn-IN': ['ಕ ಕಿ ಕಾ', 'ಬಸ್ಸು'], 'ta-IN': ['க கி கா', 'பேருந்து'], 'hi-IN': ['क कि का', 'बस'], 'mr-IN': ['क कि का', 'बस'], 'pa-IN': ['ਕ ਕਿ ਕਾ', 'ਬੱਸ'], 'ml-IN': ['ക കി കാ', 'ബസ്'], 'gu-IN': ['ક કિ કા', 'બસ'], 'or-IN': ['କ କି କା', 'ବସ୍'], 'bn-IN': ['ক কি কা', 'বাস'] }

// The opening words are in index.html, so they show before the books have loaded.
const opening = [...document.querySelectorAll('.hero-text > :not(.actions)')]

export function home(root, books, state, { save, saves, today, remove }) {
  const langs = [...new Set(books.map((b) => b.lang))]
  const latest = books.find((b) => b.id === state.last)
  let lang = state.lang ?? latest?.lang ?? langs[0]
  const firstIn = (l) => books.find((b) => b.lang === l)
  const { current } = streak(state.days, today)
  const answers = Object.values(state.recall)

  // Someone who has read before goes on in the same language. A new reader picks one.
  const shelf = books.filter((b) => b.lang === latest?.lang)
  const started = [latest, ...shelf].find((b) => b && state.books[b.id] && !state.books[b.id].done)
  const target = started ?? shelf.find((b) => !state.books[b.id]) ?? shelf[0]
  const page = started ? state.books[started.id].page : 0
  const href = target ? `#/${target.id}/${page + 1}` : '#stories'
  const label = page ? `Continue from page ${page + 1}` : target && (state.books[target.id]?.done ? 'Read the story again' : target.own ? 'Go back to your page' : `Read ${target.english}`)
  Object.assign(document.querySelector('#start'), { href, textContent: page ? 'Continue' : 'Start reading' })

  // These parts of the page follow the language chosen in any of the pickers.
  const sentence = sentences(langs, lang, choose)
  const practice = el('div')
  const heading = el('h2')
  const lead = el('p')
  const letters = el('div')
  const pickers = [0, 1, 2].map(() => picker(langs, choose))
  const racks = langs.map((l) => rack(l, books, state))
  function choose(to) {
    state.lang = to
    save()
    sentence.select(to)
    if (to !== lang) fill(to)
  }
  function fill(to) {
    lang = to
    const { name } = LANGS[lang]
    const book = firstIn(lang)
    const taught = lessons(book)
    const known = shownSigns(state.stats, lang)
    const learned = learnedSigns(state.stats, lang)
    const met = alphabet(known, lang)
    const mastered = met.filter((l) => learned.has(l.sign)).length
    pickers.forEach((p) => p.press(lang))
    racks.forEach((r) => r.classList.toggle('on', r.dataset.lang === lang))
    // The questions come from one book, so it has to use some of the letters met.
    const tested = [latest, ...books].find((b) => b?.lang === lang && readableShare(allText(b), known, lang))
    practice.replaceChildren(tests(book, tested, known))
    heading.textContent = known.size ? `You’ve met ${count(met.length, `${name} letter`)} so far` : `${alphabet(taught.at(-1).known, lang).length} letters in the first ${name} story`
    lead.textContent = known.size
      ? `The dark ones are yours. ${mastered ? `You’ve got ${mastered} of them right more than once.` : 'Get one right on two pages, or on a page and in a test, and it counts as learned.'}`
      : 'You won’t memorise a chart. Each letter arrives inside a word you already know.'
    letters.replaceChildren(board(book, taught, known, books), el('a', { class: 'quiet more', href: `#/guide/${lang}` }, `See all ${name} letters`))
  }
  fill(lang)

  const hero = el('section', { class: 'hero' })
  const waiting = opening[0].isConnected // already on screen, so it doesn't rise a second time
  const opened = openBooks(langs.map(firstIn), langs.indexOf(lang), (l) => (hero.dataset.letter = Object.keys(LANGS[l].vowels)[0]), choose)
  hero.append(
    el('div', { class: waiting ? 'hero-text settled' : 'hero-text' },
      ...opening,
      el('div', { class: 'actions' },
        ...(target ? [el('a', { class: 'action', href }, label)] : langs.map((l) => el('a', { class: 'action', href: `#/${firstIn(l).id}/1` }, `Read in ${LANGS[l].name}`))),
        el('a', { class: 'quiet', href: '#how' }, 'See how it works'))),
    opened.node)

  root.replaceChildren(
    hero,

    el('section', { class: 'band wide', id: 'how' },
      el('div', { class: 'intro' },
        el('h2', {}, 'Watch one sentence change'),
        el('p', {}, 'Every story here works like this. You learn up to four letters at a time, and the words fill in as you go.')),
      sentence.node),

    el('section', { class: 'band wide tint', id: 'stories' },
      el('div', { class: 'intro' },
        el('h2', {}, 'Stories'),
        el('p', {}, 'Choose the shelf of the language you speak. Start with its short story, then go along the shelf. By the end you’ll have met at least nine in ten of that language’s letters. Each book says how hard it is.')),
      el('div', {},
        pickers[2].node,
        ...racks,
        ownRack(books.filter((b) => b.own), state, remove),
        state.pages.length ? el('p', { class: 'tally' }, [
          `You’ve read ${count(state.pages.length, 'page')}${current > 1 ? `, ${current} days in a row` : ''}.`,
          answers.length ? `You remembered ${answers.filter(Boolean).length} of ${count(answers.length, 'answer')} about the stories.` : '',
        ].join(' ')) : null,
        saves ? null : el('p', { class: 'tally' }, 'This browser won’t let the app save. You’ll lose your place when you close the tab.'))),

    el('section', { class: 'band wide', id: 'test' },
      el('div', { class: 'intro' },
        el('h2', {}, 'Practice'),
        el('p', {}, 'Short tests you can take whenever you like. Nothing is timed.')),
      el('div', {}, pickers[0].node, practice)),

    el('section', { class: 'band wide tint', id: 'letters' },
      el('div', { class: 'intro' }, heading, lead),
      el('div', {}, pickers[1].node, letters)),

    el('section', { class: 'band', id: 'faq' },
      el('div', { class: 'intro' }, el('h2', {}, 'FAQ')),
      el('div', {}, ...QUESTIONS.map(([q, a]) => el('details', {}, el('summary', {}, q), el('p', {}, a))))))
  opened.tour()
}
