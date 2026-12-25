// The one animation in the app. English letters lift away, the real letters are
// written in from left to right in pink, and then the ink dries.

export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export const wait = (ms) => new Promise((done) => setTimeout(done, ms))

export async function writeIn(syl, native, { lang = 'te', delay = 0 } = {}) {
  const roman = syl.textContent
  const settle = (extra = '') => {
    syl.textContent = native
    syl.className = `syl known${extra}`
    syl.lang = lang
  }
  if (still()) {
    // Nothing moves, but the new letters stay red long enough to be found.
    settle(' new')
    await wait(2500)
    return syl.classList.remove('new')
  }
  await wait(delay)
  if (!syl.isConnected) return
  const oldColor = getComputedStyle(syl).color
  const before = syl.getBoundingClientRect().width
  settle()
  const after = syl.getBoundingClientRect().width
  const ink = getComputedStyle(syl).color
  const fresh = getComputedStyle(syl).getPropertyValue('--new')
  const old = Object.assign(document.createElement('span'), { className: 'old', textContent: roman })
  const now = Object.assign(document.createElement('span'), { className: 'now', textContent: native })
  old.style.color = oldColor
  syl.replaceChildren(now, old)
  syl.classList.add('slot')

  const pen = 'cubic-bezier(.22, 1, .36, 1)'
  syl.animate([{ width: `${before}px` }, { width: `${after}px` }], {
    duration: 320, delay: 110, easing: pen, fill: 'both',
  })
  old.animate(
    [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-.28em)' }],
    { duration: 180, easing: 'ease-in', fill: 'forwards' },
  )
  // Tall margins on the clip keep vowel signs above and letters below visible.
  now.animate(
    [{ clipPath: 'inset(-60% 100% -60% -20%)' }, { clipPath: 'inset(-60% -20% -60% -20%)' }],
    { duration: 480, delay: 50, easing: pen, fill: 'both' },
  )
  await now.animate([{ color: fresh }, { color: fresh, offset: 0.5 }, { color: ink }], {
    duration: 1000, delay: 50, fill: 'both',
  }).finished
  settle()
}
