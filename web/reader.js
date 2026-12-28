import { el, twin } from './dom.js'
import { alphabet, lesson, letterCards, makeQuiz, readableShare, romanise, saidIt, signsOf, soundsIn, splitWord, tokens, typedIt, without } from './engine.js'
import { still, wait, writeIn } from './ink.js'
import { LANGS } from './languages.js'
import { pageSound, prepare, wordSound } from './own.js'
import { closingPages, finishPage, forgottenSigns, learnedSigns, recordAnswer, returnQuestion, showSigns, shownSigns } from './progress.js'
import { credit, REAL, SAMPLES } from './signs.js'
import { canRecord, hear, record, retell, STORY, wake } from './speak.js'
import { bestLine, mixed, setLines } from './story.js'

const today = () => new Date().toLocaleDateString('en-CA') // YYYY-MM-DD, local time

// A vowel sign or a lower letter means nothing alone, so it is shown in a syllable.
// `sounds` says how syllables are spelled on the page, so a card and its page agree.
export function describe(sign, example, lang, sounds) {
  const { base, consonants, vowels, vowelSigns, joined, dot, arkavattu, endings, chillu, inherent = 'a', notes = {} } = LANGS[lang]
  if (sign in consonants) return [sign, `${consonants[sign]}${inherent}`, notes[sign] ?? '']
  if (sign in vowels) return [sign, vowels[sign], notes[sign] ?? '']
  if (chillu && sign in chillu) return [sign, chillu[sign], 'has no vowel after it']
  const sound = sounds?.get(example)?.right ?? romanise(example, lang)[0]
  const before = without(example, sign, lang)
  if (endings && sign in endings) return [example, sound, `${before} with a sign that ${endings[sign]}`]
  if (sign in vowelSigns) return [example, sound, `${before} ending in “${vowelSigns[sign]}”`]
  // A joined letter can change its sound, like the “s” in Bengali ক্সে “kse”. Then the note shows the letter.
  const lower = consonants[sign.slice(1)]
  if (sign.length > 1 && (joined || chillu)) return [example, sound, `joined to ${sound?.includes(lower) ? `“${lower}”` : sign.slice(1)}, with no “${inherent}” between them`]
  if (sign.length > 1 && arkavattu && example.startsWith(arkavattu)) return [example, sound, '“r” is said first but written last']
  if (sign.length > 1) return [example, sound, `${before} with a small “${consonants[sign.at(-1)]}” underneath`]
  if (sign.charCodeAt(0) - base === 1) return [example, sound, `${before} said through the nose`]
  if (sign.charCodeAt(0) - base === 2) return [example, sound, `${before} with a ${dot ? 'dot' : 'circle'}, which adds “n” or “m”`]
  if (sign.charCodeAt(0) - base === 3) return [example, sound, `${before} with a light “h” after it`]
  return [example, sound, `${before} without the “${inherent}”`]
}

// A letter with its sound beneath it.
const pair = (glyph, sound, lang) => el('span', { class: 'pair' }, el('b', { lang: lang.slice(0, 2) }, glyph), el('i', {}, sound))
export const pairs = (list, lang, sounds) => el('span', { class: 'pairs' }, ...list.map((s) => pair(s, sounds?.get(s)?.right ?? romanise(s, lang).join(''), lang)))

const button = (text, onclick, kind = 'action') => el('button', { class: kind, type: 'button', onclick }, text)

