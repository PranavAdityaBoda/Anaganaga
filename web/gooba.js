// Gooba, the owl in the corner. Its ready answers are written here. A typed question goes to the server.
import { el } from './dom.js'
import { aboutLetters, romanise } from './engine.js'
import { wait } from './ink.js'
import { LANGS } from './languages.js'
import { ask } from './own.js'
import { shownSigns } from './progress.js'

const QUIET = 30_000 // then it goes back to sleep
const FIRST = 'Start here' // the level of each language's first book

const eye = (side, x) => `<g class="${side}"><circle cx="${x}" cy="50" r="14.5" fill="#ffbf80"/><g class="pupils"><circle cx="${x}" cy="50" r="10.5" fill="#2a1230"/><circle cx="${x + 3.5}" cy="46" r="3.4" fill="#fff"/><circle cx="${x - 3.5}" cy="54" r="1.6" fill="#fff"/></g></g>`
const DRAWING = `<svg class="owl" data-mood="asleep" viewBox="0 0 120 120" aria-hidden="true">
<path d="M43 108q-1 7-6 7M47 108v8M51 108q1 7 6 7M69 108q-1 7-6 7M73 108v8M77 108q1 7 6 7" fill="none" stroke="#b4124f" stroke-width="3.6" stroke-linecap="round"/>
<g class="body"><path d="M60 54c26 0 37 16 37 32 0 17-16 25-37 25S23 103 23 86c0-16 11-32 37-32z" fill="#ff8a3c"/>
<path d="M60 72c17 0 24 8 24 19s-10 17-24 17-24-6-24-17 7-19 24-19z" fill="#fff0e1"/>
<path d="M47 90l3.5 3.5 3.5-3.5M66 90l3.5 3.5 3.5-3.5M56.5 98l3.5 3.5 3.5-3.5" fill="none" stroke="#ff8a3c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
<path class="wing-l" d="M25 72c-10 8-11 25 0 33 8-5 11-20 0-33z" fill="#b4124f"/><path class="wing-r" d="M95 72c10 8 11 25 0 33-8-5-11-20 0-33z" fill="#b4124f"/></g>
<g class="head"><path d="M60 12c-1-4-5-7-9-7 1 3 2 5 4 7-24 1-39 17-39 38 0 20 18 32 44 32s44-12 44-32c0-21-15-37-39-38 3-1 5-3 6-6-5-1-9 2-11 6z" fill="#ff8a3c"/>
<g fill="#fff0e1"><circle cx="60" cy="21" r="2.3"/><circle cx="48" cy="20" r="1.9"/><circle cx="72" cy="20" r="1.9"/><circle cx="37" cy="25" r="1.7"/><circle cx="83" cy="25" r="1.7"/></g>
<path d="M60 44c-3-9-11-13-20-12-11 1-19 9-19 20 0 12 9 21 21 21 9 0 15-4 18-10 3 6 9 10 18 10 12 0 21-9 21-21 0-11-8-19-19-20-9-1-17 3-20 12z" fill="#fff0e1"/>
<g class="eyes">${eye('left', 42)}${eye('right', 78)}</g>
<g class="lids" fill="none" stroke="#2a1230" stroke-width="3.6" stroke-linecap="round"><path d="M32 51q10 8 20 0"/><path d="M68 51q10 8 20 0"/></g>
<path class="beak-open" d="M55 64q5 10 10 0z" fill="#2a1230"/><path d="M60 56c4 0 6.5 3 5.5 5.5-1 3-3.5 5.5-5.5 7-2-1.5-4.5-4-5.5-7C53.5 59 56 56 60 56z" fill="#b4124f"/></g>
<text class="z" x="100" y="24" font-size="20" font-weight="700" fill="#b4124f">z</text></svg>`

const HOW = 'A story starts in English letters. Each page teaches up to four letters, and those then appear in the real script. Tap any word to see what it means.'

