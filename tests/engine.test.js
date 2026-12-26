import { deepStrictEqual as eq, ok } from 'node:assert'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import {
  alphabet, fadeWord, formsOf, lesson, letterCards, makeQuiz, nextSigns, paginate, readableShare, romanise, saidIt, scriptOf, signsOf, soundsIn, splitWord,
  tokens, unwrap, without,
} from '../web/engine.js'

const TE = 'te-IN'
const story = readFileSync(new URL('./fixtures/te-story.txt', import.meta.url), 'utf8')
const pages = story.split(/\[\d+\]/).slice(1).map((p) => p.trim())
const wordsOf = (text, lang = TE) => tokens(text, lang).filter((t) => t.isWord).map((t) => t.text)

test('splits words into syllables and signs', () => {
  eq(splitWord('అమ్మ', TE), ['అ', 'మ్మ'])
  eq(signsOf('మ్మ', TE), ['మ', '్మ'])
  eq(splitWord('చెప్పేది', TE), ['చె', 'ప్పే', 'ది'])
  eq(splitWord('నుంచి', TE), ['నుం', 'చి'])
})

test('keeps every character, including joiners, digits and English', () => {
  for (const t of ['అతఁడు 1895 లో OK!', 'క్\u200Cష', 'క\u0C46\u0C56', story]) {
    eq(tokens(t, TE).map((x) => x.text).join(''), t.normalize('NFC'))
    for (const w of wordsOf(t)) eq(splitWord(w, TE).join(''), w)
  }
})

test('splits a full 1910 text without losing a character', (t) => {
  const file = new URL('../reports/drafts/diddubatu-source.txt', import.meta.url)
  if (!existsSync(file)) return t.skip('private stress text not present')
  const text = readFileSync(file, 'utf8')
  eq(tokens(text, TE).map((x) => x.text).join(''), text.normalize('NFC'))
  for (const w of wordsOf(text)) eq(splitWord(w, TE).join(''), w)
})

test('Hindi digits and danda are not words', () => {
  eq(wordsOf('राम। १२', 'hi-IN'), ['राम'])
})

test('spells Telugu in English letters', () => {
  const cases = {
    అమ్మ: 'amma', రోజూ: 'rojoo', నాకు: 'naaku', కథ: 'katha', చెప్పేది: 'cheppedi',
    నుంచి: 'nunchi', పంపు: 'pampu', వచ్చు: 'vacchu', సంతోషం: 'santosham', సింహం: 'simham',
  }
  for (const [w, want] of Object.entries(cases)) eq(romanise(w, TE).join(''), want)
})

test('spells Hindi as it is said, with the silent "a" left out', () => {
  const cases = {
    राम: 'raam', कमल: 'kamal', बचपन: 'bachpan', लड़का: 'ladkaa', क्या: 'kyaa', मुझे: 'mujhe',
    न: 'na', एक: 'ek', अपना: 'apnaa', बोलता: 'boltaa', समझना: 'samajhnaa', संगठन: 'sangathan',
    शब्द: 'shabd', मित्र: 'mitra', पढ़नी: 'padhnee', रोज़: 'roz', हिंदी: 'hindee', नहीं: 'naheen',
    आज्ञा: 'aagyaa', स्वयं: 'svayam', मृतप्राय: 'mritpraay', बदनसीब: 'badnaseeb', झाँकने: 'jhaankne', धुँधली: 'dhundhlee', पहुँचकर: 'pahunchkar', अच्छी: 'acchee',
    पढ़ूँगा: 'padhoongaa', कहानियाँ: 'kahaaniyaan', माँ: 'maa', में: 'mein', वह: 'voh', यह: 'yeh', पुराना: 'puraanaa', लंबा: 'lambaa',
  }
  for (const [w, want] of Object.entries(cases)) {
    eq(romanise(w, 'hi-IN').join(''), want)
    eq(romanise(w, 'hi-IN').length, splitWord(w, 'hi-IN').length)
  }
})

test('spells Kannada in English letters', () => {
  const cases = { ಅಮ್ಮ: 'amma', ಕಥೆ: 'kathe', ಕನ್ನಡ: 'kannada', ಬೆಂಗಳೂರು: 'bengalooru', ಅಜ್ಜಿ: 'ajji' }
  for (const [w, want] of Object.entries(cases)) eq(romanise(w, 'kn-IN').join(''), want)
})

