// Pages of a reader's own, from a photo or a PDF: read by Sarvam, and kept only in this browser.
import { el, picker } from './dom.js'
import { paginate, scriptOf, tokens, unwrap } from './engine.js'
import { LANGS } from './languages.js'
import { API, wake } from './speak.js'
import { drop, get, put } from './store.js'

const LONG_SIDE = 3000 // pixels, enough to read small print
const PATIENCE = 180000
const PDF_MB = 20

const busy = new Map() // requests on their way, so that none is sent twice
const shelf = async () => (await get('own')) ?? {}
export const ownBooks = async () => Object.values(await shelf())
const keep = async (book) => put('own', { ...(await shelf()), [book.id]: book })
export async function forget(book) {
  const { [book.id]: _, ...rest } = await shelf()
  await put('own', rest)
  const texts = book.pages.flatMap((p) => [p.text, ...tokens(p.text, book.lang).filter((t) => t.isWord).map((t) => t.text)])
  const keys = [...new Set(texts)].map((t) => clipKey(t, book.lang))
  await drop(keys)
  // A sound still on its way would be saved after this, so it goes too.
  for (const key of keys) busy.get(key)?.then(() => drop([key]), () => {})
}

async function ask(path, options, patience = 90000) {
  let reply
  try {
    reply = await fetch(`${API}/api/${path}`, { ...options, signal: AbortSignal.timeout(patience) })
  } catch {
    throw new Error('We couldn’t reach the server. Try again in a minute.')
  }
  if (reply.ok && reply.headers.get('content-type') === 'audio/mpeg') return reply.blob()
  const data = await reply.json().catch(() => ({}))
  if (!reply.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'That didn’t work. Try again.')
  return data
}

// The sound of a word, or of a whole page with the time each word starts. Made once, then saved.
const clipKey = (text, lang) => `clip:${lang}:${text}`
async function clip(path, text, lang) {
  const key = clipKey(text, lang)
  const saved = await get(key)
  if (saved) return saved
  if (!busy.has(key)) {
    const making = ask(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, lang }) })
      .then(async (made) => {
        const done = made instanceof Blob ? { audio: made }
          : { audio: new Blob([Uint8Array.from(atob(made.audio), (c) => c.charCodeAt(0))], { type: 'audio/mpeg' }), starts: made.starts }
        await put(key, done)
        return done
      })
    busy.set(key, making.finally(() => busy.delete(key)))
  }
  return busy.get(key)
}
export const wordSound = (text, lang) => clip('say', text, lang)
export const pageSound = (text, lang) => clip('read', text, lang)

// English, meanings and a question for one page. Asked for once, then saved with the book.
export function prepare(book, index) {
  const page = book.pages[index]
  if (!book.own || !page || page.meanings) return Promise.resolve()
  const key = `${book.id}:${index}`
  if (!busy.has(key)) {
    busy.set(key, ask('pages', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: page.text, lang: book.lang }),
    }).then(async ({ translation, meanings, question, checked }) => {
      Object.assign(page, { translation, meanings, question, checked })
      if (book.id in await shelf()) await keep(book) // unless it was removed meanwhile
    }).finally(() => busy.delete(key)))
  }
  return busy.get(key)
}

// Send a photo or a PDF, then wait for its text.
async function readFile(path, type, file) {
  const { job, ...pages } = await ask(path, { method: 'POST', headers: { 'Content-Type': type }, body: file }, PATIENCE)
  for (const end = Date.now() + PATIENCE; Date.now() < end;) {
    await new Promise((done) => setTimeout(done, 2000))
    const { done, ...result } = await ask(`photos/${job}`)
    if (done) return { ...result, ...pages }
  }
  throw new Error('This is taking too long. Try again in a few minutes.')
}