// While a test is open the owl gives a hint, and takes no typed questions.
const HINTS = {
  '.margin .ask': 'Say each answer out loud, slowly. Then look at the letter’s marks: they change how it ends. A wrong guess is fine, because you’ll meet the letter again.',
  '.margin > .question:not(.verdict ~ .question)': 'Think back to what happened in the story. If you miss it, you’ll see the line that has the answer.',
  '.margin .scene': 'Sound out one letter at a time, from left to right. Then say them together, faster. It’s a word you already know.',
  '.margin .clock': 'Say what happened in two or three sentences, as you’d tell a friend. It isn’t scored.',
}

export function gooba(state, save) {
  const bubble = el('div', { class: 'bubble', role: 'group', 'aria-label': 'Gooba says', hidden: true })
  const face = el('button', { type: 'button', 'aria-label': 'Gooba, the helper owl', 'aria-expanded': 'false', onclick: () => (bubble.hidden ? wake() : sleep()) })
  face.innerHTML = DRAWING
  const owl = face.firstChild
  const node = el('aside', { class: 'gooba', 'aria-label': 'Help' }, face, bubble)
  document.body.append(node)

  let book, page, last, turn = 0, dozing, greeting
  const mood = (now) => (owl.dataset.mood = now)
  const stir = () => {
    clearTimeout(dozing)
    dozing = setTimeout(() => (node.querySelector('input')?.value || owl.dataset.mood === 'thinking' ? stir() : sleep()), QUIET)
  }
  for (const event of ['pointerdown', 'keydown', 'input']) node.addEventListener(event, () => !bubble.hidden && stir())

  function sleep() {
    turn++
    clearTimeout(dozing)
    if (bubble.contains(document.activeElement)) face.focus({ preventScroll: true })
    bubble.hidden = true
    face.setAttribute('aria-expanded', 'false')
    mood('asleep')
  }
  // `focus` is for a press. A bubble that opens by itself leaves the reader where they are.
  function say(now, focus, ...content) {
    const text = el('p', { role: 'status', tabindex: '-1' })
    bubble.hidden = false
    bubble.replaceChildren(text, ...content.slice(1).filter(Boolean))
    text.append(content[0]) // after it is on the page, so a screen reader reads it out
    face.setAttribute('aria-expanded', 'true')
    mood(now)
    if (focus) text.focus({ preventScroll: true })
    stir()
  }
  const pick = (text, onclick) => el('button', { class: 'pick', type: 'button', onclick }, text)
  const link = (text, href) => el('a', { class: 'pick', href, onclick: sleep }, text)
  const back = () => pick('Ask something else', menu)
  const reply = async (text, ...more) => {
    say('answering', true, text, ...more, back())
    const mine = ++turn
    await wait(Math.min(4000, text.length * 25))
    if (mine === turn) mood('awake')
  }

  const known = () => (book ? shownSigns(state.stats, book.lang).size : 0)
  const starter = (lang) => link('Open it', `#/${lang.slice(0, 2)}-sample/1`)
  const first = () => {
    const lang = book?.lang ?? state.lang
    return lang
      ? reply(`Start with “Grandmother’s letter” in ${LANGS[lang].name}. It has 5 short pages, and it’s made for beginners.`, book?.level === FIRST ? null : starter(lang))
      : reply('Pick your language under Stories, then open the one marked “Start here”. It has 5 short pages.', link('Go to the stories', '#stories'))
  }
  const here = () => {
    const step = document.querySelector('.bar .action')?.textContent
    return reply(`Read the page first. Tap any word for its meaning.${step ? ` When you’re ready, press “${step}”.` : ''}`)
  }

  const testing = () => Object.keys(HINTS).find((spot) => document.querySelector(spot))
  function menu() {
    const hint = testing()
    if (hint) return say('listening', true, HINTS[hint])
    const input = el('input', { type: 'text', maxlength: 200, 'aria-label': 'Ask your own question', placeholder: 'Ask your own', autocomplete: 'off', enterkeyhint: 'send' })
    const send = () => input.value.trim() && question(input.value.trim())
    input.addEventListener('keydown', (e) => e.key === 'Enter' && send())
    const own = location.hash.startsWith('#/add')
    const sent = ['Your question', last && 'your last one with its answer', page && 'this page'].filter(Boolean)
    say('listening', true, 'What would you like to know?',
      page ? pick('What do I do on this page?', here) : null,
      pick('What should I read first?', first),
      pick('How does the app work?', () => reply(HOW)),
      page || own ? null : pick('Can I read my own page?', () => reply('Yes. Add a photo or a PDF, paste some text, or type something in English, and it becomes a page you can learn from.', link('Add a page', '#/add'))),
      el('div', { class: 'askbox' }, input, el('button', { type: 'button', onclick: send }, 'Ask')),
      el('small', {}, `${new Intl.ListFormat('en-GB').format(sent)} ${sent.length > 1 ? 'go' : 'goes'} to Sarvam. We don’t save ${sent.length > 1 ? 'them' : 'it'}.`))
  }

  async function question(text) {
    if (testing()) return menu() // a test opened while the question box was up
    const known = /\bmean/i.test(text) && Object.keys(page?.meanings ?? {}).some((w) => text.includes(w)) ? null : aboutLetters(text, book?.lang ?? state.lang)
    if (known) {
      last = { asked_before: text, answered_before: known.slice(0, 1000) }
      return reply(known)
    }
    say('thinking', true, 'Let me think.')
    const mine = ++turn
    const slow = setTimeout(() => mine === turn && say('thinking', false, 'The server is waking up. This can take a minute.'), 6000)
    // A reader sees “akki”, not ಅಕ್ಕಿ, so each word goes with its English letters too.
    const meanings = Object.fromEntries(Object.entries(page?.meanings ?? {}).slice(0, 300)
      .map(([word, meaning]) => [`${word} (${romanise(word, book.lang).join('')})`, meaning]))
    const about = page ? { title: book.english, text: page.text.slice(0, 1500), translation: (page.translation ?? '').slice(0, 3000), meanings } : {}
    try {
      const { answer } = await ask('ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: text, ...about, ...last }) })
      if (mine !== turn) return // they’ve moved on, perhaps to another book
      last = { asked_before: text, answered_before: answer.slice(0, 1000) }
      reply(answer)
    } catch (error) {
      if (mine === turn) reply(error.message)
    } finally {
      clearTimeout(slow)
    }
  }

  function wake() {
    menu()
    mood('waking')
    const mine = ++turn
    wait(1400).then(() => mine === turn && !bubble.hidden && mood('listening'))
  }

  // Once, on a first visit, and once for someone who starts with a harder book.
  function offer() {
    if (!bubble.hidden) return
    if (book && !book.own && book.level !== FIRST && !known() && !state.tipped) {
      state.tipped = state.met = true
      save()
      return say('awake', false, `New to ${LANGS[book.lang].name} letters? “Grandmother’s letter” is shorter and easier to start with.`,
        el('div', { class: 'two' }, link('Open it', `#/${book.lang.slice(0, 2)}-sample/1`), pick('I’ll stay here', sleep)))
    }
    if (state.met || state.last && !book) return
    state.met = true
    save()
    say('awake', false, 'New here? Want a hand?',
      el('div', { class: 'two' }, pick('Show me how', () => reply(HOW, book ? null : link('Go to the stories', '#stories'))), pick('No thanks', sleep)))
  }

  node.addEventListener('keydown', (e) => e.key === 'Escape' && !bubble.hidden && sleep())
  document.addEventListener('right', async () => {
    const before = owl.dataset.mood
    mood('happy')
    await wait(1100)
    if (owl.dataset.mood === 'happy') mood(before === 'happy' ? 'asleep' : before)
  })

  // Called each time another page opens.
  return (nowBook, nowPage) => {
    // The first call comes when the books have loaded. Someone may already be asking something.
    if (page !== undefined || nowPage) {
      if (!bubble.hidden) sleep()
      turn++
    }
    book = nowBook
    page = nowPage
    last = undefined
    clearTimeout(greeting)
    greeting = setTimeout(offer, 2500)
  }
}
