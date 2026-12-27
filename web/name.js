import { el, names } from './dom.js'
import { wait, writeIn } from './ink.js'
import { mixed } from './story.js'

// A line of Telugu that starts in English letters and changes once it is on screen.
export function written(text, props) {
  const { nodes, syllables } = mixed(text, 'te-IN', new Set())
  const line = el('p', { ...props }, ...nodes)
  new IntersectionObserver(([entry], watcher) => {
    if (!entry.isIntersecting) return
    watcher.disconnect()
    wait(700).then(() => syllables.forEach((s, i) => writeIn(s.syl, s.native, { delay: i * 90 })))
  }, { threshold: 0.6 }).observe(line)
  return line
}

export function namePage(root, href) {
  root.replaceChildren(el('div', { class: 'band name' },
    el('h1', {}, names()),
    el('div', {},
      el('p', { class: 'lead' }, 'It’s Telugu for “once upon a time”, the way stories begin.'),
      el('p', {}, 'One children’s story that many Telugu families know starts like this:'),
      written('అనగనగా ఒక రాజు. ఆ రాజుకి ఏడుగురు కొడుకులు.', { class: 'story' }),
      el('p', { class: 'meaning' }, 'Once upon a time there was a king. The king had seven sons.'),
      el('p', {}, 'If you grew up with Telugu, you may have heard that word long before you could read it. The stories here start the same way, with words you know by ear, and then teach you their letters. There are stories in Kannada, Tamil, Hindi, Marathi and Punjabi too, for people who grew up with those.'),
      el('a', { class: 'action', href }, 'Read a story'))))
}
