import { deepStrictEqual as eq } from 'node:assert'
import { test } from 'node:test'
import {
  finishPage, learnedSigns, recordAnswer, showSigns, shownSigns, streak,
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
  eq(learnedSigns(s).size, 0)
  s = recordAnswer(s, ['మ'], 'a:1', true)
  eq([...learnedSigns(s)], ['మ'])
})

test('two misses in a row hide a sign, one does not', () => {
  let s = recordAnswer(showSigns({}, ['మ']), ['మ'], 'a:0', false)
  eq(shownSigns(s).size, 1)
  s = recordAnswer(recordAnswer(s, ['మ'], 'a:1', true), ['మ'], 'a:2', false)
  eq(shownSigns(s).size, 1)
  s = recordAnswer(s, ['మ'], 'a:3', false)
  eq(shownSigns(s).size, 0)
})
