import { LANGS } from './languages.js'

// Text always goes in as text, never as HTML, because books can come from anywhere.
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag)
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value)
    else if (key === 'class') node.className = value
    else if (value !== null && value !== false) node.setAttribute(key, value === true ? '' : value)
  }
  node.append(...children.filter((c) => c !== null && c !== undefined))
  return node
}

// Slide a container's highlight under one of its children, or hide it.
export function glide(box, item) {
  box.style.setProperty('--on', item ? 1 : 0)
  if (!item) return
  box.style.setProperty('--x', `${item.offsetLeft}px`)
  box.style.setProperty('--w', `${item.offsetWidth}px`)
}

// The app's name, wiped through each script once.
export const names = () => el('span', { class: 'names' }, el('span', {}, 'Anaganaga'),
  ...[['te', 'అనగనగా'], ['hi', 'अनगनगा'], ['kn', 'ಅನಗನಗಾ']].map(([lang, name]) => el('span', { lang, 'aria-hidden': 'true' }, name)))

// A heading in English and in its own script. One wipes into the other and back, once.
export const twin = (english, native, lang) => el('span', { class: 'twin' },
  el('span', {}, english), el('span', { lang, 'aria-hidden': 'true' }, native))

// One button per language. `press` shows which one is chosen.
export function picker(langs, choose) {
  const buttons = langs.map((lang) => el('button', { type: 'button', onclick: () => choose(lang) }, LANGS[lang].name))
  const node = el('div', { class: 'picker', role: 'group', 'aria-label': 'Language' }, ...buttons)
  return { node, press: (lang) => buttons.forEach((b, i) => b.setAttribute('aria-pressed', langs[i] === lang)) }
}
