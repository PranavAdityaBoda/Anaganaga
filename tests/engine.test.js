import { deepStrictEqual as eq, ok } from 'node:assert'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import {
  fadeWord, makeQuiz, nextSigns, readableShare, romanise, signsOf, splitWord, tokens,
} from '../web/engine.js'

const TE = 'te-IN'
const story = readFileSync(new URL('./fixtures/te-story.txt', import.meta.url), 'utf8')
const pages = story.split(/\[\d+\]/).slice(1).map((p) => p.trim())
const wordsOf = (text, lang = TE) => tokens(text, lang).filter((t) => t.isWord).map((t) => t.text)

test('splits words into syllables and signs', () => {
  eq(splitWord('అమ్మ', TE), ['అ', 'మ్మ'])
  eq(signsOf('మ్మ', TE), ['మ', '్మ'])
  eq(splitWord('చెప్పేది', TE), ['చె', 'ప్పే', 'ది'])
  eq(splitWord('నుంచి', TE), ['నుం', 'చి'])
})

test('keeps every character, including joiners, digits and English', () => {
  for (const t of ['అతఁడు 1895 లో OK!', 'క్\u200Cష', 'క\u0C46\u0C56', story]) {
    eq(tokens(t, TE).map((x) => x.text).join(''), t.normalize('NFC'))
    for (const w of wordsOf(t)) eq(splitWord(w, TE).join(''), w)
  }
})

test('splits a full 1910 text without losing a character', (t) => {
  const file = new URL('../reports/drafts/diddubatu-source.txt', import.meta.url)
  if (!existsSync(file)) return t.skip('private stress text not present')
  const text = readFileSync(file, 'utf8')
  eq(tokens(text, TE).map((x) => x.text).join(''), text.normalize('NFC'))
  for (const w of wordsOf(text)) eq(splitWord(w, TE).join(''), w)
})

test('Hindi digits and danda are not words', () => {
  eq(wordsOf('राम। १२', 'hi-IN'), ['राम'])
})

test('spells Telugu in English letters', () => {
  const cases = {
    అమ్మ: 'amma', రోజూ: 'rojoo', నాకు: 'naaku', కథ: 'katha', చెప్పేది: 'cheppedi',
    నుంచి: 'nunchi', పంపు: 'pampu', వచ్చు: 'vacchu', సంతోషం: 'santosham', సింహం: 'simham',
  }
  for (const [w, want] of Object.entries(cases)) eq(romanise(w, TE).join(''), want)
})

test('a syllable changes only when all its signs have been shown', () => {
  eq(fadeWord('అమ్మ', new Set(['మ', '్మ']), TE).map((s) => s.isNative), [false, true])
  eq(fadeWord('అమ్మ', new Set(['మ']), TE).map((s) => s.isNative), [false, false])
})

test('chooses signs that complete words first', () => {
  eq(new Set(nextSigns('అమ్మ మా', new Set(), TE, 2)), new Set(['మ', 'ా']))
  eq(new Set(nextSigns('అమ్మ మా', new Set(), TE, 4)), new Set(['మ', 'ా', 'అ', '్మ']))
  eq(nextSigns('మా', new Set(['మ', 'ా']), TE), [])
})

test('measures how much can be read', () => {
  eq(readableShare('అమ్మ మా', new Set(['మ', '్మ']), TE), 1 / 3)
  eq(readableShare('123', new Set(), TE), 0)
})

test('every page of the sample story has whole words in Telugu, the last at least 10', () => {
  const shown = new Set()
  const counts = pages.map((p) => {
    nextSigns(p, shown, TE).forEach((s) => shown.add(s))
    return wordsOf(p).filter((w) => fadeWord(w, shown, TE).every((s) => s.isNative)).length
  })
  eq(pages.length, 5)
  ok(counts.every((c) => c > 0), String(counts))
  ok(counts[4] >= 10, String(counts))
})

test('quiz options are unique, include the answer and use only shown signs', () => {
  const shown = new Set()
  for (const p of pages) {
    const fresh = nextSigns(p, shown, TE)
    fresh.forEach((s) => shown.add(s))
    const quiz = makeQuiz(p, shown, fresh, TE, () => 0.4)
    ok(quiz.length >= 1 && quiz.length <= 4)
    ok(quiz[0].signs.includes(fresh[0]), 'asks about the first new sign first')
    for (const q of quiz) {
      const spellings = q.options.map((o) => o.roman)
      eq(new Set(spellings).size, spellings.length)
      eq(spellings[q.answer], romanise(q.text, TE)[0])
      ok(q.signs.every((s) => shown.has(s)))
      for (const o of q.options) ok(o.sign === null || q.signs.includes(o.sign))
    }
  }
  eq(makeQuiz(pages[0], new Set(), ['మ'], TE), [])
})

test('sounds spelled the same in English are never rivals', () => {
  const quiz = makeQuiz('తె', new Set(['త', 'ట', 'ె', 'ే']), ['త', 'ె'], TE, () => 0)
  eq(quiz[0].options.filter((o) => o.roman === 'te').length, 1)
})