test('every word in every built-in book has a spelling, a clip and a meaning', () => {
  const read = (path) => JSON.parse(readFileSync(new URL(`../web/books/${path}`, import.meta.url), 'utf8'))
  for (const id of read('index.json')) {
    const { pages, lang, audio } = read(`${id}/book.json`)
    for (const p of pages) for (const w of wordsOf(p.text, lang)) {
      ok(!romanise(w, lang).includes(null), `${id} ${w}`)
      ok(audio[w] && p.meanings[w], `${id} ${w}`)
    }
  }
})

test('a syllable changes only when all its signs have been shown', () => {
  eq(fadeWord('అమ్మ', new Set(['మ', '్మ']), TE).map((s) => s.isNative), [false, true])
  eq(fadeWord('అమ్మ', new Set(['మ']), TE).map((s) => s.isNative), [false, false])
})

test('chooses signs that complete words first', () => {
  eq(new Set(nextSigns('అమ్మ మా', new Set(), TE, 2)), new Set(['మ', 'ా']))
  eq(new Set(nextSigns('అమ్మ మా', new Set(), TE, 4)), new Set(['మ', 'ా', 'అ', '్మ']))
  eq(nextSigns('మా', new Set(['మ', 'ా']), TE), [])
})

test('measures how much can be read', () => {
  eq(readableShare('అమ్మ మా', new Set(['మ', '్మ']), TE), 1 / 3)
  eq(readableShare('123', new Set(), TE), 0)
})

test('every page of the sample story has whole words in Telugu, the last at least 10', () => {
  const shown = new Set()
  const counts = pages.map((p) => {
    nextSigns(p, shown, TE).forEach((s) => shown.add(s))
    return wordsOf(p).filter((w) => fadeWord(w, shown, TE).every((s) => s.isNative)).length
  })
  eq(pages.length, 5)
  ok(counts.every((c) => c > 0), String(counts))
  ok(counts[4] >= 10, String(counts))
})

test('quiz options are unique, include the answer and use only shown signs', () => {
  const shown = new Set()
  for (const p of pages) {
    const fresh = nextSigns(p, shown, TE)
    fresh.forEach((s) => shown.add(s))
    const quiz = makeQuiz(p, shown, fresh, TE, () => 0.4)
    ok(quiz.length >= 1 && quiz.length <= 4)
    ok(quiz[0].signs.includes(fresh[0]), 'asks about the first new sign first')
    for (const q of quiz) {
      const spellings = q.options.map((o) => `${o.roman} ${o.hint ?? ''}`)
      eq(new Set(spellings).size, spellings.length)
      ok(wordsOf(p).some((w) => splitWord(w, TE).some((s, i) => s === q.text && romanise(w, TE)[i] === q.options[q.answer].roman)), q.text)
      ok(q.signs.every((s) => shown.has(s)))
      for (const o of q.options) ok(o.sign === null || q.signs.includes(o.sign))
    }
  }
  eq(makeQuiz(pages[0], new Set(), ['మ'], TE), [])
})

test('letters spelled the same in English are rivals only when a hint tells them apart', () => {
  const same = (known) => makeQuiz('తా', new Set(['త', 'ా', ...known]), ['త'], TE, () => 0)[0].options.filter((o) => o.roman === 'taa')
  eq(same([]).map((o) => o.hint), [undefined]) // ట has not been met
  eq(new Set(same(['ట']).map((o) => o.hint)), new Set(['tongue on the teeth', 'tongue curled back']))
  eq(new Set(makeQuiz('తె', new Set(['త', 'ె', 'ే']), ['ె'], TE, () => 0)[0].options.map((o) => o.hint)), new Set(['short', 'long', undefined]))
})

test('a quiz spells a syllable the way its word does', () => {
  const right = (text, sign, lang) => {
    const [q] = makeQuiz(text, new Set(signsOf(text, lang)), [sign], lang, () => 0.4)
    return q.options[q.answer].roman
  }
  eq(right('ఉంది', 'ం', TE), 'un')
  eq(right('ముందు', 'ం', TE), 'mun')
  eq(right('ಮುಂದಿನ', 'ಂ', 'kn-IN'), 'mun')
  eq(right('में', 'म', 'hi-IN'), 'mein')
  eq(right('उसमें', 'े', 'hi-IN'), 'mein')
  eq(right('झोंपड़ी', 'झ', 'hi-IN'), 'jhom')
})

