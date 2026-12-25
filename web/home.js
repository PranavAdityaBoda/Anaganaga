import { el, glide } from './dom.js'
import { alphabet, letterCards, nextSigns, readableShare, signsOf, splitWord } from './engine.js'
import { still, wait, writeIn } from './ink.js'
import { learnedSigns, shownSigns, streak } from './progress.js'
import { describe, pairs } from './reader.js'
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
    const fresh = nextSigns(page.text, known, book.lang)
    fresh.forEach((s) => known.add(s))
    return { fresh, known: new Set(known) }
  })
}

const exampleOf = (sign, text, known, lang) =>
  mixed(text, lang, new Set()).syllables.find((s) => s.signs.includes(sign) && s.signs.every((x) => known.has(x)))?.native ?? sign

// The open book in the hero: page 1 of the story, taught while you watch.
function openSpread(book, [{ fresh, known }]) {
  const { lang, pages: [page] } = book
  const { nodes, syllables } = mixed(page.text, lang, new Set())
  const text = el('p', { class: 'story' }, ...nodes)
  const natives = syllables.filter((s) => s.signs.every((x) => known.has(x))).map((s) => s.native)
  const letters = letterCards(fresh, natives, lang).map(({ sign, forms }) => {
    const [glyph, sound] = describe(sign, exampleOf(sign, page.text, known, lang), lang)
    const item = el('li', { class: 'waiting' }, el('span', { class: 'glyph', lang: lang.slice(0, 2) }, glyph), el('i', {}, sound))
    item.signs = [sign, ...forms.flatMap((f) => signsOf(f, lang).slice(1))]
    return item
  })
  document.fonts.load('1em Tiro', page.text).then(async () => {
    setLines(text, syllables, known)
    await wait(1300)
    const met = new Set()
    for (const sign of fresh) {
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
  })
  return el('div', { class: 'spread', 'aria-hidden': 'true' },
    el('div', { class: 'leaf' }, el('p', { class: 'note' }, 'New letters'), el('ul', {}, ...letters)),
    el('div', { class: 'leaf' }, text, el('p', { class: 'meaning' }, page.translation),
      el('p', { class: 'foot' }, el('span', {}, book.english), el('span', {}, 'Page 1'))))
}

// One sentence as it looks before the book and after pages 1, 3 and 5. It plays
// through once, and the reader can then move it back and forth.
function growth(book, taught) {
  const { lang } = book
  const short = lang.slice(0, 2)
  const sentences = book.pages[4].text.match(/[^.“”]+\./g).map((s) => s.trim())
  const total = (s) => mixed(s, lang, taught.at(-1).known).syllables
  const best = sentences.map((s) => [total(s).filter((x) => x.done).length / total(s).length, total(s).length, s])
    .filter(([, n]) => n > 6).sort((a, b) => b[0] - a[0])[0][2]
  const meaning = book.pages[4].translation.match(/[^.“”]+\./g)[sentences.indexOf(best)]
  const stages = [['Before you start', new Set()], ['After page 1', taught[0].known], ['After page 3', taught[2].known], ['After page 5', taught[4].known]]

  const line = el('p', { class: 'story' })
  let shown = 0
  function show(i) {
    const { nodes, syllables } = mixed(best, lang, stages[Math.min(shown, i)][1])
    line.replaceChildren(...nodes)
    syllables.filter((s) => !s.done && s.signs.every((x) => stages[i][1].has(x)))
      .forEach((s, n) => writeIn(s.syl, s.native, { lang: short, delay: n * 90 }))
    buttons.forEach((b, n) => b.setAttribute('aria-pressed', n === i))
    glide(steps, buttons[i])
    shown = i
  }
  let touched = false
  const buttons = stages.map(([label], i) => el('button', { type: 'button', onclick: () => {
    touched = true
    show(i)
  } }, label))
  const steps = el('div', { class: 'steps', role: 'group', 'aria-label': 'How far into the book' }, ...buttons)
  const panel = el('div', { class: 'growth' }, line, el('p', { class: 'meaning' }, meaning), steps)
  show(0)
  new ResizeObserver(() => glide(steps, buttons[shown])).observe(steps)
  whenSeen(panel, async () => {
    for (let i = 1; i < stages.length; i++) {
      await wait(i === 1 ? 900 : 2000)
      if (touched || !panel.isConnected) return
      show(i)
    }
  })
  return panel
}

// Every letter the book teaches. Ones the reader has met are filled in.
function board(book, taught, met) {
  const short = book.lang.slice(0, 2)
  const says = el('div', { class: 'says', role: 'status' })
  const text = allText(book)
  const all = taught.at(-1).known
  const words = mixed(text, book.lang, new Set()).nodes.flatMap((n) => [...(n.querySelectorAll?.('.group > span') ?? [])]).filter((w) => w.dataset.native)
  const tiles = alphabet(all, book.lang).map(({ sign, glyph, forms }) => {
    const page = taught.findIndex(({ fresh }) => fresh.includes(sign))
    const [, sound, note] = describe(sign, glyph, book.lang)
    const word = words.find((w) => signsOf(w.dataset.native, book.lang).includes(sign))
    const tile = el('button', { type: 'button', class: met.has(sign) ? 'met' : '', lang: short, 'aria-pressed': 'false', 'aria-label': `${glyph}, ${sound}`, onclick: () => {
      tiles.forEach((t) => t.setAttribute('aria-pressed', t === tile))
      says.replaceChildren(
        el('b', { lang: short }, glyph),
        el('p', {}, el('i', {}, sound), note ? `${note[0].toUpperCase()}${note.slice(1)}` : ''),
        el('p', {}, `You meet it on page ${page + 1}, in ${word.textContent}, ${meaning(book, word.dataset.native)}.`),
        forms.length ? pairs(forms, book.lang) : '')
    } }, glyph)
    return tile
  })
  tiles[0].click()
  return el('div', { class: 'letterbox' }, says, el('div', { class: 'board' }, ...tiles))
}
const meaning = (book, word) => `“${book.pages.map((p) => p.meanings?.[word]).find(Boolean) ?? word}”`

function entry(book, at, known) {
  const status = at?.done ? 'Finished' : at ? `You’re on page ${at.page + 1}` : 'Not started'
  const href = `#/${book.id}/${(at && !at.done ? at.page : 0) + 1}`
  return el('li', {},
    el('a', { class: 'jacket', href, tabindex: '-1', 'aria-hidden': 'true' }, el('span', { lang: book.lang.slice(0, 2) }, book.title), el('b', { lang: book.lang.slice(0, 2) }, splitWord(book.title.split(' ').at(-1), book.lang)[0])),
    el('div', {},
      el('h3', {}, el('a', { href }, book.english)),
      el('p', { class: 'native' }, ...mixed(book.title, book.lang, known).nodes),
      el('p', { class: 'blurb' }, book.blurb ?? ''),
      el('p', { class: 'under' }, `${count(book.pages.length, 'page')}. ${status}${known.size ? `, ${share(book, known)}% in Telugu script for you` : ''}.`),
      el('div', { class: 'actions' },
        el('a', { class: 'action', href }, at?.done ? 'Read it again' : at ? 'Continue reading' : 'Read this story'),
        at?.done && signsFor(book, known) ? el('a', { class: 'action second', href: `#/${book.id}/signs` }, 'Read the signs') : null)))
}

// How many of the book's signs the reader has all the letters for.
const signsFor = (book, known) => (book.scenes ?? []).filter((s) => readableShare(s.text, known, book.lang) === 1).length

// Two tests to come back to: the letters met so far, and signs with words from outside the story.
function tests(book, at, known, href) {
  const card = (picture, heading, text, link) => el('li', {}, picture, el('div', {}, el('h3', {}, heading), el('p', {}, text), link))
  const signs = at?.done ? signsFor(book, known) : 0
  const start = (text) => el('a', { class: 'action', href }, text)
  return el('ul', { class: 'tests' },
    card(el('p', { class: 'sample', lang: book.lang.slice(0, 2), 'aria-hidden': 'true' }, 'క కి కా'), 'Your letters',
      known.size ? 'Up to eight questions on the letters you’ve met. The ones you’re less sure of come first.' : 'Read the first page of a story, then test the letters you met there.',
      known.size ? el('a', { class: 'action', href: `#/${book.id}/letters` }, 'Test my letters') : start('Read the first page')),
    card(el('p', { class: 'sample led', lang: book.lang.slice(0, 2), 'aria-hidden': 'true' }, 'బస్సు'), 'Signs on the street',
      signs ? `${count(signs, 'sign')} to read out loud. The words aren’t in the story, but you’ve met all their letters.` : `Finish ${book.english}, then read a bus board, a shop board and a billboard with the letters you met.`,
      signs ? el('a', { class: 'action', href: `#/${book.id}/signs` }, 'Read the signs') : start(at ? 'Go to the story' : 'Read the story')))
}

const QUESTIONS = [
  ['Do I need to speak Telugu?', 'It works best if you understand spoken Telugu, because you can hear each word in your head before you can read it. If you don’t, every page has an English translation and a meaning for each word.'],
  ['Do I need an account?', 'No. Your place and your letters are saved in this browser, on this device.'],
  ['What if I forget a letter?', 'Miss it twice in a row and it goes back to English letters. The story teaches it to you again later.'],
  ['Can I skip the tests?', 'Yes. Every page has a link to the next one, so you can just keep reading.'],
]

export function home(root, books, state, { saves, today }) {
  const known = shownSigns(state.stats)
  const learned = learnedSigns(state.stats)
  const { current } = streak(state.days, today)
  const answers = Object.values(state.recall)
  const started = books.find((b) => state.books[b.id] && !state.books[b.id].done)
  const target = started ?? books.find((b) => !state.books[b.id]) ?? books[0]
  const page = started ? state.books[started.id].page : 0
  const href = `#/${target.id}/${page + 1}`
  const label = page ? `Continue from page ${page + 1}` : state.books[target.id]?.done ? 'Read the story again' : 'Read the first story'
  const book = books[0]
  const taught = lessons(book)
  const letters = (signs) => alphabet(signs, book.lang)
  const mastered = letters(known).filter((l) => learned.has(l.sign)).length
  Object.assign(document.querySelector('#start'), { href, textContent: page ? 'Continue' : 'Start reading' })

  root.replaceChildren(
    el('section', { class: 'hero' },
      el('div', { class: 'hero-text' },
        el('h1', {}, 'Learn to read the language you already speak'),
        el('p', { class: 'pitch' }, 'You understand Telugu, but the bus board and the billboard are still just shapes. Read a story that starts in English letters and turns into the real script, a few letters on every page. Telugu is here now. Hindi and Kannada are next.'),
        el('div', { class: 'actions' },
          el('a', { class: 'action', href }, label),
          el('a', { class: 'quiet', href: '#how' }, 'See how it works'))),
      openSpread(book, taught)),

    el('section', { class: 'band wide', id: 'how' },
      el('div', { class: 'intro' },
        el('h2', {}, 'Watch one sentence change'),
        el('p', {}, `This line is from the last page of ${book.english}. You learn up to four letters a page, and only the ones that page needs.`)),
      growth(book, taught)),

    el('section', { class: 'band wide tint', id: 'letters' },
      el('div', { class: 'intro' },
        el('h2', {}, known.size ? `You’ve met ${count(letters(known).length, 'letter')} so far` : `${letters(taught.at(-1).known).length} letters in the first story`),
        el('p', {}, known.size
          ? `The dark ones are yours. ${mastered ? `You’ve got ${mastered} of them right more than once.` : 'Get one right on two pages, or on a page and in a test, and it counts as learned.'}`
          : 'You won’t memorise a chart. Each letter arrives inside a word you already know.')),
      el('div', {}, board(book, taught, known),
        el('a', { class: 'quiet more', href: `#/guide/${book.lang}` }, 'See all Telugu letters'))),

    el('section', { class: 'band wide', id: 'stories' },
      el('div', { class: 'intro' },
        el('h2', {}, 'Stories'),
        el('p', {}, 'Selections from Pedda Bala Siksha, the classic Telugu primer, and Vemana’s verses are being prepared.')),
      el('div', {},
        el('ol', { class: 'shelf' }, ...books.map((b) => entry(b, state.books[b.id], known))),
        state.pages.length ? el('p', { class: 'tally' }, [
          `You’ve read ${count(state.pages.length, 'page')}${current > 1 ? `, ${current} days in a row` : ''}.`,
          answers.length ? `You remembered ${answers.filter(Boolean).length} of ${count(answers.length, 'answer')} about the stories.` : '',
        ].join(' ')) : null,
        saves ? null : el('p', { class: 'tally' }, 'This browser won’t let the app save. You’ll lose your place when you close the tab.'))),

    el('section', { class: 'band wide tint', id: 'test' },
      el('div', { class: 'intro' },
        el('h2', {}, 'Test yourself'),
        el('p', {}, 'Short tests you can take whenever you like. Nothing is timed.')),
      tests(book, state.books[book.id], known, `#/${book.id}/${(state.books[book.id]?.page ?? 0) + 1}`)),

    el('section', { class: 'band', id: 'faq' },
      el('div', { class: 'intro' }, el('h2', {}, 'FAQ')),
      el('div', {}, ...QUESTIONS.map(([q, a]) => el('details', {}, el('summary', {}, q), el('p', {}, a))))))
}

// The name in the footer changes the first time its meaning is opened.
export function footerName() {
  const name = document.querySelector('.site-foot .name')
  if (!name.childElementCount) {
    const parts = [['a', 'అ'], ['na', 'న'], ['ga', 'గ'], ['na', 'న'], ['ga', 'గా']].map(([roman, native]) => [el('span', { class: 'syl' }, roman), native])
    name.replaceChildren(...parts.map(([syl]) => syl))
    whenSeen(name, () => parts.forEach(([syl, native], i) => writeIn(syl, native, { delay: 300 + i * 240 })))
  }
}
