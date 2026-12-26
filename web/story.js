import { el } from './dom.js'
import { fadeWord, readableShare, signsOf, tokens } from './engine.js'

// Text with known syllables in the script and the rest in English letters.
// `tap` makes each word a button. Returns the nodes and every syllable in order.
export function mixed(text, lang, known, tap) {
  const short = lang.slice(0, 2)
  const nodes = []
  const syllables = []
  const group = () => nodes[nodes.push(el('span', { class: 'group' })) - 1]
  let last = group()
  for (const t of tokens(text, lang)) {
    if (!t.isWord) {
      // Quotes and full stops stay on the same line as the word they touch. A line can break at any
      // space, because a page of the reader's own may have whole sentences in another script.
      for (const part of t.text.split(/(\s+)/).filter(Boolean)) {
        if (part.trim()) last.append(part)
        else {
          nodes.push(part.includes('\n') ? el('br') : ' ')
          last = group()
        }
      }
      continue
    }
    const parts = fadeWord(t.text, known, lang)
    const spelling = parts.map((p) => p.roman ?? p.native).join('')
    const word = tap
      ? el('button', { class: 'word', type: 'button', onclick: () => tap(word, t.text, spelling) })
      : el('span', { 'data-native': t.text })
    for (const p of parts) {
      const syl = p.isNative
        ? el('span', { class: 'syl known', lang: short }, p.native)
        : el('span', { class: 'syl' }, p.roman)
      syllables.push({ syl, native: p.native, roman: p.roman, signs: signsOf(p.native, lang), done: p.isNative })
      word.append(syl)
    }
    last.append(word)
  }
  return { nodes, syllables }
}

// A line to look back on: of those with three words or more, the one most in the script now.
export function bestLine(texts, known, lang) {
  const lines = texts.flatMap((t) => t.match(/[^.।!?\n]+[.।!?]?/g) ?? []).map((l) => l.replace(/[“”‘’]/g, '').trim())
  const long = lines.filter((l) => tokens(l, lang).filter((t) => t.isWord).length >= 3)
  const share = (l) => readableShare(l, known, lang)
  return (long.length ? long : lines).reduce((a, b) => (share(b) > share(a) ? b : a))
}

// Fix the line breaks before anything changes, leaving room for whichever is
// wider, the English letters or the script. Words then never jump between lines.
export function setLines(story, syllables, shownSoon) {
  if (story.querySelector('.slot')) return
  story.querySelectorAll('.turn').forEach((b) => b.remove())
  const groups = [...story.querySelectorAll('.group')]
  const width = () => groups.map((g) => g.getBoundingClientRect().width)
  const now = width()
  const soon = syllables.filter((s) => !s.done && s.signs.every((x) => shownSoon.has(x)))
  soon.forEach((s) => (s.syl.textContent = s.native))
  const later = width()
  soon.forEach((s) => (s.syl.textContent = s.roman))
  const room = story.clientWidth
  const space = parseFloat(getComputedStyle(story).fontSize) * 0.3
  let x = 0
  groups.forEach((g, i) => {
    const w = Math.max(now[i], later[i])
    g.classList.toggle('long', w > room) // wider than a whole line, so it has to break somewhere
    if (g.previousSibling?.nodeName === 'BR') x = 0
    else if (x && x + space + w > room) {
      g.before(el('br', { class: 'turn' }))
      x = 0
    }
    x += (x ? space : 0) + w
  })
}