export function openBook(root, book, index, state, { save, go, test }) {
  const page = book.pages[index]
  const { lang } = book
  const short = lang.slice(0, 2)
  const key = `${book.id}:${index}`
  const last = index === book.pages.length - 1
  const known = shownSigns(state.stats, lang)
  const first = index === 0 && !known.size
  const place = state.books[book.id] ?? { page: 0, opened: {}, knew: alphabet(known, lang).length }
  const tried = new Set() // what the reader has done since finishing the book
  state.lang = lang
  if (!test) { // a test can be taken without starting the book
    state.books[book.id] = place
    place.page = index
    state.last = book.id
  }
  save()

  const hint = book.audio || book.own ? 'Tap a word for its sound and meaning' : 'Tap any word for its meaning'
  const footnote = el('div', { class: 'footnote idle', role: 'status' }, hint)
  // On a phone the meaning can take two lines, and the buttons move up to clear it.
  function note(...content) {
    footnote.hidden = false
    footnote.classList.remove('idle')
    footnote.style.translate = ''
    footnote.replaceChildren(...content)
    sheet.style.setProperty('--foot', `${footnote.offsetHeight + 16}px`)
  }
  const { nodes, syllables } = mixed(page.text, lang, known, explain)
  const story = el('p', { class: 'story' }, ...nodes)

  // Built-in books come with a clip for each word. Without one, the meaning still shows.
  const sound = new Audio()
  const load = (player, blob) => {
    if (player.src.startsWith('blob:')) URL.revokeObjectURL(player.src)
    player.src = URL.createObjectURL(blob)
  }
  let wanted = null // the last word tapped, in case an earlier one's sound arrives late
  async function sayOwn(text) {
    wanted = text
    sound.pause()
    try {
      const { audio } = await wordSound(text, lang)
      if (wanted !== text || !story.isConnected) return
      load(sound, audio)
      await sound.play()
    } catch (error) {
      if (wanted === text && !footnote.classList.contains('idle') && error.name !== 'AbortError') footnote.append(el('small', {}, ' No sound right now'))
    }
  }
  async function say(text) {
    if (book.own) return sayOwn(text)
    for (const { text: word } of tokens(text, lang).filter((t) => t.isWord && book.audio?.[t.text])) {
      sound.src = `books/${book.id}/audio/${book.audio[word]}`
      try {
        await sound.play()
      } catch {
        return // no network, or another word was tapped
      }
      await new Promise((done) => (sound.onended = done))
    }
  }

  // The whole page read out, with each word lit as it is spoken.
  const reading = new Audio()
  let asked = 0 // goes up when the reader stops, so a sound still being made doesn’t start
  const listen = page.read || book.own ? button('Listen to this page', () => (reading.paused ? readOut() : hush()), 'listen') : ''
  function hush() {
    asked++
    reading.pause()
    listen.disabled = false
    story.querySelector('.said')?.classList.remove('said')
    listen.textContent = 'Listen to this page'
    listen.classList.remove('on')
  }
  async function readOut() {
    sound.pause()
    wanted = null
    closeNote() // so only the word being read is lit
    const mine = ++asked
    let starts = page.read?.starts
    if (book.own) {
      listen.textContent = 'Getting the sound'
      listen.disabled = true
      try {
        const made = await pageSound(page.text, lang)
        if (mine !== asked || !story.isConnected) return
        load(reading, made.audio)
        starts = made.starts
      } catch (error) {
        if (mine !== asked) return
        hush()
        return note(error.message)
      }
      listen.disabled = false
    } else reading.src = `books/${book.id}/audio/${page.read.clip}`
    listen.textContent = 'Stop'
    listen.classList.add('on')
    try {
      await reading.play()
    } catch (error) {
      if (error.name === 'AbortError') return // stopped before it began
      hush()
      // Some browsers only play a sound straight after a press, and making it took too long.
      if (error.name === 'NotAllowedError') return note('The sound is ready. Press “Listen to this page” again.')
      return note('The sound didn’t load. Check your connection, then try again.')
    }
    const words = [...story.querySelectorAll('.word')]
    let lit = -1
    const follow = () => {
      if (reading.paused || !story.isConnected) return hush()
      const at = starts.findLastIndex((t) => t <= reading.currentTime)
      words.forEach((w, i) => w.classList.toggle('said', i === at))
      if (at !== lit && words[at]) bring([words[at]])
      lit = at
      requestAnimationFrame(follow)
    }
    follow()
  }

  function closeNote() {
    story.querySelector('[aria-pressed]')?.removeAttribute('aria-pressed')
    footnote.classList.add('idle')
    footnote.replaceChildren(hint)
  }

  function explain(word, text, spelling) {
    if (listen) hush()
    const again = word.getAttribute('aria-pressed') === 'true'
    closeNote()
    if (again) return
    word.setAttribute('aria-pressed', 'true')
    say(text)
    note(
      // The spaces let a phone start a new line between these, not in the middle of a word.
      el('b', { lang: short }, text), ' ',
      el('i', {}, spelling), ' ',
      page.meanings?.[text] ?? (!book.own ? 'No meaning saved for this word' : page.meanings ? 'We aren’t sure what this word means here' : 'We’re still looking this word up'),
    )
    // On a phone the meaning can land on the word, or on the English and its button. Then it goes
    // just above the English, or above the word when there's no room between them.
    const beside = getComputedStyle(footnote).position === 'absolute' // on a computer it has its own place
    const spot = footnote.getBoundingClientRect()
    const boxes = [english, word].map((node) => node.getBoundingClientRect())
    const free = beside ? undefined : [spot.top, ...boxes.map((b) => b.top - spot.height - 8)]
      .find((top) => top >= root.querySelector('.folio').offsetHeight && top <= spot.top && boxes.every((b) => b.bottom <= top || b.top >= top + spot.height))
    if (free !== undefined) footnote.style.translate = `0 ${free - spot.top}px`
    const under = boxes[1].bottom - spot.top
    if (free === undefined && under > 0) (beside ? paper : window).scrollBy({ top: under + 8, behavior: still() ? 'auto' : 'smooth' })
  }

  const label = el('summary', {}, '')
  const english = el('details', { class: 'english', open: state.english ?? first }, label, el('p', {}, page.translation ?? ''))
  english.hidden = !page.translation
  const relabel = () => {
    label.textContent = english.open ? 'Hide English' : 'Show in English'
    footnote.style.setProperty('--row', `${english.offsetTop + label.offsetHeight}px`) // where the button ends, for style.css
  }
  relabel()
  label.addEventListener('click', () => {
    state.english = !english.open
    save()
    if (!english.open) english.addEventListener('toggle', () => english.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' }), { once: true })
  })
  english.addEventListener('toggle', relabel)

  // A reader's own page opens at once. Its English and meanings arrive a little later.
  const looking = book.own ? el('p', { class: 'note', role: 'status' }) : null
  async function lookUp() {
    if (!page.meanings) looking.replaceChildren('Looking up the words on this page')
    try {
      await prepare(book, index)
    } catch (error) {
      return looking.replaceChildren(`${error.message} `, button('Look up the words again', lookUp, 'quiet'))
    }
    english.lastChild.textContent = page.translation ?? ''
    english.hidden = !page.translation
    looking.replaceChildren(`${book.translated ? `Sarvam turned your English into ${LANGS[lang].name}, then wrote this English and the meanings from it.` : 'Sarvam wrote the English and the meanings.'} ${page.checked ? 'We left out the ones it doubted.' : 'Nobody has checked them.'}`)
    relabel()
    prepare(book, index + 1).catch(() => {}) // the next page tries again when it opens
  }
  if (book.own) lookUp()

  const prompt = first
    ? el('p', { class: 'prompt' }, `This is ${LANGS[lang].name} in English letters. Press the button and the first few change to ${LANGS[lang].name} script.`)
    : null
  const margin = el('section', { class: 'margin', id: 'letters' })
  // The next step is always in this bar, which stays in one place on the screen.
  const bar = el('div', { class: 'actions bar' })
  const act = (...steps) => bar.replaceChildren(...steps.filter(Boolean))
  // The letters met so far. They pop up over the page, so nothing underneath moves.
  const opener = el('button', { class: 'opener', type: 'button', popovertarget: 'mine' })
  const mine = el('section', { class: 'mine', id: 'mine', popover: 'auto', 'aria-label': 'Your letters' })
  function myLetters() {
    const met = alphabet(shownSigns(state.stats, lang), lang)
    opener.hidden = !met.length
    opener.textContent = `Your letters (${met.length})`
    if (!met.length) return
    const shapes = el('div', { class: 'shapes', role: 'status' })
    const tiles = met.map(({ sign, glyph, forms }) => {
      const [, sound, note] = describe(sign, glyph, lang)
      const look = () => {
        tiles.forEach((t) => t.setAttribute('aria-pressed', t === tile))
        shapes.replaceChildren(
          el('p', {}, el('b', { lang: short }, glyph), ' ', el('i', {}, sound), note ? ` ${note}` : ''),
          forms.length ? pairs(forms, lang) : el('p', { class: 'note' }, 'No other shapes yet'))
      }
      const tile = el('button', { type: 'button', onclick: look, onfocus: look, onpointerenter: look }, el('b', { lang: short }, glyph), el('i', {}, sound))
      return tile
    })
    const start = met.findIndex((m) => m.forms.length)
    mine.replaceChildren(
      el('div', { class: 'mine-top' }, el('h2', {}, 'Your letters'),
        el('button', { class: 'quiet', type: 'button', popovertarget: 'mine', popovertargetaction: 'hide' }, 'Close')),
      el('p', { class: 'note' }, 'Point at a letter, or tap it, to see its other shapes'),
      el('div', { class: 'tiles' }, ...tiles),
      shapes,
      el('a', { class: 'quiet', href: `#/guide/${lang}` }, `See all ${LANGS[lang].name} letters`))
    tiles[Math.max(start, 0)].click()
  }
  myLetters()

  // On a computer the text is in a white box that scrolls by itself, with the English below it.
  const paper = el('article', {}, prompt,
      el('button', { class: 'skip', type: 'button', onclick: () => margin.querySelector('h2, button').focus() }, 'Skip to the letters'),
      page.photo ? el('img', { class: 'snap', src: page.photo, alt: 'The photo of the sign' }) : '', SAMPLES[page.sample] ? credit(SAMPLES[page.sample]) : '', listen, story, el('p', { class: 'note tip' }, hint))
  const sheet = el('div', { class: 'page' },
    el('div', { class: 'sheet' }, paper, el('div', { class: 'after' }, looking, english,
      index ? el('a', { class: 'quiet', href: `#/${book.id}/${index}` }, 'Previous page') : null, footnote)),
    el('div', { class: 'side' }, margin, opener, mine, bar))
  // With large text or a narrow phone the buttons take two lines, and the meaning sits above them.
  new ResizeObserver(() => document.body.style.setProperty('--bar', `${bar.offsetHeight}px`)).observe(bar)
  // Scroll the white box to the first of these, unless one is already in view. On a phone
  // the box is as long as its text, so nothing moves.
  function bring(nodes) {
    const box = paper.getBoundingClientRect()
    if (!nodes.length || paper.scrollHeight <= paper.clientHeight) return
    const seen = (r) => r.top >= box.top && r.bottom <= box.bottom - 40 // the foot of the box fades out
    const spots = nodes.map((n) => n.getBoundingClientRect())
    if (!spots.some(seen)) paper.scrollBy({ top: spots[0].top - box.top - box.height / 3, behavior: still() ? 'auto' : 'smooth' })
  }
  const opening = !root.querySelector('.folio') // the title plays when the book opens, not on every page
  root.replaceChildren(
    el('header', { class: opening ? 'folio' : 'folio settled' },
      el('a', { class: 'brand', href: '#/', 'aria-label': 'Anaganaga, all books' }, el('img', { src: 'icon.svg', alt: '', width: 40, height: 40 })),
      el('h1', {}, twin(book.english, book.title, short)),
      el('span', { class: 'at' }, test ? 'Practice' : `Page ${index + 1} of ${book.pages.length}`),
      test ? null : el('ol', { class: 'progress', 'aria-hidden': 'true' }, ...book.pages.map((_, i) => el('li', { class: i <= index ? 'on' : '' })))),
    sheet,
  )

  // A page opened before shows its letters again, unless some of them were forgotten since.
  const before = place.opened[index]
  const forgotten = forgottenSigns(state.stats, lang)
  const due = lesson(page.text, known, forgotten, lang, before, page.teach)
  const lapsed = due.filter((s) => forgotten.has(s))
  const brandNew = due.filter((s) => !forgotten.has(s))
  const sounds = soundsIn(page.text, lang)
  // New letters get a card each. When there are some, forgotten ones come back in a row below them.
  const taught = brandNew.length ? brandNew : due.length ? due : (before ?? []).filter((s) => known.has(s))
  const again = brandNew.length ? lapsed : []
  const fresh = [...taught, ...again]
  const soon = new Set([...known, ...fresh])
  const lines = () => story.isConnected && setLines(story, syllables, soon)
  document.fonts.load('1em Tiro', LANGS[lang].name + page.text).then(lines, lines)
  let width = 0
  new ResizeObserver(([box]) => {
    if (width && width !== box.contentRect.width) lines() // height changes must not move words
    width = box.contentRect.width
  }).observe(story.parentElement)

  const missed = test ? null : returnQuestion(book, index, state, today())
  const { retold } = place
  if (!test && retold && ![retold.day, retold.seen].includes(today())) showRetold()
  else if (missed !== null) welcomeBack()
  else if (test) {
    quieten()
    test === 'signs' ? scenes() : practice()
  } else if (!due.length) letters()
  else {
    const n = cards().length
    const some = `${n} ${brandNew.length ? 'new' : 'forgotten'} letter${n === 1 ? '' : 's'}`
    panel(known.size ? some : 'Your first letters',
      el('p', { class: 'note' }, !brandNew.length ? 'You missed these twice, so here they are again.' : `Read the page first, then watch them change.${again.length ? ' Letters you missed twice come back too.' : ''}`))
    act(button(known.size ? `Show ${some}` : 'Show my first letters', reveal), onward('quiet'))
  }

  // Replace the side panel, and move focus and the view with it.
  function panel(heading, ...rest) {
    const title = el('h2', { tabindex: '-1' }, heading)
    margin.replaceChildren(title, ...rest.filter(Boolean))
    act()
    return title
  }
  function show(node) {
    node.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' })
  }
  function arrive(title) {
    title.focus({ preventScroll: true })
    show(margin.lastElementChild)
    show(title)
  }
  function natives() {
    return syllables.filter((s) => s.signs.every((x) => soon.has(x))).map((s) => s.native)
  }
  function example(sign) {
    return natives().find((s) => signsOf(s, lang).includes(sign)) ?? sign
  }
  function cards() {
    return letterCards(taught, natives(), lang)
  }
  function onward(kind) {
    return button(last ? 'Finish the book' : 'Next page', () => {
      pageRead()
      if (last) closing()
      else go(book.id, index + 1)
    }, kind)
  }
  function letters() {
    const items = cards().map(({ sign, forms }) => {
      const [glyph, sound, note] = describe(sign, example(sign), lang, sounds)
      const item = button('', () => {
        const on = item.getAttribute('aria-pressed') !== 'true'
        list.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b === item && on))
        syllables.forEach((s) => s.syl.classList.toggle('new', on && s.done && s.signs.includes(sign)))
        if (on) bring([...story.querySelectorAll('.syl.new')])
      }, 'letter')
      item.setAttribute('aria-pressed', 'false')
      item.append(el('span', { class: 'glyph', lang: short }, glyph), el('span', {}, el('i', {}, sound), note ? el('small', {}, note) : ''),
        forms.length ? pairs(forms, lang, sounds) : '')
      item.signs = [sign, ...forms.flatMap((f) => signsOf(f, lang).slice(1))]
      return item
    })
    const list = el('div', { class: 'letters' }, ...items)
    const title = panel(!fresh.length ? 'No new letters here' : due.length && !brandNew.length ? 'Letters to learn again' : 'New letters',
      fresh.length ? el('p', { class: 'note' }, 'Tap one to find it in the story') : null, list,
      again.length ? el('div', { class: 'again' }, el('p', { class: 'note' }, 'Back again, because you missed them twice'),
        el('span', { class: 'pairs' }, ...again.map((s) => pair(...describe(s, example(s), lang, sounds).slice(0, 2), lang)))) : null)
    act(
      fresh.length ? button('Test me on these', quiz) : null,
      onward(fresh.length ? 'quiet' : 'action'))
    return { items, title }
  }

  // One letter per beat, so the eye can connect a letter with what it changes.
  async function reveal() {
    place.opened[index] = [...new Set([...(before ?? []), ...brandNew])]
    state.stats = showSigns(state.stats, fresh)
    save()
    myLetters()
    prompt?.remove()
    const { items, title } = letters()
    const test = bar.firstChild
    test.disabled = true // until every letter is in place
    items.forEach((i) => i.classList.add('waiting'))
    title.focus({ preventScroll: true })
    show(margin)
    if (!still()) await wait(250) // let the page settle before the first letter
    const now = new Set(known)
    for (const sign of fresh) {
      if (!title.isConnected) return // the reader has moved on
      now.add(sign)
      const card = items.find((i) => i.signs.includes(sign))
      items.forEach((i) => i.classList.toggle('current', i === card))
      card?.classList.remove('waiting')
      const ready = syllables.filter((s) => !s.done && s.signs.every((x) => now.has(x)))
      bring(ready.map((s) => s.syl))
      const gap = Math.min(70, 280 / ready.length) // a busy letter should not slow the page
      ready.forEach((s, n) => {
        s.done = true
        writeIn(s.syl, s.native, { lang: short, delay: n * gap })
      })
      if (!still()) await wait(560 + ready.length * gap)
    }
    items.forEach((i) => i.classList.remove('waiting', 'current'))
    if (!title.isConnected) return
    test.disabled = false
    show(margin.lastElementChild)
  }

  function quieten() {
    footnote.hidden = true
    if (listen) {
      hush()
      listen.hidden = true // it would give the answers away
    }
    syllables.forEach((s) => s.syl.classList.remove('new'))
  }

  function quiz() {
    quieten()
    story.inert = true // tapping a word would give the answers away
    const shown = shownSigns(state.stats, lang)
    const learned = learnedSigns(state.stats, lang)
    const ask = [...fresh, ...[...shown].filter((s) => !learned.has(s) && !fresh.includes(s))]
    const items = makeQuiz(page.text, shown, ask, lang)
    askLetters(items, key, () => {
      pageRead()
      if (listen) listen.hidden = false
      story.inert = false
      const title = panel(`You’ve read page ${index + 1}`,
        el('p', { class: 'verdict' }, last ? 'One last thing before you close the book.' : `The letters you know will be in ${LANGS[lang].name} on the next page.`))
      act(button(last ? 'Finish the book' : 'Next page', () => (last ? closing() : go(book.id, index + 1))))
      arrive(title)
    })
  }

  // A test of every letter met so far, from any page. Missed ones come first, then ones not learned yet.
  function practice() {
    stage()
    const shown = shownSigns(state.stats, lang)
    const learned = learnedSigns(state.stats, lang)
    const rank = (s) => (state.stats[s].misses ? 0 : learned.has(s) ? 2 : 1)
    const ask = [...shown].sort(() => Math.random() - 0.5).sort((a, b) => rank(a) - rank(b))
    const items = makeQuiz(book.pages.map((p) => p.text).join(' '), shown, ask, lang, Math.random, 8)
    const total = items.length
    askLetters(items, `${book.id}:test`, (right) => {
      const title = panel(`You got ${right} of ${total} right`,
      el('p', { class: 'verdict' }, right === total ? 'Every one, first time.' : 'A letter you missed twice goes back to English letters until the story teaches it again.'))
      act(button('Test me again', practice), el('a', { class: 'quiet', href: '#test' }, 'Back to the home page'))
      arrive(title)
    })
  }

  function askLetters(items, statsKey, done) {
    let firstTime = 0
    const total = items.length // a missed one is asked again at the end, without adding to the count
    opener.hidden = true // the letters would give the answers away
    const step = (n) => {
      if (n === items.length) {
        myLetters()
        return done(firstTime)
      }
      const q = items[n]
      const right = q.options[q.answer].roman
      choose({
        heading: 'How does this sound?',
        count: q.again ? 'One you missed' : `${n + 1} of ${total}`,
        ask: el('p', { class: 'ask', lang: short }, q.text),
        options: q.options.map((o) => (o.hint ? `${o.roman}, ${o.hint}` : o.roman)),
        answer: q.answer,
        next: () => step(n + 1),
        answered: (i) => {
          const correct = i === q.answer
          const { sign } = q.options[i]
          state.stats = recordAnswer(state.stats, correct ? q.signs : [sign], statsKey, correct)
          save()
          if (correct && !q.again) firstTime++
          if (correct) return ['Right']
          const kept = shownSigns(state.stats, lang).has(sign)
          if (kept && !q.again) items.push({ ...q, again: true })
          return [kept
            ? `This one is “${right}”. ${q.again ? '' : 'You’ll see it again in a moment.'}`
            : `This one is “${right}”. It goes back to English letters for now, and you’ll meet it again later.`]
        },
      })
    }
    step(0)
  }

  function pageRead() {
    state.days = finishPage(state.days, today())
    state.pages = [...new Set([...state.pages, key])]
    if (last) place.done = true
    place.read = today()
    save()
  }

  // The end of the book is its own section: the page steps back and the questions take its place.
  function stage() {
    sheet.classList.add('stage')
  }

  function closing() {
    quieten()
    myLetters()
    stage()
    ending()
  }

  function questions() {
    const asked = closingPages(book, state.recall)
    const step = (n) => {
      if (n === asked.length) return ending(questions)
      remember(asked[n], `${n + 1} of ${asked.length}`, () => step(n + 1))
      act(button('Skip the rest', () => ending(), 'quiet'))
    }
    step(0)
  }

  // One question about an earlier page. A wrong answer shows the line that holds the right one.
  function remember(from, count, next) {
    const { q, options, answer, evidence } = book.pages[from].question
    choose({
      heading: 'Do you remember?', count, long: true,
      ask: el('p', { class: 'question' }, q), options, answer, next,
      answered: (i) => {
        state.recall = { ...state.recall, [`${book.id}:${from}`]: i === answer }
        save()
        if (i === answer) return ['Right']
        return [`The answer is on page ${from + 1}. `,
          evidence ? el('span', { class: 'quote' }, ...mixed(evidence, lang, shownSigns(state.stats, lang)).nodes) : null,
          el('span', { class: 'quote' }, el('i', {}, book.pages[from].translation ?? ''))]
      },
    })
  }

  // The story in the reader's own words, spoken and then written with the letters they know.
  // It isn't scored, and it never changes which letters they know.
  function tellBack() {
    wake()
    let take = null
    const status = el('div', { class: 'verdict', role: 'status' })
    const clock = el('p', { class: 'clock' })
    const start = button('Start recording', () => (take ? take.stop() : listenTo()))
    const tell = (message) => {
      status.replaceChildren(el('p', {}, message))
      show(status)
    }
    async function listenTo() {
      status.replaceChildren()
      start.disabled = true
      try {
        take = await record(STORY)
      } catch {
        start.disabled = false
        return tell('We can’t use the microphone. Allow it for this site in your browser, or skip this.')
      }
      start.disabled = false
      start.textContent = 'Stop'
      start.classList.add('on')
      const end = Date.now() + STORY
      const tick = () => {
        if (!start.isConnected) take?.stop() // skipped, or on another page
        clock.textContent = `${Math.max(0, Math.ceil((end - Date.now()) / 1000))} seconds left`
      }
      tick()
      const ticking = setInterval(tick, 250)
      const clip = await take.clip
      take = null
      clearInterval(ticking)
      clock.textContent = ''
      if (!start.isConnected) return
      start.classList.remove('on')
      start.textContent = 'Writing it down'
      start.disabled = true
      const slow = setTimeout(() => tell('The server is waking up. This can take a minute.'), 8000)
      try {
        const text = await retell(clip, lang)
        if (!start.isConnected) return
        if (!tokens(text, lang).some((t) => t.isWord)) throw new Error(`We didn’t hear any ${LANGS[lang].name}. Try again, or skip this.`)
        return written(text)
      } catch (error) {
        if (start.isConnected) tell(error.message)
      } finally {
        clearTimeout(slow)
        start.disabled = false
        start.textContent = 'Record again'
      }
    }
    const title = panel('Tell the story back',
      el('p', { class: 'note' }, `Say what happened, in ${LANGS[lang].name} and in your own words. You have 30 seconds. Then you’ll read it in the letters you know.`),
      el('p', { class: 'note' }, 'Your recording goes to Sarvam to be turned into text. We don’t keep it.'),
      clock, status)
    act(start, button('Skip', () => ending(), 'quiet'))
    arrive(title)
  }

  function inYourLetters(text) {
    return el('figure', {}, el('p', {}, ...mixed(text, lang, shownSigns(state.stats, lang)).nodes))
  }
  function written(text) {
    const told = book.pages.map((p, n) => p.translation && el('p', {}, `Page ${n + 1}. ${p.translation}`)).filter(Boolean)
    const title = panel('Your story, in your words', inYourLetters(text),
      el('p', { class: 'note' }, 'This was written down from your voice, so it may have mistakes. If you keep it, it’s saved in this browser, and you’ll see it the next day you open this book.'),
      told.length ? el('details', {}, el('summary', {}, 'See what happened in the story'), ...told) : null)
    act(button('Keep it', () => {
      place.retold = { text, day: today() }
      save()
      ending(tellBack)
    }), button('Record again', tellBack, 'quiet'), button('Don’t keep it', () => ending(tellBack), 'quiet'))
    arrive(title)
  }

  function showRetold() {
    quieten()
    stage()
    panel('How you told this story', inYourLetters(retold.text),
      el('p', { class: 'note' }, `The more letters you learn, the more of it turns into ${LANGS[lang].name} script.`))
    act(button('Continue', () => {
      retold.seen = today()
      save()
      openBook(root, book, index, state, { save, go, test })
      root.focus({ preventScroll: true })
    }))
  }

  function welcomeBack() {
    quieten()
    stage()
    const start = () => {
      place.asked = today()
      save()
      openBook(root, book, index, state, { save, go, test })
      root.focus({ preventScroll: true })
    }
    remember(missed, `From page ${missed + 1}, before you read on`, start)
    act(button('Skip', start, 'quiet'))
  }

  // Signs in words that were never in the book, in letters the reader has met.
  // There are no choices to pick from, so the only way to know is to read it, then type it or say it.
  // Opened from the home page, all of them show, and letters not met yet come with their sounds.
  function readySigns() {
    const known = shownSigns(state.stats, lang)
    const all = book.scenes?.length ? [...book.scenes, REAL[lang]] : []
    return all.filter((s) => test || readableShare(s.text, known, lang) === 1)
  }
  function scenes() {
    stage()
    const known = shownSigns(state.stats, lang)
    const ready = readySigns()
    const finish = () => {
      const title = panel('That’s all the signs', el('p', { class: 'verdict' }, `You read ${read} of ${seen} sign${seen === 1 ? '' : 's'}${helped ? `, ${helped === read ? '' : `${helped} of them `}with some sounds shown` : ''}. Next time you’re out, try a real one.`))
      act(test ? el('a', { class: 'action', href: '#test' }, 'Back to the home page') : button('Continue', () => ending(scenes)))
      arrive(title)
    }
    let [read, seen, helped] = [0, 0, 0]
    const mic = canRecord()
    if (mic && ready.length) wake()
    const step = (n) => {
      if (n === ready.length) return finish()
      const { kind, ask, text, meaning, file, clip: spoken, height = 450 } = ready[n]
      const verdict = el('div', { class: 'verdict', role: 'status' })
      const spelt = (want) => tokens(text, lang).filter((t) => t.isWord).map((t) => {
        const sounds = romanise(t.text, lang)
        return el('span', {}, ...splitWord(t.text, lang).map((s, i) => (want(s) ? pair(s, sounds[i], lang) : null)))
      })
      const unmet = (s) => !signsOf(s, lang).every((x) => known.has(x))
      const help = readableShare(text, known, lang) < 1 ? el('p', { class: 'spelt' }, ...spelt(unmet)) : null
      let answered = false
      const answer = (right) => {
        answered = true
        seen++
        if (right) read++
        if (right && help) helped++
        form.remove()
        help?.remove() // the answer takes its place
        verdict.replaceChildren(right ? el('p', { class: 'verdict good' }, 'Right') : '',
          el('p', { class: 'spelt' }, ...spelt(() => true)), el('p', {}, meaning))
        if (spoken) {
          sound.src = `signs/${spoken}`
          sound.play().catch(() => {}) // no network, or the next sign was opened
        } else say(text)
        const more = n + 1 < ready.length
        act(button(more ? 'Next' : 'Finish', () => step(n + 1)), more ? button('Skip the rest', finish, 'quiet') : null)
        bar.firstChild.focus({ preventScroll: true })
        show(verdict)
      }
      const typed = el('input', { type: 'text', maxlength: 80, autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', 'aria-label': 'What the sign says, in English letters', placeholder: 'In English letters' })
      const form = el('form', { class: 'askbox', onsubmit: (e) => {
        e.preventDefault()
        if (!typed.value.trim()) return typed.focus()
        if (typedIt(text, typed.value, lang)) return answer(true)
        verdict.replaceChildren(el('p', {}, 'You typed ', el('i', {}, typed.value.trim()), ', which doesn’t match the sign. Type how it sounds, or show the answer.'))
        show(verdict)
      } }, typed, el('button', { type: 'submit' }, 'Check'))
      const check = button('Show the answer', () => answer(false), 'quiet')
      const speak = mic ? button('Say it', () => (take ? take.stop() : listenTo())) : null
      let take = null
      const tell = (...message) => {
        if (answered || !speak.isConnected) return
        verdict.replaceChildren(el('p', {}, ...message))
        show(verdict)
      }
      async function listenTo() {
        sound.pause()
        verdict.replaceChildren()
        speak.disabled = true
        try {
          take = await record()
        } catch {
          speak.disabled = false
          return tell('We can’t use the microphone. Allow it for this site in your browser, or show the answer.')
        }
        speak.disabled = false
        speak.textContent = 'Stop'
        speak.classList.add('on')
        check.hidden = form.hidden = true
        const clip = await take.clip
        take = null
        if (!speak.isConnected) return // skipped, or on another page
        check.hidden = form.hidden = false
        speak.classList.remove('on')
        speak.textContent = 'Checking'
        speak.disabled = true
        const slow = setTimeout(() => tell('The server is waking up. This can take a minute.'), 6000)
        try {
          const said = await hear(clip, lang)
          if (answered || !speak.isConnected) return
          if (saidIt(text, said, lang)) return answer(true)
          const sounds = tokens(said, lang).filter((t) => t.isWord).map((t) => romanise(t.text, lang).join('')).join(' ')
          tell('We heard ', el('i', {}, sounds || said), ', which doesn’t match the sign. Try again, or show the answer.')
        } catch (error) {
          tell(error.message)
        } finally {
          clearTimeout(slow)
          speak.disabled = false
          speak.textContent = 'Say it again'
        }
      }
      const title = panel(ask,
        el('p', { class: 'note' }, `${n + 1} of ${ready.length}. ${help ? 'Some letters are new to you, so their sounds are below. ' : n ? '' : 'These words weren’t in the story, but you’ve met every letter. '}Type what the sign says${mic ? ', or say it' : ''}.`),
        file ? el('div', { class: 'scene' }, el('img', { src: `signs/${file}`, alt: 'A photo of a real sign', width: 800, height })) : null,
        file ? credit(ready[n]) : null,
        file ? null : el('div', { class: `scene ${kind}` }, el('img', { src: `scenes/${kind}.svg`, alt: '', width: 480, height: 320 }), el('p', { lang: short }, text)),
        help,
        form,
        mic && !n ? el('p', { class: 'note' }, 'When you press “Say it”, your recording goes to Sarvam to be turned into text. We don’t keep it.') : null,
        verdict)
      act(speak, check, test ? null : button('Skip the rest', () => ending(), 'quiet'))
      arrive(title)
    }
    step(0)
  }

  // The book is finished here. The rest is the reader's choice, and each part comes back to this page.
  function ending(done) {
    if (done) tried.add(done)
    const asked = closingPages(book, state.recall).length
    const signs = readySigns().length
    const more = [
      asked && [questions, asked === 1 ? 'Answer a question' : `Answer ${asked} questions`],
      canRecord() && [tellBack, 'Tell the story back'],
      signs && [scenes, signs === 1 ? 'Read a sign' : `Read ${signs} signs`],
    ].filter((m) => m && !tried.has(m[0]))
    const now = shownSigns(state.stats, lang)
    const [knew, have] = [place.knew, alphabet(now, lang).length]
    const share = Math.round(100 * readableShare(book.pages.map((p) => p.text).join(' '), now, lang))
    const best = bestLine(book.pages.map((p) => p.text), now, lang)
    const line = (text, letters) => el('figure', {}, el('figcaption', {}, text), el('p', {}, ...mixed(best, lang, letters).nodes))
    const title = panel('You finished the book',
      line('A line from the book when you started', new Set()),
      line('The same line now', now),
      el('p', { class: 'verdict' }, `${share}% of this book is now in ${LANGS[lang].name} script for you.`),
      have > knew ? el('p', { class: 'verdict' }, `You started this book with ${knew || 'no'} ${LANGS[lang].name} letter${knew === 1 ? '' : 's'}. Now you have ${have}.`) : null, // `knew` is missing in books begun before it was counted
      more.length ? el('p', { class: 'question' }, tried.size ? 'Want to do more?' : 'Want to do more with this story?') : null,
      more.length ? el('div', { class: 'options long' }, ...more.map(([start, label]) => button(label, start, ''))) : null)
    act(el('a', { class: 'action', href: '#stories' }, 'Choose a new story'), el('a', { class: 'quiet', href: `#/${book.id}/1` }, 'Read it again'))
    arrive(title)
  }

  function choose({ heading, count, ask, options, answer, next, answered, long }) {
    const verdict = el('p', { class: 'verdict', role: 'status' })
    const buttons = options.map((text, i) => button(text, () => pick(i), ''))
    function pick(i) {
      verdict.classList.add(i === answer ? 'good' : 'bad')
      if (i === answer) document.dispatchEvent(new Event('right')) // the owl hops
      verdict.append(el('span', {}, ...answered(i).filter(Boolean)))
      buttons.forEach((b) => (b.disabled = true))
      buttons[answer].classList.add('right')
      if (i !== answer) buttons[i].classList.add('wrong')
      const on = button('Continue', next)
      act(on)
      on.focus({ preventScroll: true })
      show(verdict)
    }
    const title = panel(heading, el('p', { class: 'note' }, count), ask,
      el('div', { class: long ? 'options long' : 'options' }, ...buttons), verdict)
    arrive(title)
  }
}