test('a letter card spells a syllable the way its page does', () => {
  const sound = (text, s, lang) => soundsIn(text, lang).get(s)?.right
  eq(sound('ఉంది', 'ఉం', TE), 'un')
  eq(sound('ಯಿಂದ', 'ಯಿಂ', 'kn-IN'), 'yin')
  eq(sound('झोंपड़ी', 'झों', 'hi-IN'), 'jhom')
  eq(romanise('जिसमें', 'hi-IN').join(''), 'jismein')
  eq(romanise('मेंढक', 'hi-IN').join(''), 'mendhak')
})

test('a letter is not tested from a word that says it differently', () => {
  const shown = new Set(['व', 'ह', 'न', 'क', 'र'])
  eq(makeQuiz('वह', shown, ['व'], 'hi-IN'), []) // “voh”, though व is “va”
  eq(makeQuiz('वह वन', shown, ['व'], 'hi-IN')[0].text, 'व')
})

test('forgotten letters come back on any page that uses them', () => {
  const known = new Set(['మ', 'ా'])
  eq(lesson('అమ్మ మా', known, new Set(['అ']), TE, ['మ', 'అ']), ['అ']) // a page opened before
  eq(lesson('మా', known, new Set(['అ']), TE, ['మ']), []) // not on this page
  eq(lesson('అమ్మ మా', known, new Set(['్మ']), TE), ['్మ', 'అ']) // first on a new page
  eq(lesson('వి', known, new Set(['ి']), TE, []), []) // వ is not known, so ి could not be shown
  eq(lesson('అమ్మ మా', known, new Set(), TE, ['మ']), [])
  // forgotten letters don't use up the places of new ones
  eq(lesson('అఆఇఈ కగచజ', new Set(), new Set(['అ', 'ఆ', 'ఇ', 'ఈ']), TE), ['అ', 'ఆ', 'ఇ', 'ఈ', 'క', 'గ', 'చ', 'జ'])
})

test('every sign uses only letters its story taught, in words the story never used', () => {
  for (const [id, signs] of [['te-sample', 4], ['hi-sample', 4], ['kn-sample', 4], ['hi-tokri', 3], ['hi-kuan', 3], ['kn-railu', 3]]) {
    const book = JSON.parse(readFileSync(new URL(`../web/books/${id}/book.json`, import.meta.url), 'utf8'))
    const known = new Set()
    for (const p of book.pages) for (const s of nextSigns(p.text, known, book.lang)) known.add(s)
    const words = (text) => tokens(text, book.lang).filter((t) => t.isWord).map((t) => t.text)
    const used = new Set(book.pages.flatMap((p) => words(p.text)))
    eq(book.scenes.length, signs, id)
    for (const { kind, ask, text, meaning } of book.scenes) {
      eq(readableShare(text, known, book.lang), 1, text)
      ok(words(text).some((w) => !used.has(w)), text)
      ok(words(text).every((w) => existsSync(new URL(`../web/books/${id}/audio/${book.audio[w]}`, import.meta.url))), text)
      ok(ask && meaning && existsSync(new URL(`../web/scenes/${kind}.svg`, import.meta.url)), text)
    }
  }
})

test('shows how a letter changes with each vowel', () => {
  const page = ['ది', 'అ', 'ది', 'ద', 'దు', 'న్ది', 'నీ']
  eq(formsOf('ద', page, TE), ['ది', 'దు']) // not the plain letter, and not one written underneath
  eq(formsOf('అ', page, TE), [])
  eq(without('నీ', 'ీ', TE), 'న')
  eq(without('న్నా', '్న', TE), 'నా')
})

test('lists each letter once, in alphabetical order, with the shapes it takes', () => {
  const list = alphabet(['వ', 'ి', 'క', '్క', 'ా', 'అ', '్న'], TE)
  eq(list.map((l) => l.glyph), ['అ', 'క', 'క్న', 'వ']) // న has only been met underneath
  eq(list[1].forms, ['కా', 'కి', 'క్క'])
  eq(list[0].forms, [])
  eq(alphabet([], TE), [])
})