export function addPage(root, state, { add, go }) {
  let lang = state.lang ?? 'te-IN'
  let picture = null
  let turns = 0
  wake()

  const button = (text, onclick, kind = 'action') => el('button', { class: kind, type: 'button', onclick }, text)
  const langs = picker(Object.keys(LANGS), (to) => langs.press((lang = to)))
  langs.press(lang)
  const canvas = el('canvas', { role: 'img', 'aria-label': 'Your photo' })
  // Two inputs, because a phone offers its camera only when photos are all that's asked for.
  const input = (accept, open) => {
    const node = el('input', { type: 'file', accept, hidden: true, onchange: () => {
      const [chosen] = node.files
      node.value = '' // so the same file can be chosen again
      if (chosen) open(chosen)
    } })
    return node
  }
  const photos = input('image/*', load)
  const pdfs = input('application/pdf,.pdf', openPdf)
  const status = el('div', { role: 'status' })
  const work = el('div', { class: 'own' })
  const say = (...message) => status.replaceChildren(...message.map((m) => el('p', {}, m)))
  const choices = (again) => [button(again ? 'Choose another photo' : 'Choose a photo', () => photos.click(), again ? 'quiet' : 'action'),
    button(again ? 'Choose another PDF' : 'Choose a PDF', () => pdfs.click(), again ? 'quiet' : 'action')]

  // Drawing the photo again turns it upright, makes it smaller and leaves out where it was taken.
  function draw() {
    const scale = Math.min(1, LONG_SIDE / Math.max(picture.width, picture.height))
    const [w, h] = [picture.width * scale, picture.height * scale].map(Math.round)
    ;[canvas.width, canvas.height] = turns % 2 ? [h, w] : [w, h]
    const pen = canvas.getContext('2d')
    pen.translate(canvas.width / 2, canvas.height / 2)
    pen.rotate((turns * Math.PI) / 2)
    pen.drawImage(picture, -w / 2, -h / 2, w, h)
  }

  async function load(chosen) {
    try {
      picture = await createImageBitmap(chosen)
    } catch {
      return say('This browser can’t open that photo. Try a JPEG or a PNG.')
    }
    turns = 0
    draw()
    say()
    work.replaceChildren(canvas, el('div', { class: 'actions' },
      button('Read this page', () => read(async () => {
        const photo = await new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.85))
        return readFile(`photos?lang=${lang}`, 'image/jpeg', photo)
      }, { from: 'photo', name: 'My page' })),
      button('Turn the photo', () => {
        turns++
        draw()
      }, 'quiet'),
      ...choices(true)))
  }

  function openPdf(chosen) {
    if (chosen.size > PDF_MB * 1e6) return say(`That PDF is over ${PDF_MB} MB. Try a smaller one.`)
    const first = el('input', { id: 'own-first', type: 'number', min: 1, value: 1, inputmode: 'numeric' })
    say()
    work.replaceChildren(el('p', {}, el('b', {}, chosen.name)),
      el('label', { for: 'own-first' }, 'Start from which page of the PDF?'), first,
      el('p', { class: 'note' }, 'We read up to 10 pages at a time. You can come back for the next ones.'),
      el('div', { class: 'actions' },
        button('Read these pages', () => read(
          () => readFile(`pdfs?lang=${lang}&first=${Math.max(1, Math.floor(first.value) || 1)}`, 'application/pdf', chosen),
          { from: 'PDF', name: chosen.name.replace(/\.pdf$/i, '').slice(0, 60) })),
        ...choices(true)))
  }

  async function read(send, about) {
    const buttons = [...work.querySelectorAll('button'), ...langs.node.querySelectorAll('button')]
    buttons.forEach((b) => (b.disabled = true))
    say(about.from === 'PDF' ? 'Reading your pages. This can take a few minutes.' : 'Reading your page. This can take a minute.')
    try {
      const result = await send()
      if (!work.isConnected) return
      const found = scriptOf(result.text)
      if (!found) throw new Error(`We couldn’t find any ${LANGS[lang].name} there. Try ${about.from === 'PDF' ? 'other pages' : 'a sharper photo'}.`)
      if (found !== lang) langs.press((lang = found))
      check(result, about)
    } catch (error) {
      say(error.message)
    } finally {
      buttons.forEach((b) => (b.disabled = false))
    }
  }

  // Nobody else will proofread it, so the reader can fix the text before it goes on the shelf.
  function check({ text, partial, first, last, of }, about) {
    const short = lang.slice(0, 2)
    const box = el('textarea', { id: 'own-text', lang: short, rows: 12, spellcheck: 'false' }, unwrap(text))
    const name = el('input', { id: 'own-name', type: 'text', maxlength: 60, value: about.name })
    langs.node.hidden = true
    say()
    const part = of > 1 ? ` from page${last > first ? 's' : ''} ${first}${last > first ? ` to ${last}` : ''} of ${of}` : ''
    const note = el('p', { tabindex: '-1' }, `Here’s what we read${part}. ${partial ? 'Some pages couldn’t be read, so they’re missing. ' : ''}Fix anything that looks wrong, and take out what isn’t part of the story.`)
    work.replaceChildren(note,
      el('label', { for: 'own-text' }, part ? 'The pages' : 'The page'), box,
      el('label', { for: 'own-name' }, 'What should we call it?'), name,
      el('div', { class: 'actions' }, button('Start reading', async () => {
        const words = tokens(box.value, lang).filter((t) => t.isWord)
        if (!words.length) return say(`There’s no ${LANGS[lang].name} here to read.`)
        const book = {
          id: `own-${Date.now()}`, own: true, lang,
          title: words.slice(0, 3).map((t) => t.text).join(' '),
          english: name.value.trim() || 'My page',
          blurb: `From your ${about.from}. It’s saved only in this browser.`,
          pages: paginate(box.value, lang).map((t) => ({ text: t })),
        }
        await keep(book)
        add(book)
        go(book.id, 0)
      }), ...choices(true)))
    note.focus({ preventScroll: true })
    note.scrollIntoView({ block: 'start' }) // the page may be scrolled down to the button
  }

  work.append(el('div', { class: 'actions' }, ...choices()))
  root.replaceChildren(el('div', { class: 'guide' }, el('section', { class: 'band' },
    el('div', { class: 'intro' },
      el('h1', {}, 'Read a page of your own'),
      el('p', {}, 'Take a photo of a page from any book, magazine or letter, or add a PDF. It opens like the stories here: English letters first, then the ones you know in the real script.'),
      el('p', { class: 'note' }, 'Your photo or PDF goes to Sarvam to be read, and so does the text, for its meanings and its sound. We don’t keep any of it, but Sarvam keeps photos and PDFs, and the text in them, for 45 days by default, so don’t send anything private. What you read is saved only in this browser.')),
    el('div', {}, langs.node, photos, pdfs, work, status))))
}
