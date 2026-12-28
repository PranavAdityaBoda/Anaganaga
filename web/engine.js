import { LANGS } from './languages.js'

const ZWNJ = '\u200C'
const JOINERS = /[\u200C\u200D]/g

const cache = {}
function script(lang) {
  if (cache[lang]) return cache[lang]
  const at = (n) => String.fromCharCode(LANGS[lang].base + n)
  const range = (a, b) => `${at(a)}-${at(b)}`
  const nukta = `${at(0x3c)}?`
  const { separate, extra = '', extraVowel = '', extraConsonant = '' } = LANGS[lang]
  const cons = `[${range(0x15, 0x39)}${range(0x58, 0x5f)}${extraConsonant}]${nukta}`
  const virama = at(0x4d)
  const vowel = `[${range(0x05, 0x14)}${range(0x60, 0x61)}${extraVowel}]`
  const marks = `[${range(0x01, 0x03)}${range(0x3e, 0x4d)}${range(0x55, 0x56)}${range(0x62, 0x63)}${extra}\u200C\u200D]`
  const under = separate ? '' : `(?:\u200D?${virama}\u200D?${cons})*` // Tamil writes joined letters side by side
  const letters = `${range(0x01, 0x39)}${at(0x3c)}${range(0x3e, 0x4d)}${range(0x55, 0x63)}${extra}${extraVowel}${extraConsonant}\u200C\u200D`
  return (cache[lang] = {
    virama,
    anusvara: at(0x02),
    // Letters only: digits and the danda live in the same block but are not taught.
    word: new RegExp(`([${letters}]+)`),
    hasLetter: new RegExp(`${cons}|${vowel}`),
    syllable: new RegExp(`(?:${cons}${under}|${vowel})${marks}*|[^]`, 'g'),
    sign: new RegExp(`${separate ? '' : `${virama}\u200D?${cons}|`}${cons}|[^]`, 'g'),
  })
}

export function tokens(text, lang) {
  const s = script(lang)
  return text
    .normalize('NFC')
    .split(s.word)
    .filter(Boolean)
    .map((t) => ({ text: t, isWord: s.hasLetter.test(t) }))
}

export const splitWord = (word, lang) => word.normalize('NFC').match(script(lang).syllable) ?? []

// A consonant written under another one looks different, so it is its own sign.
export const signsOf = (syllable, lang) =>
  syllable.split(ZWNJ).flatMap((part) => part.replace(JOINERS, '').match(script(lang).sign) ?? [])

const letterSound = (syllable, lang) => LANGS[lang].consonants[signsOf(syllable, lang)[0]] ?? ''

function spell(syllable, next, lang, before) {
  if (syllable === 'में' && !next) return 'mein' // also at the end of उसमें and जिसमें
  const { consonants, vowels, vowelSigns, base, silentA, sound, chillu = {}, endsInU, inherent = 'a', ng, nasal = silentA, blend, glide } = LANGS[lang]
  const { virama, anusvara } = script(lang)
  const stem = []
  const letters = []
  let vowel = null
  let tail = ''
  for (const sign of signsOf(syllable, lang)) {
    const letter = sign.length > 1 && sign[0] === virama ? sign.slice(1) : sign
    if (letter in consonants) {
      stem.push(sound ? sound(letter, before, next, syllable.includes(virama), syllable) : consonants[letter])
      letters.push(letter)
      vowel = inherent
    } else if (sign in chillu) {
      stem.push(chillu[sign])
      vowel = ''
    } else if (sign in vowels) vowel = (glide?.test(before + sign) ? 'y' : '') + vowels[sign]
    else if (sign in vowelSigns) vowel = vowelSigns[sign]
    else if (sign === virama) vowel = endsInU && !syllable.includes('\u200d') && (vowel === 'u' || !next) ? 'u' : ''
    else if (sign === '\u0a71') tail += letterSound(next ?? '', lang)[0] ?? '' // addak doubles the next letter
    else if (sign === anusvara || sign === '\u0a70') {
      if (ng) {
        tail += 'ng'
        continue
      }
      const place = next ? next.charCodeAt(0) - base : -1
      const lips = place >= 0x2a && place <= 0x2e // p, b and m sounds
      tail += (silentA && !lips) || (place >= 0x15 && place <= 0x28) ? 'n' : 'm' // n before k, ch, t and d sounds
    } else if (sign === String.fromCharCode(base + 3)) tail += 'h'
    else if (sign !== String.fromCharCode(base + 1)) return null // not in our table
    else if (nasal) tail += 'n'
  }
  if (blend && letters.length > 1) return blend(letters, vowel, !before, syllable) + tail
  let start = stem.join('')
  start = start.replace(/^chchh?/, 'cch').replace(/^jny/, LANGS[lang].gya ?? 'gn')
    .replace(/^ngng/, 'ng').replace(/^njnj/, 'nj').replace(/^thth/, 'tth').replace(/^shsh/, 'ssh').replace(/^stt/, 'st') // Malayalam
  return start + (vowel ?? '') + tail
}

