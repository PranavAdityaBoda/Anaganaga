import { el, twin } from './dom.js'
import { chartConsonants, romanise, signsOf } from './engine.js'
import { LANGS } from './languages.js'
import { shownSigns } from './progress.js'

// Every letter of a script, in all its shapes, built from the same table the stories use.
export function guide(root, lang, state, books) {
  const { name, title, base, vowels, vowelSigns, notes, joined, beta, joins, changed = {}, endings, separate, chillu, inherent = 'a', arkavattu } = LANGS[lang]
  const short = lang.slice(0, 2)
  const met = shownSigns(state.stats, lang)
  const at = (n) => String.fromCharCode(base + n)
  const [nasal, anusvara, visarga, virama] = [at(1), at(2), at(3), at(0x4d)]
  const consonants = chartConsonants(lang)
  const [first] = consonants
  const sound = (text) => romanise(text, lang).join('')
  const cell = (tag, props, glyph, note, sign) => el(tag, { ...props, class: met.has(sign) ? 'met' : '' },
    el('b', { lang: short }, glyph), el('i', {}, sound(glyph)), note ? el('small', {}, note) : null)

  const forms = el('div', { class: 'says', role: 'status' })
  const letters = consonants.map((c) => {
    const tile = cell('button', { type: 'button', 'aria-pressed': 'false', onclick: () => pick(c) }, c, notes[c], c)
    return [c, tile]
  })
  function pick(c) {
    letters.forEach(([other, tile]) => tile.setAttribute('aria-pressed', other === c))
    const row = [[c, ''], ...Object.keys(vowelSigns).map((m) => [c + m, notes[m], m]), ...(lang === 'pa-IN' ? [] : [[c + virama, notes[virama] ?? 'no vowel', virama]])]
    forms.replaceChildren(
      el('h3', {}, el('span', { lang: short }, c), ' with each vowel'),
      el('ul', { class: 'cells' }, ...row.map(([glyph, note, sign]) => cell('li', {}, glyph, note, sign ?? c))))
  }
  pick(letters.find(([c]) => met.has(c))?.[0] ?? letters[0][0])

  const section = (heading, text, ...rest) => el('section', { class: 'band' },
    el('div', { class: 'intro' }, el('h2', {}, heading), el('p', {}, text)), el('div', {}, ...rest))
  const [id, place] = Object.entries(state.books).find(([key, b]) => !b.done && books.some((x) => x.id === key && x.lang === lang)) ?? []

  root.replaceChildren(el('div', { class: 'guide' },
    el('section', { class: 'band' },
      el('div', { class: 'intro' },
        el('h1', {}, title ? twin(`All the ${name} letters`, title, short) : `All the ${name} letters`),
        el('p', {}, `You don’t need to learn this page. It’s here for when a letter puzzles you.${beta ? ` ${name} is a beta: nobody who reads it has checked it yet.` : ''}${met.size ? ' The ones you’ve met are in orange.' : ''}`),
        id ? el('a', { class: 'action', href: `#/${id}/${place.page + 1}` }, 'Back to the story') : null)),
    section('Consonants', `Each one ends in “${inherent}” when it’s written alone. Its shape changes a little for every other vowel. Tap one to see all its shapes.`,
      forms, el('div', { class: 'cells' }, ...letters.map(([, tile]) => tile))),
    section('Vowels on their own', 'These are used when a word starts with a vowel.',
      el('ul', { class: 'cells' }, ...Object.keys(vowels).map((v) => cell('li', {}, v, notes[v], v)))),
    chillu ? section('Letters without a vowel', 'These stand alone, with no vowel after them. They mostly end a word.',
      el('ul', { class: 'cells' }, ...Object.keys(chillu).map((c) => cell('li', {}, c, notes[c], c)))) : '',
    section(...(separate
      ? ['Letters with a dot on top', 'The dot takes away the “a”. A doubled letter is written twice, side by side. These are common pairs.']
      : joined
      ? ['Letters joined together', 'When two consonants meet with no vowel between them, they join. The first one usually loses its upright line. These are common ones.']
      : chillu
      ? ['Letters joined together', 'When two consonants meet with no vowel between them, they join into one shape, or the second goes below the first. These are common ones.']
      : ['Letters written underneath', 'When two consonants meet with no vowel between them, the second one goes below the first, often in a new shape. These are common ones.']),
      el('ul', { class: 'cells' }, ...joins.split(' ').map((j) => cell('li', {}, j, '', signsOf(j, lang)[1])))),
    Object.keys(changed).length ? section(arkavattu ? 'When “r” comes first' : 'Joins that look different', arkavattu ? 'This is the exception. The first letter becomes the small mark at the end.' : 'These don’t look like the letters they’re made of.',
      el('ul', { class: 'cells' }, ...Object.entries(changed).map(([j, note]) => cell('li', {}, j, note, signsOf(j, lang)[1])))) : '',
    endings && !Object.keys(endings).length ? '' : section('Extra endings', 'These add a sound after the vowel.',
      el('ul', { class: 'cells' }, ...(endings ? Object.entries(endings).map(([e, note]) => cell('li', {}, first + e, note, e)) : [
        joined ? cell('li', {}, `${first}${nasal}`, 'said through the nose', nasal) : null,
        cell('li', {}, `${first}${anusvara}`, '“n” or “m”, depending on the next letter', anusvara),
        cell('li', {}, `${first}${visarga}`, 'a light “h”', visarga)])))))
}