test('a new vowel sign gets no card of its own when a new letter already shows it', () => {
  const cards = letterCards(['వ', 'ి', 'ీ'], ['వ', 'వి', 'కి', 'నీ'], TE)
  eq(cards.map((c) => c.sign), ['వ', 'ీ'])
  eq(cards[0].forms, ['వి'])
  eq(letterCards(['ద', 'ె'], ['దా', 'ది', 'దు', 'దె'], TE), [{ sign: 'ద', forms: ['దె', 'దా', 'ది'] }]) // the new one comes first
})

test('a longer quiz can be asked for', () => {
  const shown = new Set()
  for (const p of pages) for (const s of nextSigns(p, shown, TE)) shown.add(s)
  eq(makeQuiz(pages.join(' '), shown, [...shown], TE, () => 0.4, 8).length, 8)
})

test('checks a spoken sign against what Saaras heard', () => {
  const right = [['వడ', 'వడా.', TE], ['వాన', 'వాణా.', TE], ['కాకినాడ', 'కకినాడ.', TE], ['కాకినాడ', 'కాకినాడ.', TE], ['వాన', 'అది వాన.', TE], ['नासिक', 'नासिक।', 'hi-IN'], ['सपना', 'सप ना।', 'hi-IN'], ['ವಡೆ', 'ವಡೆ.', 'kn-IN']]
  const wrong = [['వడ', 'వాడా.', TE], ['కాకినాడ', 'కకినడ.', TE], ['కాకినాడ', 'కాకినాట.', TE], ['వాన', 'వన.', TE], ['తెనాలి', 'తినాలి.', TE], ['सपना', 'सपनी।', 'hi-IN'], ['सपना', 'सपन।', 'hi-IN'], ['ನದಿ', 'ನಾದಿ.', 'kn-IN'], ['ವಡೆ', '', 'kn-IN'], ['ವಡೆ', 'vade', 'kn-IN']]
  for (const [text, said, lang] of right) ok(saidIt(text, said, lang), `${text} ${said}`)
  for (const [text, said, lang] of wrong) ok(!saidIt(text, said, lang), `${text} ${said}`)
})

test('a text in another script is noticed', () => {
  eq(scriptOf('అమ్మ కథ చెప్పింది. 12'), 'te-IN')
  eq(scriptOf('Page 12 माँ ने कहानी सुनाई।'), 'hi-IN')
  eq(scriptOf('only English, 12'), null)
})

test('a reader’s own text is split at sentence ends and loses no words', () => {
  const words = (n) => Array.from({ length: n }, () => 'అమ్మ').join(' ')
  const all = (pages) => pages.join(' ').split(/\s+/)
  const story = Array.from({ length: 13 }, () => `${words(12)}.`).join(' ')
  const pages = paginate(story, 'te-IN')
  eq(pages.map((p) => p.split(' ').length), [60, 60, 36])
  ok(pages.every((p) => p.endsWith('.')))
  eq(all(pages), story.split(' '))
  for (const long of [words(150), `${words(150)}. ${words(5)}.`]) {
    eq(all(paginate(long, 'te-IN')), long.split(' '))
    ok(paginate(long, 'te-IN').every((p) => p.split(' ').length <= 75))
  }
  eq(paginate('“అమ్మ!” అంది.\n\n12', 'te-IN'), ['“అమ్మ!” అంది.\n\n12'])
})

test('lines broken by the printer are joined, and verses and page numbers are handled', () => {
  const long = 'తెలుగు చదవడం రాదు. ఒక రోజు ఇంట్లో ఒక పాత'
  eq(unwrap(`${long}\nపెట్టె కనిపించింది.\n\n47`), `${long} పెట్టె కనిపించింది.`)
  // prose in a narrow column: joined, but a new paragraph keeps its line
  eq(unwrap('रवि घर आया। उसने एक\nपुराना बक्सा देखा।\nमाँ ने पूछा, “क्या\nहै?”'), 'रवि घर आया। उसने एक पुराना बक्सा देखा।\nमाँ ने पूछा, “क्या है?”')
  eq(unwrap('ఉప్పు కప్పురంబు\nనొక్క పోలికనుండు'), 'ఉప్పు కప్పురంబు\nనొక్క పోలికనుండు')
  eq(unwrap('जब कभी उसे अपनी पूर्वस्थिति की याद आती, फूट-\nफूटकर रोती।\n४७'), 'जब कभी उसे अपनी पूर्वस्थिति की याद आती, फूट-फूटकर रोती।')
})
