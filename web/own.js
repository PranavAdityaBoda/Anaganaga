// Pages of a reader's own, from a photo, a PDF, pasted text or their own English, kept only in this browser.
import { el, picker } from './dom.js'
import { describes, paginate, scriptOf, signText, tokens, unwrap } from './engine.js'
import { LANGS, ORDER } from './languages.js'
import { credit, SAMPLES } from './signs.js'
import { API, wake } from './speak.js'
import { drop, get, put } from './store.js'
import { mixed } from './story.js'

const LONG_SIDE = 3000 // pixels, enough to read small print
const PATIENCE = 180000
const PDF_MB = 10
const PASTE_MOST = 50000 // characters, about 150 pages here
const ENGLISH_MOST = 600
const PAGE_MOST = 1500 // characters the server takes for one page
// Languages where at least 4 of 5 real signs came back fully right. The others: Kannada 2 of 5, then about half of 8,
// Marathi 3 of 5, then about half of 8, Malayalam and Odia 2 of 5.
const SIGNS = ['te-IN', 'ta-IN', 'hi-IN', 'pa-IN', 'gu-IN', 'bn-IN']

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

export async function ask(path, options, patience = 90000) {
  let reply
  try {
    reply = await fetch(`${API}/api/${path}`, { ...options, signal: AbortSignal.timeout(patience) })
  } catch {
    throw new Error('We couldn’t reach the server. Try again in a minute.')
  }
  if (reply.ok && reply.headers.get('content-type') === 'audio/mpeg') return reply.blob()
  const data = await reply.json().catch(() => ({}))
  if (!reply.ok) throw Object.assign(new Error(typeof data.detail === 'string' ? data.detail : 'That didn’t work. Try again.'), { status: reply.status })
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
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: page.text, lang: book.lang, sign: Boolean(page.photo) }),
    }).then(async ({ translation, meanings, question, checked }) => {
      const ours = SAMPLES[page.sample]
      Object.assign(page, { translation: ours?.translation ?? translation, meanings: { ...meanings, ...ours?.meanings }, question, checked })
      if (book.id in await shelf()) await keep(book) // unless it was removed meanwhile
    }).finally(() => busy.delete(key)))
  }
  return busy.get(key)
}

// Send a photo or a PDF, then wait for its text.
async function readFile(path, type, file) {
  const { job, ...pages } = await ask(path, { method: 'POST', headers: { 'Content-Type': type }, body: file }, PATIENCE)
  let trouble
  for (const end = Date.now() + PATIENCE; Date.now() < end;) {
    await new Promise((done) => setTimeout(done, 2000))
    try {
      const { done, ...result } = await ask(`photos/${job}`, {}, 30000)
      if (done) return { ...result, ...pages }
      trouble = null
    } catch (error) {
      // A lost connection or a busy server passes, and the file is already being read. Other answers are final.
      if (error.status < 500 && error.status !== 429) throw error
      trouble = error
    }
  }
  throw trouble ?? new Error('This is taking too long. Try again in a few minutes.')
}

