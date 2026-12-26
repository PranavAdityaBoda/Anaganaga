import { deepStrictEqual as eq } from 'node:assert'
import { test } from 'node:test'
import {
  absorb, closingPages, finishPage, forgottenSigns, learnedSigns, recordAnswer, returnQuestion, showSigns, shownSigns, streak,
} from '../web/progress.js'

test('streak', () => {
  const two = ['2026-12-25', '2026-12-26']
  eq(streak(two, '2026-12-26'), { current: 2, longest: 2 })
  eq(streak(two, '2026-12-27'), { current: 2, longest: 2 })
  eq(streak(two, '2026-12-28'), { current: 0, longest: 2 })
  eq(streak([], '2026-12-28'), { current: 0, longest: 0 })
  eq(finishPage(['2026-12-26'], '2026-12-26'), ['2026-12-26'])
  eq(streak(['2026-12-26', '2026-12-27'], '2026-12-26').current, 2) // clock moved back
})

test('a sign is learned on two different pages', () => {
  let s = showSigns({}, ['మ'])
  s = recordAnswer(s, ['మ'], 'a:0', true)
  s = recordAnswer(s, ['మ'], 'a:0', true)
  eq(learnedSigns(s, 'te-IN').size, 0)
  s = recordAnswer(s, ['మ'], 'a:1', true)
  eq([...learnedSigns(s, 'te-IN')], ['మ'])
})

test('two misses in a row hide a sign, one does not', () => {
  let s = recordAnswer(showSigns({}, ['మ']), ['మ'], 'a:0', false)
  eq(shownSigns(s, 'te-IN').size, 1)
  s = recordAnswer(recordAnswer(s, ['మ'], 'a:1', true), ['మ'], 'a:2', false)
  eq(shownSigns(s, 'te-IN').size, 1)
  s = recordAnswer(s, ['మ'], 'a:3', false)
  eq(shownSigns(s, 'te-IN').size, 0)
})

test('letters met in one language do not count in another', () => {
  let s = showSigns({}, ['మ', '్మ', 'म'])
  for (const page of ['a:0', 'a:1']) s = recordAnswer(s, ['మ', 'म'], page, true)
  eq([...shownSigns(s, 'te-IN')], ['మ', '్మ'])
  eq([...shownSigns(s, 'hi-IN')], ['म'])
  eq([...learnedSigns(s, 'hi-IN')], ['म'])
  eq(shownSigns(s, 'kn-IN').size, 0)
})

test('coming back on another day asks about the last finished page, once', () => {
  const book = { id: 'b', pages: [{ question: { q: 'Who?' } }, { question: null }, {}] }
  const ask = (index, pages, place) => returnQuestion(book, index, { pages, books: { b: place } }, '2026-12-27')
  eq(ask(1, ['b:0'], { read: '2026-12-26' }), 0)
  eq(ask(1, ['b:0'], { read: '2026-12-27' }), null) // still the same visit
  eq(ask(1, ['b:0'], { read: '2026-12-26', asked: '2026-12-27' }), null)
  eq(ask(1, [], { read: '2026-12-26' }), null) // the page before was never finished
  eq(ask(2, ['b:1'], { read: '2026-12-26' }), null) // it has no question
  eq(ask(0, ['b:0'], { read: '2026-12-26' }), null)
  eq(ask(1, ['b:0'], {}), null)
})

test('a letter missed twice is remembered as forgotten until it is shown again', () => {
  let s = showSigns({}, ['మ', 'అ'])
  for (const page of ['a:0', 'a:1']) s = recordAnswer(s, ['మ'], page, false)
  eq([...forgottenSigns(s, 'te-IN')], ['మ'])
  eq(forgottenSigns(showSigns(s, ['మ']), 'te-IN').size, 0)
})

test('questions at the end reach every page, the last one too', () => {
  const book = { id: 'b', pages: Array(5).fill({ question: { q: 'Who?' } }) }
  const recall = {}
  const rounds = []
  for (let n = 0; n < 3; n++) {
    const asked = closingPages(book, recall)
    asked.forEach((i) => (recall[`b:${i}`] = true))
    rounds.push(asked)
  }
  eq(rounds[0], [2, 4])
  eq(rounds.flat().sort(), [0, 1, 2, 3, 4])
  eq(closingPages(book, recall).length, 2) // all answered, so they start again
  const long = { id: 'l', pages: [{ question: null }, ...Array(13).fill({ question: { q: 'Who?' } })] }
  eq(closingPages(long, {}).length, 4)
  eq(closingPages(long, {}).at(-1), 13)
})

test('another tab’s changes are taken in without replacing an open book', () => {
  const place = { page: 1, opened: {} }
  const state = { stats: {}, books: { a: place } }
  absorb(state, { stats: { మ: { shown: true } }, books: { a: { page: 1, opened: { 0: ['మ'] } }, b: { page: 3 } } })
  eq(state.books.a === place, true)
  eq(place.opened, { 0: ['మ'] })
  eq(state.books.b.page, 3)
  eq(Object.keys(state.stats), ['మ'])
})
