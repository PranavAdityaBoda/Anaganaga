import { glide } from './dom.js'

const header = document.querySelector('header.site')
const nav = header.querySelector('nav')
const links = [...nav.querySelectorAll('a')]

// The highlight sits under the section on screen, and follows the pointer while it is over the links.
export function updateHeader() {
  header.classList.toggle('scrolled', scrollY > 8)
  const section = links.map((a) => document.querySelector(a.hash))
    .findLast((s) => s && s.getBoundingClientRect().top < innerHeight * 0.45)
  for (const a of links) {
    if (section && a.hash === `#${section.id}`) a.setAttribute('aria-current', 'true')
    else a.removeAttribute('aria-current')
  }
  if (!nav.matches(':hover')) rest()
}
const rest = () => glide(nav, nav.querySelector('[aria-current]'))

addEventListener('scroll', updateHeader, { passive: true })
new ResizeObserver(updateHeader).observe(nav)
nav.addEventListener('pointerover', (e) => e.target.matches('a') && glide(nav, e.target))
nav.addEventListener('pointerleave', rest)
nav.addEventListener('click', (e) => e.target.matches('a') && nav.matches(':popover-open') && nav.hidePopover())
