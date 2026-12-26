import { LANGS } from './languages.js'

// Plain data in, plain data out, so this can be saved and tested without a browser.

const blank = { shown: false, pages: [], misses: 0 }

export function showSigns(stats, signs) {
  const next = { ...stats }
  for (const s of signs) next[s] = { ...blank, ...next[s], shown: true, misses: 0 }
  return next
}

export function recordAnswer(stats, signs, pageKey, correct) {
  const next = { ...stats }
  for (const s of signs) {
    const old = { ...blank, ...next[s] }
    if (correct) next[s] = { ...old, misses: 0, pages: [...new Set([...old.pages, pageKey])] }
    else if (old.misses + 1 >= 2) next[s] = { ...blank }
    else next[s] = { ...old, misses: old.misses + 1 }
  }
  return next
}

// Each script has its own block of 128 characters, so a letter's code says which language it belongs to.
const signsWhere = (stats, lang, test) => new Set(Object.keys(stats).filter((s) =>
  s.charCodeAt(0) >> 7 === LANGS[lang].base >> 7 && test(stats[s])))
export const shownSigns = (stats, lang) => signsWhere(stats, lang, (x) => x.shown)
// Missed twice, so hidden until a page teaches it again.
export const forgottenSigns = (stats, lang) => signsWhere(stats, lang, (x) => !x.shown)
export const learnedSigns = (stats, lang) => signsWhere(stats, lang, (x) => x.shown && x.pages.length >= 2)

export const finishPage = (days, today) => [...new Set([...days, today])].sort()

// Coming back on another day starts with one question about the page before. Returns its index, or null.
export function returnQuestion(book, index, { pages, books }, today) {
  const { read, asked } = books[book.id]
  const due = read && read !== today && asked !== today
  return due && pages.includes(`${book.id}:${index - 1}`) && book.pages[index - 1].question ? index - 1 : null
}

// Which pages the questions at the end ask about. Ones not yet answered correctly come first,
// spread from the start of the book to its last page, so reading again reaches the rest.
export function closingPages(book, recall) {
  const all = book.pages.flatMap((p, i) => (p.question ? [i] : []))
  const open = all.filter((i) => recall[`${book.id}:${i}`] !== true)
  const from = open.length ? open : all
  const most = Math.min(book.pages.length > 8 ? 4 : 2, from.length)
  return Array.from({ length: most }, (_, n) => from[Math.round(((n + 1) * from.length) / most) - 1])
}

// Take in what another tab saved. The parts are updated in place, because an open page holds on to its book.
export function absorb(state, saved) {
  const books = state.books
  Object.assign(state, saved, { books })
  for (const [id, place] of Object.entries(saved.books)) books[id] = Object.assign(books[id] ?? {}, place)
}

const dayNumber = (d) => Date.parse(`${d}T00:00:00Z`) / 86400000

export function streak(days, today) {
  const sorted = [...new Set(days)].sort().map(dayNumber)
  let run = 0
  let longest = 0
  sorted.forEach((d, i) => {
    run = i && d - sorted[i - 1] === 1 ? run + 1 : 1
    longest = Math.max(longest, run)
  })
  // Yesterday still counts, because today is not over.
  const alive = sorted.length && sorted.at(-1) >= dayNumber(today) - 1
  return { current: alive ? run : 0, longest }
}
