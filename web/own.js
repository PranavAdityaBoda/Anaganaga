// Pages of a reader's own: photographed, read by Sarvam, and kept only in this browser.
import { el, picker } from './dom.js'
import { paginate, scriptOf, tokens, unwrap } from './engine.js'
import { LANGS } from './languages.js'
import { API, wake } from './speak.js'
import { get, put } from './store.js'

const LONG_SIDE = 3000 // pixels, enough to read small print
const PATIENCE = 120000

const shelf = async () => (await get('own')) ?? {}
export const ownBooks = async () => Object.values(await shelf())
const keep = async (book) => put('own', { ...(await shelf()), [book.id]: book })
export async function forget(book) {
  const { [book.id]: _, ...rest } = await shelf()
  return put('own', rest)
}

async function ask(path, options) {
  let reply
  try {
    reply = await fetch(`${API}/api/${path}`, { ...options, signal: AbortSignal.timeout(90000) })
  } catch {
    throw new Error('We couldn’t reach the server. Try again in a minute.')
  }
  const data = await reply.json().catch(() => ({}))
  if (!reply.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'That didn’t work. Try again.')
  return data
}

// English, meanings and a question for one page. Asked for once, then saved with the book.
const busy = new Map()
export function prepare(book, index) {
  const page = book.pages[index]
  if (!book.own || !page || page.meanings) return Promise.resolve()
  const key = `${book.id}:${index}`
  if (!busy.has(key)) {
    busy.set(key, ask('pages', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: page.text, lang: book.lang }),
    }).then(({ translation, meanings, question, checked }) => {
      Object.assign(page, { translation, meanings, question, checked })
      return keep(book)
    }).finally(() => busy.delete(key)))
  }
  return busy.get(key)
}

async function readPhoto(photo, lang) {
  const { job } = await ask(`photos?lang=${lang}`, { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: photo })
  for (const end = Date.now() + PATIENCE; Date.now() < end;) {
    await new Promise((done) => setTimeout(done, 2000))
    const { done, text } = await ask(`photos/${job}`)
    if (done) return text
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
  const file = el('input', { type: 'file', accept: 'image/*', hidden: true, onchange: () => file.files[0] && load(file.files[0]) })
  const status = el('div', { role: 'status' })
  const work = el('div', { class: 'own' })
  const say = (...message) => status.replaceChildren(...message.map((m) => el('p', {}, m)))
  const choose = (text, kind) => button(text, () => file.click(), kind)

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
    file.value = '' // so the same photo can be chosen again
    try {
      picture = await createImageBitmap(chosen)
    } catch {
      return say('This browser can’t open that photo. Try a JPEG or a PNG.')
    }
    turns = 0
    draw()
    say()
    work.replaceChildren(canvas, el('div', { class: 'actions' },
      button('Read this page', read),
      button('Turn the photo', () => {
        turns++
        draw()
      }, 'quiet'),
      choose('Choose another photo', 'quiet')))
  }

  async function read() {
    const buttons = [...work.querySelectorAll('button'), ...langs.node.querySelectorAll('button')]
    buttons.forEach((b) => (b.disabled = true))
    say('Reading your page. This can take a minute.')
    try {
      const photo = await new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.85))
      const text = await readPhoto(photo, lang)
      if (!work.isConnected) return
      const found = scriptOf(text)
      if (!found) throw new Error(`We couldn’t find any ${LANGS[lang].name} on that page. Try a sharper photo.`)
      if (found !== lang) langs.press((lang = found))
      check(text)
    } catch (error) {
      say(error.message)
    } finally {
      buttons.forEach((b) => (b.disabled = false))
    }
  }

  // Nobody else will proofread it, so the reader can fix the text before it goes on the shelf.
  function check(text) {
    const short = lang.slice(0, 2)
    const box = el('textarea', { id: 'own-text', lang: short, rows: 12, spellcheck: 'false' }, unwrap(text))
    const name = el('input', { id: 'own-name', type: 'text', maxlength: 60, value: 'My page' })
    langs.node.hidden = true
    say()
    const note = el('p', {}, 'Here’s what we read. Fix anything that looks wrong, and take out what isn’t part of the story.')
    work.replaceChildren(note,
      el('label', { for: 'own-text' }, 'The page'), box,
      el('label', { for: 'own-name' }, 'What should we call it?'), name,
      el('div', { class: 'actions' }, button('Start reading', async () => {
        const words = tokens(box.value, lang).filter((t) => t.isWord)
        if (!words.length) return say(`There’s no ${LANGS[lang].name} here to read.`)
        const book = {
          id: `own-${Date.now()}`, own: true, lang,
          title: words.slice(0, 3).map((t) => t.text).join(' '),
          english: name.value.trim() || 'My page',
          blurb: 'From your photo. It’s saved only in this browser.',
          pages: paginate(box.value, lang).map((t) => ({ text: t })),
        }
        await keep(book)
        add(book)
        go(book.id, 0)
      }), choose('Choose another photo', 'quiet')))
    box.focus({ preventScroll: true })
  }

  work.append(choose('Choose a photo'))
  root.replaceChildren(el('div', { class: 'guide' }, el('section', { class: 'band' },
    el('div', { class: 'intro' },
      el('h1', {}, 'Read a page of your own'),
      el('p', {}, 'Take a photo of a page from any book, magazine or letter. It opens like the stories here: English letters first, then the ones you know in the real script.'),
      el('p', { class: 'note' }, 'Your photo goes to Sarvam to be read, and so does the text, for its meanings. We don’t keep either. The page is saved only in this browser.')),
    el('div', {}, langs.node, file, work, status))))
}
