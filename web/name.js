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
      el('p', {}, 'If you grew up with Telugu, you may have heard that word long before you could read it. The stories here start the same way, with words you know by ear, and then teach you their letters. There are stories in Kannada, Tamil, Hindi, Marathi, Punjabi, Malayalam, Gujarati, Odia and Bengali too, for people who grew up with those.'),
      el('a', { class: 'action', href }, 'Read a story'))))
}

export function privacyPage(root) {
  const link = (href, text) => el('a', { href }, text)
  root.replaceChildren(el('div', { class: 'band name' },
    el('h1', {}, 'Privacy and terms'),
    el('div', {},
      el('p', { class: 'lead' }, 'You can read every story without an account. The site has no cookies, ads or trackers.'),
      el('h2', {}, 'What stays in your browser'),
      el('p', {}, 'The letters you’ve learned, your place in each book, the stories you’ve told back, and the pages and sounds you’ve added are saved only in your browser. Clearing this site’s data in your browser removes them.'),
      el('h2', {}, 'What goes to Sarvam'),
      el('p', {}, 'Sarvam’s AI does the reading and listening, through our server. Something of yours goes there only when you use one of these.'),
      el('p', {}, 'When you add a photo, your browser first takes out where it was taken. When you add a PDF, the whole file comes to our server, and only the pages you ask for go on to Sarvam.'),
      el('p', {}, 'The text of a page you add goes too, for its English, meanings and sound. When you press “Say it” on a sign, or “Start recording” at the end of a book, your recording goes to be turned into text. When you type something in English for a new page, that goes to be translated.'),
      el('p', {}, 'When you type a question to Gooba, the owl in the corner, it goes to Sarvam along with the last question you asked and its answer. If you have a story open, the text, English and word meanings of that page go too. Most questions about single letters are answered in your browser and go nowhere.'),
      el('p', {}, 'Sarvam keeps photos and PDFs, and the text in them, for 45 days by default. For everything else it does with them, see ', link('https://www.sarvam.ai/privacy-policy', 'Sarvam’s privacy policy'), '. Please don’t send anything private.'),
      el('h2', {}, 'What our server keeps'),
      el('p', {}, 'It doesn’t save your photos, PDFs, recordings, pages, questions or what you type in English. To keep the daily limits, it remembers your internet address and how many requests came from it. It also remembers the sounds of up to 1,000 words from readers’ own pages, without who asked for them. Both are held only in memory. Addresses are removed after about a day, and everything is gone when the server restarts. Render and GitHub, which host the site, may keep visitor logs of their own.'),
      el('h2', {}, 'Terms'),
      el('p', {}, 'Anaganaga is free to use. It’s a hackathon project, so it may change or stop working.'),
      el('p', {}, 'On pages you add, a machine writes the English, the meanings and the questions. They can be wrong, so don’t rely on them for anything important, such as medicine, law or money.'),
      el('p', {}, 'Add only what you have the right to use.'),
      el('h2', {}, 'Questions'),
      el('p', {}, 'Write to us on ', link('https://github.com/PranavAdityaBoda/Anaganaga/issues', 'GitHub'), '. Messages there are public.'),
      el('p', { class: 'note' }, 'Last changed on 29 December 2026.'))))
}
