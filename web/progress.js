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

const signsWhere = (stats, test) => new Set(Object.keys(stats).filter((s) => test(stats[s])))
export const shownSigns = (stats) => signsWhere(stats, (x) => x.shown)
export const learnedSigns = (stats) => signsWhere(stats, (x) => x.shown && x.pages.length >= 2)

export const finishPage = (days, today) => [...new Set([...days, today])].sort()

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
