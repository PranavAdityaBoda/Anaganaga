import { el } from './dom.js'
import { makeQuiz, nextSigns, readableShare, romanise } from './engine.js'
import { still, wait, writeIn } from './ink.js'
import { LANGS } from './languages.js'
import { finishPage, learnedSigns, recordAnswer, showSigns, shownSigns } from './progress.js'
import { firstLine, mixed, setLines } from './story.js'

const today = () => new Date().toLocaleDateString('en-CA') // YYYY-MM-DD, local time

// A vowel sign or a lower letter means nothing alone, so it is shown in a syllable.
export function describe(sign, example, lang) {
  const { base, consonants, vowels, vowelSigns } = LANGS[lang]
  if (sign in consonants) return [sign, `${consonants[sign]}a`, '']
  if (sign in vowels) return [sign, vowels[sign], '']
  const sound = romanise(example, lang)[0]
  if (sign in vowelSigns) return [example, sound, `the mark adds “${vowelSigns[sign]}”`]
  if (sign.length > 1) return [example, sound, `a small “${consonants[sign.at(-1)]}” underneath`]
  if (sign.charCodeAt(0) - base === 2) return [example, sound, 'the circle adds “n” or “m”']
  return [example, sound, 'the mark removes the “a”']
}

const button = (text, onclick, kind = 'action') => el('button', { class: kind, type: 'button', onclick }, text)