// Words the rules get wrong: the ones listed one by one, and Tamil words that start with a soft sound.
function ownSpelling(word, parts, lang) {
  const { words, soft } = LANGS[lang]
  if (words && Object.hasOwn(words, word)) return words[word]
  if (!soft?.stems.test(word)) return null
  const spelt = parts.map((p, i) => spell(p, parts[i + 1], lang, parts[i - 1]))
  return [spelt[0].replace(/^(k|t|th|p)(?=[aeiou])/, (c) => soft.starts[c]), ...spelt.slice(1)]
}

// One spelling per syllable. null means the table has no spelling for it.
export function romanise(word, lang) {
  const parts = splitWord(word, lang)
  const own = ownSpelling(word, parts, lang)
  if (own) return own
  const spelt = parts.map((p, i) => spell(p, parts[i + 1], lang, parts[i - 1]))
  if (LANGS[lang].silentA) for (const i of silent(parts, lang)) spelt[i] = spelt[i].slice(0, -1)
  return spelt
}

// Hindi, Marathi, Punjabi, Gujarati and Bengali leave out the "a" of a consonant at the end of a word, and of one between
// two spoken vowels. Working from the right gives बचपन "bachpan". Returns syllable numbers.
function silent(parts, lang) {
  const { consonants, keepsA, dropsAfterN, open } = LANGS[lang]
  const signs = parts.map((p) => signsOf(p, lang))
  const last = parts.length - 1
  const stays = open?.test(parts.join('')) // Bengali দেখল is said “dekhlo”
  const cluster = (i) => signs[i].filter((s) => s !== '\u0a4d\u0a39' && (s.at(-1) in consonants || s in consonants)).length > 1
  const plain = (i) => signs[i].every((s) => s in consonants || s.slice(1) in consonants)
  const dropped = new Set()
  for (let i = last; i > 0; i--) {
    if (!plain(i)) continue
    const ends = i === last && !stays && !(cluster(i) && (keepsA || 'यरलवયરલવ'.includes(signs[i].at(-1).at(-1))))
    const between = i < last && !cluster(i) && !dropped.has(i + 1) && signs[i + 1][0] in consonants && !cluster(i + 1)
      && (dropsAfterN || !/[ंः]$/.test(parts[i - 1]))
    if (ends || between) dropped.add(i)
  }
  return dropped
}

const readable = (syllable, shown, lang) => signsOf(syllable, lang).every((s) => shown.has(s))

export function fadeWord(word, shown, lang) {
  const spellings = romanise(word, lang)
  return splitWord(word, lang).map((native, i) => ({
    native,
    roman: spellings[i],
    isNative: spellings[i] === null || readable(native, shown, lang),
  }))
}

const wordsIn = (text, lang) =>
  tokens(text, lang)
    .filter((t) => t.isWord)
    .map((t) => splitWord(t.text, lang))

// Up to `n` new signs for a page: the ones chosen for it in `first`, then whichever complete the most words.
export function nextSigns(text, shown, lang, n = 4, first = []) {
  // Every syllable as its signs, split once here because the loops below read them many times.
  const words = wordsIn(text, lang).map((parts) => parts.map((p) => signsOf(p, lang)))
  const syllables = words.flat()
  // Someone who skipped the earlier letters may not know enough for one of the chosen ones to show, so it waits.
  const hoped = new Set([...shown, ...first])
  const picked = first.filter((s) => !shown.has(s) && syllables.some((x) => x.includes(s) && x.every((y) => hoped.has(y)))).slice(0, n)
  const known = new Set([...shown, ...picked])
  const missing = (parts) => [...new Set(parts.flat().filter((s) => !known.has(s)))]
  while (picked.length < n) {
    let best = null
    // Words come first, so a word wins a tie with a syllable.
    for (const parts of [...words, ...syllables.map((s) => [s])]) {
      const group = missing(parts)
      if (!group.length || picked.length + group.length > n) continue
      const after = new Set([...known, ...group])
      const gained = (list) =>
        list.filter((x) => x.flat().every((s) => after.has(s)) && missing(x).length).length
      const score = (gained(syllables.map((s) => [s])) + 3 * gained(words)) / group.length
      if (!best || score > best.score) best = { group, score }
    }
    if (!best) break
    for (const s of best.group) {
      picked.push(s)
      known.add(s)
    }
  }
  return picked
}

