import { el } from './dom.js'
import { gooba } from './gooba.js'
import { guide } from './guide.js'
import { updateHeader } from './header.js'
import { home } from './home.js'
import { still } from './ink.js'
import { LANGS } from './languages.js'
import { namePage, privacyPage, written } from './name.js'
import { addPage, forget, ownBooks } from './own.js'
import { openBook } from './reader.js'
import { absorb, shownSigns } from './progress.js'
import { canSave, get, put } from './store.js'

const root = document.querySelector('#app')
const load = (path) => fetch(path).then((r) => (r.ok ? r.json() : Promise.reject(new Error(path))))

const saved = await get('state').catch(() => undefined)
const state = { stats: {}, days: [], pages: [], recall: {}, books: {}, ...saved }
// Someone who has read before gets a link to their page in place of these.
if (state.last) document.querySelector('.hero-text .actions')?.remove()
// Other open tabs take in every change, so the last one to save doesn’t undo the rest.
const tabs = new BroadcastChannel('anaganaga')
tabs.onmessage = ({ data }) => absorb(state, data)
const save = () => {
  tabs.postMessage(state)
  return put('state', structuredClone(state))
}
const go = (id, page) => (location.hash = `#/${id}/${page + 1}`)
const saves = await canSave()
const title = document.title
let books = []
const owl = gooba(state, save)

// Pointing at the name plays it through the scripts again.
const brand = document.querySelector('.site .brand')
const turns = brand.querySelector('.names').getAnimations({ subtree: true })
brand.addEventListener('pointerenter', () => turns.forEach((a) => {
  a.currentTime = 1200
  a.play()
}))

async function remove(book) {
  await forget(book)
  books = books.filter((b) => b !== book)
  delete state.books[book.id]
  save()
  if (!root.querySelector('.hero')) return // they’ve left the home page meanwhile
  const top = scrollY
  drawHome()
  scrollTo(0, top)
  root.focus({ preventScroll: true })
}

const drawHome = () => home(root, books, state, { save, saves, remove, today: new Date().toLocaleDateString('en-CA') })

function route() {
  const [, id, page] = location.hash.split('/')
  const book = books.find((b) => b.id === id)
  const place = state.books[id]
  const test = (page === 'signs' && book?.scenes?.length) || (page === 'letters' && shownSigns(state.stats, book?.lang ?? 'te-IN').size) ? page : null
  const index = test ? place?.page ?? 0 : Number(page) - 1
  if (book && !book.pages[index]) return location.replace(`#/${id}/${book.pages[place?.page] ? place.page + 1 : 1}`)

  document.body.classList.toggle('reading', !!book)
  owl(book, book && !test ? book.pages[index] : null)
  if (book) {
    scrollTo(0, 0)
    document.title = `${test ? 'Practice' : `${book.english}, page ${index + 1}`} | Anaganaga`
    openBook(root, book, index, state, { save, go, test })
    return root.focus({ preventScroll: true })
  }
  const [heading, draw] = {
    __proto__: null, // so an odd address such as #/constructor finds nothing
    guide: LANGS[page]?.notes && [`${LANGS[page].name} letters`, () => guide(root, page, state, books)],
    add: ['Read a page or a sign of your own', () => addPage(root, state, { add: (book) => books.push(book), go })],
    name: ['About', () => namePage(root, '#stories')],
    privacy: ['Privacy and terms', () => privacyPage(root)],
  }[id] || []
  if (heading) {
    scrollTo(0, 0)
    document.title = `${heading} | Anaganaga`
    draw()
    updateHeader()
    return root.focus({ preventScroll: true })
  }
  // "#stories" is a place on the home page, "#/te-sample/1" is a page of a book.
  const section = /^#\w+$/.test(location.hash) && location.hash
  document.title = title
  if (!section || !root.querySelector('.hero')) drawHome()
  if (section) document.getElementById(section.slice(1))?.scrollIntoView()
  else {
    scrollTo(0, 0)
    root.focus({ preventScroll: true })
  }
  updateHeader()
}

// Moving between home and a page, or page to page, is a short transition. Links within home just scroll.
function turn() {
  const within = /^#\w+$/.test(location.hash) && root.querySelector('.hero')
  if (within || still() || !document.startViewTransition) return route()
  // A quick second move cancels the first transition, which is fine: the page itself still changes.
  document.startViewTransition(route).ready.catch(() => {})
}

const shelves = async () => Promise.all((await load('books/index.json')).map((id) => load(`books/${id}/book.json`)))
try {
  books = await shelves()
  // After ours, so the first book of a language is always a story. The stories open even if the browser can't read these.
  books.push(...await ownBooks().catch(() => []))
} catch {
  root.replaceChildren(el('div', { class: 'failed' },
    el('p', {}, 'The books didn’t load. Check your connection, then try again.'),
    el('button', { class: 'action', type: 'button', onclick: () => location.reload() }, 'Load the books again')))
  setInterval(() => shelves().then(() => location.reload(), () => {}), 10_000)
}
if (books.length) {
  addEventListener('hashchange', turn)
  route()
  document.querySelector('.farewell').prepend(written('కథ కంచికి, మనం ఇంటికి.', { class: 'ending' }))
  navigator.storage?.persist?.()
}