export function addPage(root, state, { add, go }) {
  let lang = state.lang ?? 'te-IN'
  let picture = null
  let turns = 0
  let sign = false // a photo of a sign, not of a page
  let cut = null // the part of the photo with the sign: left, top, width and height, from 0 to 1
  wake()

  const button = (text, onclick, kind = 'action') => el('button', { class: kind, type: 'button', onclick }, text)
  const langs = picker(ORDER, (to) => langs.press((lang = to)))
  langs.press(lang)
  const canvas = el('canvas', { role: 'img', 'aria-label': 'The photo' })
  const frame = el('div', { class: 'frame', hidden: true })
  const cutter = el('div', { class: 'cutter' }, canvas, frame)
  // Separate inputs, because a phone offers its camera only when photos are all that's asked for.
  const input = (accept, open) => {
    const node = el('input', { type: 'file', accept, hidden: true, onchange: () => {
      const [chosen] = node.files
      node.value = '' // so the same file can be chosen again
      if (chosen) open(chosen)
    } })
    return node
  }
  const photos = input('image/*', (chosen) => load(chosen, false))
  const signs = input('image/*', (chosen) => load(chosen, true))
  const pdfs = input('application/pdf,.pdf', openPdf)
  const status = el('div', { role: 'status' })
  const work = el('div', { class: 'own' })
  const say = (...message) => status.replaceChildren(...message.map((m) => el('p', {}, m)))
  const choices = (again, another = 'another', here) => [button(again ? `Choose ${another} photo` : 'Choose a photo', () => photos.click(), again ? 'quiet' : 'action'),
    button(again ? `Choose ${another} PDF` : 'Choose a PDF', () => pdfs.click(), again ? 'quiet' : 'action'),
    button(again ? `Choose ${another} sign` : 'Choose a photo of a sign', () => {
      if (!noSigns()) return signs.click()
      langs.node.hidden = false // to choose another language
      say(noSigns())
    }, again ? 'quiet' : 'action'),
    here !== paste && button('Paste text', paste, again ? 'quiet' : 'action'),
    here !== write && button('Type in English', write, again ? 'quiet' : 'action')].filter(Boolean)

  // Drawing the photo again turns it upright, makes it smaller and leaves out where it was taken.
  function draw() {
    const scale = Math.min(1, LONG_SIDE / Math.max(picture.width, picture.height))
    const [w, h] = [picture.width * scale, picture.height * scale].map(Math.round)
    ;[canvas.width, canvas.height] = turns % 2 ? [h, w] : [w, h]
    const pen = canvas.getContext('2d')
    pen.translate(canvas.width / 2, canvas.height / 2)
    pen.rotate((turns * Math.PI) / 2)
    pen.drawImage(picture, -w / 2, -h / 2, w, h)
    mark(null)
  }

  function mark(to) {
    cut = to
    frame.hidden = !cut
    if (cut) ['left', 'top', 'width', 'height'].forEach((side, i) => (frame.style[side] = `${cut[i] * 100}%`))
  }

  // Dragging on the photo draws a box around the sign. A tap takes the box away.
  function dragged(down) {
    if (!sign) return
    down.preventDefault()
    cutter.setPointerCapture(down.pointerId)
    const at = (e) => {
      const r = canvas.getBoundingClientRect()
      return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height].map((n) => Math.min(1, Math.max(0, n)))
    }
    const [x, y] = at(down)
    const move = (e) => {
      const [a, b] = at(e)
      const box = [Math.min(x, a), Math.min(y, b), Math.abs(a - x), Math.abs(b - y)]
      mark(box[2] > 0.03 && box[3] > 0.03 ? box : null)
    }
    mark(null)
    cutter.addEventListener('pointermove', move)
    cutter.addEventListener('lostpointercapture', () => cutter.removeEventListener('pointermove', move), { once: true })
  }
  cutter.addEventListener('pointerdown', dragged)

  // The sign on its own, `width` pixels wide. Sarvam reads documents, and with white around it,
  // like a printed page, more of the test signs came back right.
  function signOnly(width, margin) {
    const [x, y, w, h] = cut ?? [0, 0, 1, 1]
    const height = Math.round((width * h * canvas.height) / (w * canvas.width))
    const sheet = el('canvas', { width: width + 2 * margin, height: margin ? Math.max(2200, height + 2 * margin) : height })
    const pen = sheet.getContext('2d')
    pen.fillStyle = '#fff'
    pen.fillRect(0, 0, sheet.width, sheet.height)
    pen.drawImage(canvas, x * canvas.width, y * canvas.height, w * canvas.width, h * canvas.height, margin, margin, width, height)
    return sheet
  }
  const noSigns = () => !SIGNS.includes(lang) && `We read signs in Telugu, Tamil, Hindi, Punjabi, Gujarati and Bengali for now. In our tests, too many ${LANGS[lang].name} signs came back wrong. Photos of printed pages work in every language.`

  // For someone with no sign nearby. It is read by Sarvam like any other photo.
  async function trySample(to) {
    try {
      const reply = await fetch(`signs/${SAMPLES[to].file}`)
      if (!reply.ok) throw new Error()
      const photo = await reply.blob()
      langs.press((lang = to))
      await load(photo, true, to)
    } catch {
      say('The photo didn’t load. Check your connection, then try again.')
    }
  }

  // `sample` is the language of one of our sample signs.
  async function load(chosen, ofSign, sample) {
    try {
      picture = await createImageBitmap(chosen)
    } catch {
      return say('This browser can’t open that photo. Try a JPEG or a PNG.')
    }
    langs.node.hidden = false
    turns = 0
    sign = ofSign
    cutter.classList.toggle('sign', sign)
    draw()
    if (sample) mark(SAMPLES[sample].box)
    say()
    const how = sample ? 'We’ve drawn a box around the sign. Drag to draw your own, or read it as it is.' : 'Drag a box around the sign, as close as you can. It reads best with nothing else in the box.'
    work.replaceChildren(sign ? el('p', { tabindex: '-1' }, how) : '', cutter, sample ? credit(SAMPLES[sample]) : '', el('div', { class: 'actions' },
      button(sign ? 'Read this sign' : 'Read this page', () => {
        if (sample) langs.press((lang = sample)) // another may have been picked since
        if (sign && noSigns()) return say(noSigns())
        read(async () => {
          const photo = await new Promise((done) => (sign ? signOnly(1400, 150) : canvas).toBlob(done, 'image/jpeg', 0.85))
          return readFile(`photos?lang=${lang}`, 'image/jpeg', photo)
        }, sign ? { from: sample ? 'sample sign' : 'photo of a sign', name: sample ? 'A sample sign' : 'A sign I saw', sample, photo: signOnly(900, 0).toDataURL('image/jpeg', 0.8) } : { from: 'photo', name: 'My page' })
      }),
      button('Turn the photo', () => {
        turns++
        draw()
      }, 'quiet'),
      ...choices(true)))
  }

  function openPdf(chosen) {
    if (chosen.size > PDF_MB * 1e6) return say(`That PDF is over ${PDF_MB} MB. Try a smaller one.`)
    const first = el('input', { id: 'own-first', type: 'number', min: 1, value: 1, inputmode: 'numeric' })
    langs.node.hidden = false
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

  // Text needs no reading by Sarvam, so it goes straight to the shelf.
  function paste() {
    const box = el('textarea', { id: 'own-text', rows: 10, spellcheck: 'false' })
    const name = el('input', { id: 'own-name', type: 'text', maxlength: 60, value: 'My page' })
    langs.node.hidden = false
    say()
    work.replaceChildren(el('label', { for: 'own-text' }, 'Paste your text here'), box,
      el('label', { for: 'own-name' }, 'What should we call it?'), name,
      el('div', { class: 'actions' }, button('Start reading', () => {
        if (!box.value.trim()) return say('Paste some text first.')
        if (box.value.length > PASTE_MOST) return say(`That’s too long. Paste up to ${PASTE_MOST.toLocaleString('en-IN')} characters at a time.`)
        const found = scriptOf(box.value, lang)
        if (!found) return say('We couldn’t find any text in our ten languages there. Paste it in its own script. To start from English, choose “Type in English”.')
        langs.press((lang = found))
        return shelve(box.value, name.value, { from: 'pasted text' })
      }), ...choices(true, 'a', paste)))
    box.focus()
  }

  // For someone with nothing to paste: their own English, in the language chosen above.
  function write() {
    const box = el('textarea', { id: 'own-text', rows: 4, maxlength: ENGLISH_MOST })
    const who = el('select', { id: 'own-who' }, el('option', { value: 'Female' }, 'A woman'), el('option', { value: 'Male' }, 'A man'))
    const make = button('Turn it into a page', async () => {
      const text = box.value.trim()
      if (!text) return say('Type something first.')
      const buttons = [...work.querySelectorAll('button'), ...langs.node.querySelectorAll('button')]
      buttons.forEach((b) => (b.disabled = true))
      say(`Putting it into ${LANGS[lang].name}.`)
      try {
        const made = await ask('translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, lang, speaker: who.value }) })
        buttons.forEach((b) => (b.disabled = false)) // the shelf may turn the text down
        if (work.isConnected) await shelve(made.text, text.length > 60 ? `${text.slice(0, 59).replace(/\s+\S*$/, '')}…` : text, { from: 'own English, translated by Sarvam', english: true })
      } catch (error) {
        say(error.message)
        buttons.forEach((b) => (b.disabled = false))
      }
    })
    langs.node.hidden = false
    say()
    work.replaceChildren(el('label', { for: 'own-text' }, 'Type in English'), box,
      el('p', { class: 'note' }, 'A message to your mother, a family joke, anything. Sarvam puts it into the language you picked above, and it can sound a little formal.'),
      el('label', { for: 'own-who' }, 'Who is speaking? Some languages change the words.'), who,
      el('div', { class: 'actions' }, make, ...choices(true, 'a', write)))
    box.focus()
  }

  async function read(send, about) {
    const buttons = [...work.querySelectorAll('button'), ...langs.node.querySelectorAll('button')]
    buttons.forEach((b) => (b.disabled = true))
    say(about.from === 'PDF' ? 'Reading your pages. This can take a few minutes.' : `Reading your ${about.photo ? 'sign' : 'page'}. This can take a minute.`)
    try {
      const result = await send()
      if (!work.isConnected) return
      const found = scriptOf(result.text, lang)
      if (about.photo) {
        const words = found && signText(result.text, found)
        // Its quotes from the sign can be wrong, so they aren't offered as the sign's words.
        if (!words && result.text.split('\n').some((l) => describes(l.trim()))) throw new Error('Sarvam described this sign instead of reading it. Try another photo.')
        if (!words) throw new Error(`We couldn’t find any ${LANGS[lang].name} there. Draw the box closer around the sign, or try a sharper photo.`)
        result.text = words
      }
      if (!found) throw new Error(`We couldn’t find any ${LANGS[lang].name} there. Try ${about.from === 'PDF' ? 'other pages' : 'another photo'}.`)
      if (found !== lang) {
        langs.press((lang = found))
        about = { ...about, switched: true }
      }
      if (about.photo && noSigns()) throw new Error(noSigns())
      check(result, about)
    } catch (error) {
      say(error.message)
    } finally {
      buttons.forEach((b) => (b.disabled = false))
    }
  }

  // Nobody else will proofread it, so the reader can fix the text before it goes on the shelf.
  function check({ text, partial, first, last, of }, about) {
    const read = lang // the picker can come back for the next photo, but this text stays in its own language
    const short = read.slice(0, 2)
    const box = el('textarea', { id: 'own-text', lang: short, rows: about.photo ? 4 : 12, spellcheck: 'false' }, about.photo ? text : unwrap(text))
    const name = el('input', { id: 'own-name', type: 'text', maxlength: 60, value: about.name })
    langs.node.hidden = true
    say()
    const part = of > 1 ? ` from page${last > first ? 's' : ''} ${first}${last > first ? ` to ${last}` : ''} of ${of}` : ''
    const note = el('p', { tabindex: '-1' }, `Here’s what we read${part}. ${about.switched ? `It’s in ${LANGS[lang].name}, so we’ve switched to that. ` : ''}${partial ? 'Some pages couldn’t be read, so they’re missing. ' : ''}${about.photo ? 'If a word sounds wrong, the photo may have been misread. Take out any line you don’t need.' : 'Fix anything that looks wrong, and take out what isn’t part of the story.'}`)
    // Someone who can't read the script can still tell from the sound that a word is wrong.
    const sounds = about.photo ? el('p', { class: 'story' }) : null
    const spell = () => sounds?.replaceChildren(...mixed(box.value, read, new Set()).nodes)
    box.addEventListener('input', spell)
    spell()
    work.replaceChildren(...[note, about.photo ? el('img', { src: about.photo, alt: 'The photo of the sign' }) : null, about.sample ? credit(SAMPLES[about.sample]) : null, sounds].filter(Boolean),
      el('label', { for: 'own-text' }, about.photo ? 'The sign' : part ? 'The pages' : 'The page'), box,
      el('label', { for: 'own-name' }, 'What should we call it?'), name,
      el('div', { class: 'actions' }, button('Start reading', () => {
        langs.press((lang = read))
        return shelve(box.value, name.value, about)
      }), ...choices(true)))
    note.focus({ preventScroll: true })
    note.scrollIntoView({ block: 'start' }) // the page may be scrolled down to the button
  }

  async function shelve(text, name, about) {
    const words = tokens(text, lang).filter((t) => t.isWord)
    if (!words.length) return say(`There’s no ${LANGS[lang].name} here to read.`)
    const pages = paginate(text, lang)
    // Pages are split by words in the script, so a lot of English makes one too long for the server.
    if (pages.some((p) => p.length > PAGE_MOST)) return say(`There’s too much here that isn’t ${LANGS[lang].name}. Take those parts out, then try again.`)
    work.querySelectorAll('button').forEach((b) => (b.disabled = true)) // a second press would add it twice
    const book = {
      id: `own-${Date.now()}`, own: true, lang, ...(about.english && { translated: true }),
      title: words.slice(0, 3).map((t) => t.text).join(' '),
      english: name.trim() || 'My page',
      blurb: `From your ${about.from}. It’s saved only in this browser.`,
      pages: pages.map((t, i) => (about.photo && !i ? { text: t, photo: about.photo, sample: about.sample } : { text: t })),
    }
    await keep(book)
    add(book)
    go(book.id, 0)
  }

  work.append(el('div', { class: 'actions' }, ...choices()),
    el('p', { class: 'note' }, 'Signs work in Telugu, Tamil, Hindi, Punjabi, Gujarati and Bengali for now. No sign nearby? Try one of these.'),
    el('div', { class: 'samples' }, ...Object.entries(SAMPLES).map(([of, { file }]) => el('button', { type: 'button', onclick: () => trySample(of) },
      el('img', { src: `signs/${file}`, alt: '' }), `${LANGS[of].name} sign`))))
  root.replaceChildren(el('div', { class: 'guide' }, el('section', { class: 'band' },
    el('div', { class: 'intro' },
      el('h1', {}, 'Read a page or a sign of your own'),
      el('p', {}, 'Add a page or a street sign, paste some text, or type something in English. It opens like the stories here, in the letters you know.'),
      el('p', { class: 'note' }, 'Sarvam keeps photos and PDFs for 45 days by default. It also gets the text of each page you open, so don’t add anything private. We don’t save your files or pages. ', el('a', { href: '#/privacy' }, 'What happens to your files'))),
    el('div', {}, langs.node, photos, pdfs, signs, work, status))))
}