// The letters for a page: up to `n` forgotten ones that it uses, even on a page opened before,
// and up to 4 new ones, starting with those in `first`.
export function lesson(text, shown, forgotten, lang, opened, first) {
  const hoped = new Set([...shown, ...forgotten])
  const back = new Set(wordsIn(text, lang).flat().filter((s) => readable(s, hoped, lang)).flatMap((s) => signsOf(s, lang)))
  const again = [...forgotten].filter((s) => back.has(s)).slice(0, 4)
  if (opened) return again
  return [...again, ...nextSigns(text, new Set([...shown, ...again]), lang, 4, first)]
}

// The language of most of a text, going by its script, or null when it has none of ours.
// Hindi and Marathi share one, so there `chosen` decides, or a letter and a word that only Marathi has.
export function scriptOf(text, chosen) {
  const letters = (lang) => tokens(text, lang).reduce((n, t) => n + (t.isWord ? t.text.length : 0), 0)
  const best = Object.keys(LANGS).reduce((a, b) => (letters(b) > letters(a) ? b : a))
  if (!letters(best)) return null
  if (chosen && LANGS[chosen].base === LANGS[best].base) return chosen
  return best === 'hi-IN' && /ळ|आहे/.test(text) ? 'mr-IN' : best
}

// The words on a sign. Sarvam sometimes describes the photo as well, in English or in the
// language of the sign. Those lines aren't on the board, so they go: they start in a known way, or
// have more than six English words in small letters, which a sign rarely has, or quote what it
// “says”. So do
// train numbers, phone numbers and words in English letters, which nobody needs help with.
// ponytail: matches the openings seen in 35 test photos; the reader can delete others by hand.
const DESCRIBES = /^((this|the|an?) (image|photo|picture|sign|close-up)\b|ఈ చిత్ర|చిత్రంలో|இந்தப்? பட|படத்தில்|इस चित्र|यह चित्र|इस तस्वीर|यह तस्वीर|આ ચિત્ર|ଏହି ଚିତ୍ର|এই ছবি|এই চিত্র|ਇਹ ਤਸਵੀਰ|ਇਸ ਤਸਵੀਰ)/i
export const describes = (line) => DESCRIBES.test(line) || /\b(says?|reads?)\b[:,]?\s*["“'‘]/i.test(line) || (line.match(/\b[a-z]{2,}/g) ?? []).length > 6
export function signText(text, lang) {
  const lines = text.split('\n').map((l) => l.trim()).filter((l) => !describes(l))
  const plain = lines.map((l) => l.replace(/\S*[a-z]\S*|\S*\d{4}\S*/gi, '').replace(/ {2,}/g, ' ').trim())
  return [...new Set(plain)].filter((l) => tokens(l, lang).some((t) => t.isWord)).join('\n')
    .replaceAll('ఎక్స్ప్రెస్', `ఎక్స్${ZWNJ}ప్రెస్`) // “express”: boards keep the two halves side by side
}

// A printed page breaks its lines wherever they fill up. Join those again, keep the short lines
// of a verse or a list, and leave out a line that is only a page number.
// A sentence that ends in the middle of a line means prose in a narrow column. There, a short line
// is kept only when it ends a sentence too.
export function unwrap(text) {
  return text.trim().split(/\n\s*\n/).map((part) => {
    const lines = part.split('\n').map((l) => l.trim()).filter((l) => !/^\p{Nd}+$/u.test(l))
    const prose = lines.some((l) => /\p{L}\p{M}*[.।?!]["”’)]*\s+\S/u.test(l))
    const stays = (line) => line.length < 35 && (!prose || /[.।॥?!]["”’)]*$/.test(line))
    return lines.reduce((all, line, i) => {
      const above = lines[i - 1]
      return all + (!i ? '' : stays(above) ? '\n' : /\p{L}\p{M}*-$/u.test(above) ? '' : ' ') + line
    }, '')
  }).filter(Boolean).join('\n\n')
}

// Split a reader's own text into pages of about `most` words, at the ends of sentences where it can.
export function paginate(text, lang, most = 60) {
  const size = (t) => tokens(t, lang).filter((x) => x.isWord).length
  const pieces = (text.normalize('NFC').trim().match(/[^.।॥!?\n]*[.।॥!?\n]*["”’')]*\s*/g) ?? []).filter(Boolean)
    .flatMap((s) => (size(s) > most ? chunks(s.match(/\S+\s*/g), most) : [s]))
  const pages = ['']
  for (const piece of pieces) {
    if (size(pages.at(-1)) && size(pages.at(-1)) + size(piece) > most) pages.push('')
    pages[pages.length - 1] += piece
  }
  // A last line or two reads better with the page before it.
  if (pages.length > 1 && size(pages.at(-1)) < most / 4) pages.splice(-2, 2, pages.at(-2) + pages.at(-1))
  return pages.map((p) => p.trim())
}
const chunks = (words, n) => Array.from({ length: Math.ceil(words.length / n) }, (_, i) => words.slice(i * n, (i + 1) * n).join(''))

export function readableShare(text, shown, lang) {
  const all = wordsIn(text, lang).flat()
  return all.length ? all.filter((s) => readable(s, shown, lang)).length / all.length : 0
}

// The other shapes a consonant takes among these syllables: for ద, that is ది and దు.
export const formsOf = (sign, syllables, lang) =>
  [...new Set(syllables)].filter((s) => s !== sign && signsOf(s, lang)[0] === sign)

// The same syllable before a vowel or a lower letter was added.
export const without = (syllable, sign, lang) => signsOf(syllable, lang).filter((s) => s !== sign).join('')

const isLetter = (sign, lang) => [LANGS[lang].consonants, LANGS[lang].vowels, LANGS[lang].chillu ?? {}].some((table) => sign in table)

// One card per new letter with up to three of its other shapes, newest first.
// A new vowel sign or lower letter gets its own card only if no other card shows it.
export function letterCards(fresh, syllables, lang) {
  const isNew = (s) => signsOf(s, lang).slice(1).some((x) => fresh.includes(x))
  const cards = fresh.map((sign) => ({
    sign,
    forms: formsOf(sign, syllables, lang).sort((a, b) => isNew(b) - isNew(a)).slice(0, 3),
  }))
  const seen = new Set(cards.flatMap((c) => c.forms.flatMap((f) => signsOf(f, lang).slice(1))))
  return cards.filter((c) => isLetter(c.sign, lang) || !seen.has(c.sign))
}

// The letters among `signs` in alphabetical order, each with the shapes the other signs give it.
export function alphabet(signs, lang) {
  const { consonants, vowels, vowelSigns, chillu = {} } = LANGS[lang]
  const { virama, anusvara } = script(lang)
  const met = new Set(signs)
  const host = Object.keys(consonants).find((c) => met.has(c))
  return [...Object.keys(vowels), ...Object.keys(consonants), ...Object.keys(chillu)].flatMap((letter) => {
    const under = virama + letter
    // Met only underneath another letter, so it is shown that way.
    if (!met.has(letter)) return host && met.has(under) ? [{ sign: under, glyph: host + under, forms: [] }] : []
    const endings = letter in chillu ? [] : letter in vowels ? [anusvara] : [...Object.keys(vowelSigns), under, anusvara, virama]
    return [{ sign: letter, glyph: letter, forms: endings.filter((e) => met.has(e)).map((e) => letter + e) }]
  })
}

// Whether a word on a sign was said. Other words around it are fine.
// Saaras is not exact, so three things are forgiven: the length of the last vowel (వడ heard as వడా),
// ణ for న and ళ for ల (and the two ways to write “au” in Malayalam), and one vowel length in a word of four syllables or more (కాకినాడ heard as కకినాడ).
// Shorter words need the right length, because వన and వాన are different words.
export function saidIt(text, said, lang) {
  const { base, silentA } = LANGS[lang]
  const at = (n) => String.fromCharCode(base + n)
  const short = { [at(0x40)]: at(0x3f), [at(0x42)]: at(0x41), ...(silentA ? {} : { [at(0x3e)]: '' }) }
  const alike = { [at(0x23)]: at(0x28), [at(0x33)]: at(0x32), [at(0x31)]: at(0x30), [at(0x4c)]: at(0x57) }
  const plain = (word) => [...word.slice(0, -1) + (short[word.at(-1)] ?? word.at(-1))].map((c) => alike[c] ?? c).join('')
  const lengths = { [at(0x3e)]: '', [at(0x40)]: at(0x3f), [at(0x42)]: at(0x41), [at(0x47)]: at(0x46), [at(0x4b)]: at(0x4a) }
  const level = (syllable) => [...syllable].map((c) => lengths[c] ?? c).join('')
  function near(a, b) {
    const [x, y] = [splitWord(a, lang), splitWord(b, lang)]
    const off = x.filter((s, i) => s !== y[i])
    return x.length >= 4 && x.length === y.length && off.length === 1 && level(a) === level(b)
  }
  // Saaras leaves out the invisible joiners that some words are typed with.
  const words = (t) => tokens(t.replace(/[\u200c\u200d]/g, ''), lang).filter((x) => x.isWord).map((x) => x.text)
  const want = plain(words(text).join(''))
  const heard = words(said)
  return heard.length > 0 && [heard.join(''), ...heard].some((w) => plain(w) === want || near(plain(w), want))
}

// Whether a sign typed in English letters says what the sign does. People spell the same sound in many ways, so
// long and short vowels, doubled letters, spaces and pairs such as t and th, v and w or s and sh all count as one.
// After that the consonants must match, and about one vowel for every four letters may be off: “ghar” for ଘର “ghara”.
// In a sign that short a vowel may be missing or extra, but not a different one: “nidi” isn’t ನದಿ “nadi”.
// An English “o” for a long “aa” is fine, as in “coffee” for ಕಾಫಿ “kaafi”.
export function typedIt(text, typed, lang) {
  if (saidIt(text, typed, lang)) return true // typed in the script itself
  const flap = /[\u095c\u0a5c\u0b5c\u09dc]|[\u0921\u0a21\u0b21\u09a1][\u093c\u0a3c\u0b3c\u09bc]/.test(text) // ड़ is typed both “r” and “d”
  const plain = (spelling) => {
    let s = spelling.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '')
    s = s.replace(/c+h+/g, 'C').replace(/h$/, '').replace(/c(?=[eiy])/g, 's').replace(/x/g, 'ks').replace(/[cq]/g, 'k').replace(/zh/g, 'l').replace(/^gn/, 'ny')
      .replace(/([b-df-gj-np-tvwzC])h+/g, '$1').replace(/z/g, 'j').replace(/f/g, 'p')
      .replace(/[aeiou]?w(?![aeiouy])/g, 'U').replace(/w/g, 'v')
      .replace(/a*[aeiou]?y(?![aeiou])|a+[ie]+|e[iea]*|i[ie]*/g, 'I').replace(/a*[ou]+/g, 'U').replace(/a+/g, 'a').replace(/I(?=[aU])/g, 'Iy').replace(/IyI/g, 'I')
    if (lang === 'ta-IN') s = s.replace(/g/g, 'k').replace(/d/g, 't').replace(/b/g, 'p').replace(/C/g, 's') // one Tamil letter for each pair
    if (lang === 'bn-IN' || lang === 'or-IN') s = s.replace(/v/g, 'b')
    if (flap) s = s.replace(/d/g, 'r')
    return s.replace(/(.)\1+/g, '$1')
  }
  const said = tokens(text, lang).filter((t) => t.isWord).map((t) => romanise(t.text, lang).join('')).join('')
  const got = plain(typed)
  // How many vowels to add, drop or change, or Infinity when a consonant differs.
  const off = (want) => {
    const swap = (w, g) => (want.length > 4 || (w === 'a' && g === 'U' && said.includes('aa')) ? 1 : 2)
    const cost = (c) => ('aIUy'.includes(c) ? 1 : Infinity)
    let row = [0]
    for (const c of got) row.push(row.at(-1) + cost(c))
    for (const w of want) {
      const next = [row[0] + cost(w)]
      for (let i = 0; i < got.length; i++) {
        next.push(Math.min(row[i] + (w === got[i] ? 0 : swap(w, got[i]) * Math.max(cost(w), cost(got[i]))), row[i + 1] + cost(w), next[i] + cost(got[i])))
      }
      row = next
    }
    return row.at(-1)
  }
  // A nasal sound at the end, as in દહીં, is often left out: “dahi”.
  const ways = [said, ...(/[\u0a82\u0902\u0a02\u0981]$/.test(text) ? [said.slice(0, -1)] : [])].map(plain)
  return got !== '' && ways.some((want) => off(want) <= Math.floor(want.length / 4))
}

// How each syllable of a text sounds in the first word that has it: ఉం is “un” in ఉంది.
// A word that says a letter in its own way is left out, so वह “voh” does not teach व as “vo”.
export function soundsIn(text, lang) {
  const sounds = new Map()
  for (const parts of wordsIn(text, lang)) {
    const own = ownSpelling(parts.join(''), parts, lang)
    parts.forEach((s, i) => {
      const next = parts[i + 1]
      const before = parts[i - 1]
      const usual = spell(s, next, lang, before)
      if (sounds.has(s) || (own && parts.length > 1 && own[i] !== usual && `${own[i]}${LANGS[lang].inherent ?? 'a'}` !== usual)) return
      sounds.set(s, { next, before, right: own && parts.length === 1 ? own[0] : usual })
    })
  }
  return sounds
}

function shuffle(list, random) {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

// Spellings that differ from `syllable` by one sign, each with the sign misread.
// ట and త are both “ta” in English letters, so when the reader has met both, `hints` say how they differ.
// Letters listed together in `same` sound alike when spoken, so one is never offered against the other.
function lookalikes(syllable, next, before, target, shown, lang) {
  const { consonants, vowels, vowelSigns, notes, chillu = {}, same = [] } = LANGS[lang]
  const { virama } = script(lang)
  const signs = signsOf(syllable, lang)
  const out = []
  const order = [target, ...signs.filter((s) => s !== target)]
  const right = spell(syllable, next, lang, before)
  const hint = (sign) => notes['\u093c\u0a3c\u09bc\u0abc\u0b3c'.includes(sign.at(-1)) ? sign : sign.at(-1)]?.split(',')[0].split(': ').at(-1)
  for (const known of [true, false]) {
    for (const sign of order) {
      const under = sign.length > 1 && sign[0] === virama
      const kind = under || sign in consonants ? consonants : sign in vowels ? vowels : sign in chillu ? chillu : vowelSigns
      if (!under && !(sign in kind)) continue
      // The nearest letters in the alphabet first, because they sound the most alike: ka and kha, da and dha.
      const far = (k) => Math.abs(k.codePointAt(0) - (under ? sign[1] : sign).codePointAt(0))
      const swaps = Object.keys(kind).sort((a, b) => far(a) - far(b)).map((k) => (under ? virama + k : k))
      if (kind === vowelSigns) swaps.unshift('')
      for (const swap of swaps) {
        if (swap === sign || same.some((s) => s.includes(sign.at(-1)) && s.includes(swap.at(-1))) || (swap !== '' && shown.has(swap) !== known)) continue
        const roman = spell(signs.map((s) => (s === sign ? swap : s)).join(''), next, lang, before)
        const hints = swap && [hint(sign), hint(swap)]
        if (roman !== right) out.push({ roman, sign })
        else if (known && sign === target && hints && hints[0] && hints[1] && hints[0] !== hints[1]) out.unshift({ roman, sign, hints })
      }
    }
  }
  return out
}

// `ask` lists the signs to test, most important first. Only syllables from the
// page are used: whole words could be guessed by someone who speaks the language.
export function makeQuiz(text, shown, ask, lang, random = Math.random, most = 4) {
  const pool = new Map([...soundsIn(text, lang)].filter(([s]) => readable(s, shown, lang)))
  const items = []
  const covered = new Set()
  for (const target of ask) {
    if (items.length === most) break
    if (covered.has(target)) continue
    const syllable = [...pool.keys()].find(
      (s) => signsOf(s, lang).includes(target) && !items.some((i) => i.text === s),
    )
    if (!syllable) continue
    const { next, before, right } = pool.get(syllable)
    if (right === null) continue
    const options = [{ roman: right, sign: null }]
    for (const { hints, ...o } of lookalikes(syllable, next, before, target, shown, lang)) {
      if (options.length === 3) break
      if (hints && !options[0].hint) {
        options[0].hint = hints[0]
        options.push({ ...o, hint: hints[1] })
      } else if (!options.some((x) => x.roman === o.roman)) options.push(o)
    }
    if (options.length < 2) continue
    const mixed = shuffle(options, random)
    const signs = signsOf(syllable, lang)
    signs.forEach((s) => covered.add(s))
    items.push({ text: syllable, signs, options: mixed, answer: mixed.findIndex((o) => !o.sign) })
  }
  return items
}

// The consonants of a language's own alphabet, without the ones it only borrows.
export const chartConsonants = (lang) => Object.keys(LANGS[lang].consonants).filter((c) => !LANGS[lang].loans?.includes(c))

// The owl’s answer about single letters, numbers or sounds, straight from our letter table. A model mixes these up.
// null when the question is about something else. `own` is the language the reader is in.
export function aboutLetters(text, own) {
  const scripts = [own, ...Object.keys(LANGS)].filter(Boolean) // Hindi and Marathi share a script, so the reader’s own comes first
  const inScript = (lang) => text.normalize('NFC').match(new RegExp(`[\\u${LANGS[lang].base.toString(16).padStart(4, '0')}-\\u${(LANGS[lang].base + 0x7f).toString(16).padStart(4, '0')}\u200c\u200d]+`, 'g'))
  const written = scripts.find(inScript)
  const lang = written ?? scripts.find((l) => new RegExp(`\\b${LANGS[l].name}\\b`, 'i').test(text)) ?? own
  if (!lang) return /\bletters?\b.*\b(apart|differ|same)|\b(apart|differ|same).*\bletters?\b/i.test(text) ? 'Which language? Ask again with its name, or type the letters in their own script.' : null
  const { base, consonants, vowels, vowelSigns, notes = {}, inherent = 'a' } = LANGS[lang]
  const sounds = { ...vowels, ...Object.fromEntries(Object.entries(consonants).map(([sign, sound]) => [sign, sound + inherent])) }
  const line = (sign) => `${sign} is “${sounds[sign]}”${notes[sign] ? ` (${notes[sign]})` : ''}.`
  const twins = (sound) => [...Object.keys(vowels), ...chartConsonants(lang)].filter((s) => sounds[s] === sound)
  if (written) {
    const signs = [...new Set(inScript(lang))]
    const say = (sign) => {
      const number = sign.charCodeAt(0) - base - 0x66
      if (sign.length === 1 && number >= 0 && number < 10) return `${sign} is the number ${number}.`
      if (sign in vowelSigns) return `${sign} makes the letter before it end in “${vowelSigns[sign]}”.`
      if (sign in sounds) return line(sign)
      // One syllable, such as కా or क्ष, unless the question is what it means as a word.
      const single = splitWord(sign, lang).length === 1 && isLetter(signsOf(sign, lang)[0], lang) && !/\b(mean|translat|word|english)/i.test(text)
      const spelt = single && romanise(sign, lang)[0]
      return spelt ? `${sign} is “${spelt}”${notes[sign] ? ` (${notes[sign]})` : ''}.` : null
    }
    const answers = signs.map(say)
    if (answers.includes(null)) return null // a whole word
    const others = signs.length === 1 && signs[0] in sounds ? twins(sounds[signs[0]]).filter((s) => s !== signs[0]) : []
    return [...answers, ...others.map(line)].join(' ')
  }
  // “the da letters”, “the letter for ma”. Sounds that are also English words need more: “the a letter”, not “a letter”.
  const english = /^(a|i|to|no|do|go)$/i
  const asked = [
    ...[...text.matchAll(/(\bthe |["“‘'])?\b([a-z]{1,4})\W* (?:letters?|sounds?)\b/gi)].filter((m) => m[1] || !english.test(m[2])).map((m) => m[2]),
    ...[...text.matchAll(/\bletters? (?:for|is) (\W*)([a-z]{1,4})\b(\W*$)?/gi)].filter((m) => m[1] || m[3] !== undefined || !english.test(m[2])).map((m) => m[2]),
  ]
  const found = asked.map((sound) => twins(sound.toLowerCase())).find((f) => f.length)
  return found ? found.map(line).join(' ') : null
}