export function openBook(root, book, index, state, { save, go }) {
  const page = book.pages[index]
  const { lang } = book
  const short = lang.slice(0, 2)
  const key = `${book.id}:${index}`
  const last = index === book.pages.length - 1
  const known = shownSigns(state.stats)
  const first = index === 0 && !known.size
  const place = (state.books[book.id] ??= { page: 0, opened: {} })
  place.page = index
  save()

  const hint = 'Tap any word for its meaning'
  const footnote = el('div', { class: 'footnote', role: 'status' }, hint)
  const { nodes, syllables } = mixed(page.text, lang, known, explain)
  const story = el('p', { class: 'story' }, ...nodes)

  function explain(word, text, spelling) {
    const again = word.getAttribute('aria-pressed') === 'true'
    story.querySelector('[aria-pressed]')?.removeAttribute('aria-pressed')
    footnote.hidden = false
    if (again) return footnote.replaceChildren(hint)
    word.setAttribute('aria-pressed', 'true')
    footnote.replaceChildren(
      el('b', { lang: short }, text),
      el('i', {}, spelling),
      page.meanings?.[text] ?? 'No meaning saved for this word',
    )
  }

  const label = el('summary', {}, '')
  const english = el('details', { class: 'english', open: state.english ?? first }, label, el('p', {}, page.translation ?? ''))
  english.hidden = !page.translation
  const relabel = () => (label.textContent = english.open ? 'Hide English' : 'Show in English')
  relabel()
  label.addEventListener('click', () => {
    state.english = !english.open
    save()
  })
  english.addEventListener('toggle', relabel)

  const prompt = first
    ? el('p', { class: 'prompt' }, `This is ${LANGS[lang].name} in English letters. Press the button and the first few change to ${LANGS[lang].name} script.`)
    : null
  const margin = el('section', { class: 'margin', id: 'letters' })

  root.replaceChildren(
    el('header', { class: 'folio' },
      el('a', { class: 'brand', href: '#/', 'aria-label': 'Anaganaga, all books' }, el('img', { src: 'icon.svg', alt: '', width: 40, height: 40 })),
      el('h1', {}, book.english),
      el('span', {}, `Page ${index + 1} of ${book.pages.length}`),
      el('ol', { class: 'progress', 'aria-hidden': 'true' }, ...book.pages.map((_, i) => el('li', { class: i <= index ? 'on' : '' })))),
    el('div', { class: 'page' },
      el('article', {}, prompt,
        el('button', { class: 'skip', type: 'button', onclick: () => margin.querySelector('h2, button').focus() }, 'Skip to the letters'),
        story),
      margin,
      el('div', { class: 'after' }, english,
        index ? el('a', { class: 'quiet', href: `#/${book.id}/${index}` }, 'Previous page') : null)),
    footnote,
  )

  const fresh = (place.opened[index] ?? nextSigns(page.text, known, lang)).filter(
    (s) => !place.opened[index] || known.has(s),
  )
  const soon = new Set([...known, ...fresh])
  const lines = () => story.isConnected && setLines(story, syllables, soon)
  document.fonts.load('1em Tiro', LANGS[lang].name + page.text).then(lines, lines)
  let width = 0
  new ResizeObserver(([box]) => {
    if (width && width !== box.contentRect.width) lines() // height changes must not move words
    width = box.contentRect.width
  }).observe(story.parentElement)

  if (place.opened[index] || !fresh.length) letters()
  else {
    margin.append(el('button', { class: 'action', type: 'button', onclick: reveal },
      !known.size ? 'Show my first letters' : fresh.length === 1 ? 'Show 1 new letter' : `Show ${fresh.length} new letters`))
  }

  // Replace the side panel, and move focus and the view with it.
  function panel(heading, ...rest) {
    const title = el('h2', { tabindex: '-1' }, heading)
    margin.replaceChildren(title, ...rest.filter(Boolean))
    return title
  }
  const show = (node) => node.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' })
  function arrive(title) {
    title.focus({ preventScroll: true })
    show(margin.lastElementChild)
    show(title)
  }
  function letters() {
    const items = fresh.map((sign) => {
      const example = syllables.find((s) => s.signs.includes(sign) && s.signs.every((x) => soon.has(x)))
      const [glyph, sound, note] = describe(sign, example?.native ?? sign, lang)
      const item = button('', () => {
        const on = item.getAttribute('aria-pressed') !== 'true'
        list.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b === item && on))
        syllables.forEach((s) => s.syl.classList.toggle('new', on && s.done && s.signs.includes(sign)))
      }, 'letter')
      item.setAttribute('aria-pressed', 'false')
      item.append(el('span', { class: 'glyph', lang: short }, glyph), el('span', {}, el('i', {}, sound), note ? el('small', {}, note) : null))
      return item
    })
    const list = el('div', { class: 'letters' }, ...items)
    const actions = el('div', { class: 'actions' },
      fresh.length ? button('Test me on these', quiz) : null,
      button(last ? 'Finish the book' : 'Next page', () => {
        pageRead()
        if (last) closing()
        else go(book.id, index + 1)
      }, fresh.length ? 'quiet' : 'action'))
    const title = panel(fresh.length ? 'New letters' : 'No new letters here',
      fresh.length ? el('p', { class: 'note' }, 'Tap one to find it in the story') : null, list, actions)
    return { items, actions, title }
  }

  // One letter per beat, so the eye can connect a letter with what it changes.
  async function reveal() {
    place.opened[index] = fresh
    state.stats = showSigns(state.stats, fresh)
    save()
    prompt?.remove()
    const { items, actions, title } = letters()
    actions.style.visibility = 'hidden'
    items.forEach((i) => i.classList.add('waiting'))
    title.focus({ preventScroll: true })
    show(margin)
    if (!still()) await wait(250) // let the page settle before the first letter
    const now = new Set(known)
    for (const [i, sign] of fresh.entries()) {
      now.add(sign)
      items[i - 1]?.classList.remove('current')
      items[i].classList.replace('waiting', 'current')
      const ready = syllables.filter((s) => !s.done && s.signs.every((x) => now.has(x)))
      const gap = Math.min(70, 280 / ready.length) // a busy letter should not slow the page
      ready.forEach((s, n) => {
        s.done = true
        writeIn(s.syl, s.native, { lang: short, delay: n * gap })
      })
      if (!still()) await wait(560 + ready.length * gap)
    }
    if (still()) items.forEach((i) => i.classList.remove('waiting'))
    items.at(-1).classList.remove('current')
    if (!margin.isConnected) return
    actions.style.visibility = ''
    show(actions)
  }

  function quieten() {
    footnote.hidden = true
    syllables.forEach((s) => s.syl.classList.remove('new'))
  }

  function quiz() {
    quieten()
    const shown = shownSigns(state.stats)
    const learned = learnedSigns(state.stats)
    const ask = [...fresh, ...[...shown].filter((s) => !learned.has(s) && !fresh.includes(s))]
    const items = makeQuiz(page.text, shown, ask, lang)
    const step = (n) => {
      if (n === items.length) {
        pageRead()
        return arrive(panel(`You’ve read page ${index + 1}`,
          el('p', { class: 'verdict' }, last ? 'One last thing before you close the book.' : 'The letters you know will be in Telugu on the next page.'),
          button(last ? 'Finish the book' : 'Next page', () => (last ? closing() : go(book.id, index + 1)))))
      }
      const q = items[n]
      const right = q.options[q.answer].roman
      choose({
        heading: 'How does this sound?',
        count: `${n + 1} of ${items.length}`,
        ask: el('p', { class: 'ask', lang: short }, q.text),
        options: q.options.map((o) => o.roman),
        answer: q.answer,
        next: () => step(n + 1),
        answered: (i) => {
          const correct = i === q.answer
          const { sign } = q.options[i]
          state.stats = recordAnswer(state.stats, correct ? q.signs : [sign], key, correct)
          save()
          if (correct) return ['Right']
          const kept = shownSigns(state.stats).has(sign)
          if (kept && !q.again) items.push({ ...q, again: true })
          return [kept
            ? `This one is “${right}”. You’ll see it again in a moment.`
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
    save()
  }

  // Two questions about earlier pages. Ones not yet answered correctly come first.
  function closing() {
    quieten()
    const id = (i) => `${book.id}:${i}`
    const asked = book.pages
      .map((p, i) => ({ ...p.question, page: i }))
      .filter((q) => q.q && q.page < index)
      .sort((a, b) => (state.recall[id(a.page)] === true) - (state.recall[id(b.page)] === true))
      .slice(0, 2)
    const step = (n) => {
      if (n === asked.length) return ending()
      const { q, options, answer, evidence, page: from } = asked[n]
      choose({
        heading: 'Do you remember?', count: `${n + 1} of ${asked.length}`, long: true,
        ask: el('p', { class: 'question' }, q), options, answer,
        next: () => step(n + 1),
        answered: (i) => {
          state.recall = { ...state.recall, [id(from)]: i === answer }
          save()
          if (i === answer) return ['Right']
          return [`The answer is on page ${from + 1}. `,
            evidence ? el('span', { class: 'quote' }, ...mixed(evidence, lang, shownSigns(state.stats)).nodes) : null,
            el('span', { class: 'quote' }, el('i', {}, book.pages[from].translation ?? ''))]
        },
      })
    }
    step(0)
  }

  function ending() {
    const now = shownSigns(state.stats)
    const share = Math.round(100 * readableShare(book.pages.map((p) => p.text).join(' '), now, lang))
    const opening = firstLine(book.pages[0].text)
    const line = (text, letters) => el('figure', {}, el('figcaption', {}, text), el('p', {}, ...mixed(opening, lang, letters).nodes))
    arrive(panel('You finished the book',
      line('The first line when you started', new Set()),
      line('The same line now', now),
      el('p', { class: 'verdict' }, `${share}% of this book is now in Telugu script for you.`),
      el('div', { class: 'actions' },
        el('a', { class: 'action', href: '#/' }, 'See all books'),
        el('a', { class: 'quiet', href: `#/${book.id}/1` }, 'Read it again'))))
  }

  function choose({ heading, count, ask, options, answer, next, answered, long }) {
    const verdict = el('p', { class: 'verdict', role: 'status' })
    const buttons = options.map((text, i) => button(text, () => pick(i), ''))
    function pick(i) {
      verdict.append(...answered(i).filter(Boolean))
      buttons.forEach((b) => (b.disabled = true))
      buttons[answer].classList.add('right')
      if (i !== answer) buttons[i].classList.add('wrong')
      const on = button('Continue', next)
      margin.append(on)
      on.focus({ preventScroll: true })
      show(on)
    }
    const title = panel(heading, el('p', { class: 'note' }, count), ask,
      el('div', { class: long ? 'options long' : 'options' }, ...buttons), verdict)
    arrive(title)
  }
}
