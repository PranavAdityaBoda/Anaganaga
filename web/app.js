import { el } from './dom.js'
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
  route()
}

function route() {
  const [, id, page] = location.hash.split('/')
  const book = books.find((b) => b.id === id)
  const place = state.books[id]
  const test = (page === 'signs' && book?.scenes?.length) || (page === 'letters' && shownSigns(state.stats, book?.lang ?? 'te-IN').size) ? page : null
  const index = test ? place?.page ?? 0 : Number(page) - 1
  if (book && !book.pages[index]) return location.replace(`#/${id}/${book.pages[place?.page] ? place.page + 1 : 1}`)

  document.body.classList.toggle('reading', !!book)
  if (book) {
    scrollTo(0, 0)
    document.title = `${test ? 'Practice' : `${book.english}, page ${index + 1}`} | Anaganaga`
    openBook(root, book, index, state, { save, go, test })
    return root.focus({ preventScroll: true })
  }
  if (id === 'guide' && LANGS[page]?.notes) {
    scrollTo(0, 0)
    document.title = `${LANGS[page].name} letters | Anaganaga`
    guide(root, page, state, books)
    updateHeader()
    return root.focus({ preventScroll: true })
  }
  if (id === 'add') {
    scrollTo(0, 0)
    document.title = 'Read a page or a sign of your own | Anaganaga'
    addPage(root, state, { add: (book) => books.push(book), go })
    updateHeader()
    return root.focus({ preventScroll: true })
  }
  if (id === 'name') {
    scrollTo(0, 0)
    document.title = 'About | Anaganaga'
    namePage(root, '#stories')
    updateHeader()
    return root.focus({ preventScroll: true })
  }
  if (id === 'privacy') {
    scrollTo(0, 0)
    document.title = 'Privacy and terms | Anaganaga'
    privacyPage(root)
    updateHeader()
    return root.focus({ preventScroll: true })
  }
  // "#stories" is a place on the home page, "#/te-sample/1" is a page of a book.
  const section = /^#\w+$/.test(location.hash) && location.hash
  document.title = title
  if (!section || !root.querySelector('.hero')) home(root, books, state, { save, saves, remove, today: new Date().toLocaleDateString('en-CA') })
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
  books.push(...await ownBooks()) // after ours, so the first book of a language is always a story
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
