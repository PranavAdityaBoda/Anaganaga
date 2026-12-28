import { deepStrictEqual as eq, ok } from 'node:assert'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import {
  aboutLetters, alphabet, chartConsonants, fadeWord, formsOf, lesson, letterCards, makeQuiz, nextSigns, paginate, readableShare, romanise, saidIt, scriptOf, signText, signsOf, soundsIn, splitWord, typedIt,
  tokens, unwrap, without,
} from '../web/engine.js'
import { LANGS, ORDER } from '../web/languages.js'
import { REAL, SAMPLES } from '../web/signs.js'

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
    पढ़ूँगा: 'padhoongaa', कहानियाँ: 'kahaaniyaan', माँ: 'maa', में: 'mein', वह: 'voh', यह: 'yeh', पहले: 'pehle', दुःख: 'dukh', एक्सप्रेस: 'ekspres', पुराना: 'puraanaa', लंबा: 'lambaa',
  }
  for (const [w, want] of Object.entries(cases)) {
    eq(romanise(w, 'hi-IN').join(''), want)
    eq(romanise(w, 'hi-IN').length, splitWord(w, 'hi-IN').length)
  }
})

test('spells Marathi as it is said, which differs from Hindi', () => {
  const cases = {
    मराठी: 'maraathee', शब्द: 'shabda', पत्र: 'patra', पुस्तक: 'pustak', उघडले: 'ughadle', सगळ्यात: 'saglyaat', माझ्याकडे: 'maajhyaakade', झांथस: 'zaanthas',
    हळूहळू: 'haloohaloo', एकही: 'ekahee', झालास: 'zaalaas', आज्ञा: 'aadnyaa', कृपा: 'krupaa', साऱ्या: 'saaryaa', अक्षरांत: 'aksharaant',
  }
  for (const [w, want] of Object.entries(cases)) eq(romanise(w, 'mr-IN').join(''), want)
})

test('spells Punjabi, where one mark doubles the next letter and another adds “n” or “m”', () => {
  const cases = {
    ਪੰਜਾਬੀ: 'panjaabee', ਇੱਕ: 'ikk', ਚਿੱਠੀ: 'chitthee', ਬੱਚੇ: 'bacche', ਅੱਖਰ: 'akkhar', ਨਿੰਮ: 'nimm', ਨਹੀਂ: 'naheen', ਤੂੰ: 'toon',
    ਪੜ੍ਹਨੀ: 'padhnee', ਪੜ੍ਹ: 'padh', ਆਲ੍ਹਣਾ: 'aalhnaa', ਕਰਦਾ: 'kardaa', ਸ਼ਬਦ: 'shabad', ਰੋਜ਼: 'roz', ਉੱਪਰ: 'uppar', ਬਰਗਰ: 'bargar', ਉਹ: 'oh', ਆਇਆ: 'aayaa', ਸਕੂਲ: 'skool',
  }
  for (const [w, want] of Object.entries(cases)) eq(romanise(w, 'pa-IN').join(''), want)
})

test('spells Tamil, where a letter’s sound depends on its neighbours', () => {
  const cases = {
    தமிழ்: 'thamizh', அம்மா: 'ammaa', பாட்டி: 'paatti', கடிதம்: 'kadidham', பேசுவான்: 'pesuvaan', நன்றாக: 'nandraaga', என்று: 'endru',
    ஒரு: 'oru', வந்தது: 'vandhadhu', புத்தகம்: 'putthagam', பக்கம்: 'pakkam', எங்கே: 'enge', காற்று: 'kaatru', பஞ்சு: 'panju',
    மகிழ்ச்சி: 'magizhcchi', சொல்ல: 'solla', அன்பு: 'anbu', தம்பி: 'thambi', கேட்கலாம்: 'ketkalaam', கற்பனை: 'karpanai', மீண்டும்: 'meendum',
    // borrowed words that start with a soft sound, beside native ones that look alike
    பஸ்ஸில்: 'bassil', டாக்டர்: 'daaktar', பூமியில்: 'boomiyil', கிராமத்தில்: 'giraamatthil', தேசங்கள்: 'dhesangal', தோசை: 'dhosai',
    தேவை: 'thevai', தின்ன: 'thinna', பயணம்: 'payanam', கேட்டான்: 'kettaan', பாட்டு: 'paattu', காஞ்சிபுரம்: 'kaanjipuram', அன்புரை: 'anburai', வேதபுரத்தில்: 'vedhapuratthil',
  }
  for (const [w, want] of Object.entries(cases)) eq(romanise(w, 'ta-IN').join(''), want)
  eq(splitWord('பக்கம்', 'ta-IN'), ['ப', 'க்', 'க', 'ம்']) // Tamil writes its letters side by side
  eq(signsOf('க்', 'ta-IN'), ['க', '்'])
})

test('a Tamil quiz never offers the letter’s other sound as a wrong answer', () => {
  const [item] = makeQuiz('தகவல்', new Set(['க', 'வ', 'த', 'ம', 'ட']), ['க'], 'ta-IN', () => 0)
  eq(item.options[item.answer].roman, 'ga')
  ok(!item.options.some((o) => o.roman === 'ka'))
  eq(soundsIn('பஸ் படம்', 'ta-IN').get('ப').right, 'pa') // “bas” must not teach ப as “ba”
})

test('spells Kannada in English letters', () => {
  const cases = { ಅಮ್ಮ: 'amma', ಕಥೆ: 'kathe', ಕನ್ನಡ: 'kannada', ಬೆಂಗಳೂರು: 'bengalooru', ಅಜ್ಜಿ: 'ajji' }
  for (const [w, want] of Object.entries(cases)) eq(romanise(w, 'kn-IN').join(''), want)
})

test('spells Malayalam in English letters', () => {
  const cases = {
    അമ്മ: 'amma', കത്ത്: 'katthu', വീട്: 'veedu', വീട്ടിൽ: 'veettil', കാറ്റ്: 'kaattu', എന്റെ: 'ente', എൻറെ: 'ente', ഞാൻ: 'njaan', കുഞ്ഞ്: 'kunju',
    മുത്തശ്ശി: 'mutthasshi', രണ്ട്: 'randu', നിങ്ങൾ: 'ningal', പഞ്ചസാര: 'panchasaara', തങ്കം: 'thankam', മഴ: 'mazha', ടീച്ചർ: 'teecchar',
    സ്റ്റേഷൻ: 'steshan', പാഠം: 'paadam', അതു്: 'athu', ബസ്: 'bas', 'ഞാന്\u200d': 'njaan', കൗതുകം: 'kauthukam',
  }
  for (const [w, want] of Object.entries(cases)) eq(romanise(w, 'ml-IN').join(''), want)
  eq(splitWord('അവർ', 'ml-IN'), ['അ', 'വ', 'ർ'])
  eq(scriptOf('ഞാൻ ഒരു കഥ വായിച്ചു.', 'hi-IN'), 'ml-IN')
})

test('spells Gujarati in English letters', () => {
  const cases = { ઘર: 'ghar', બકરી: 'bakree', ચોપડી: 'chopdee', આંખો: 'aankho', રવિએ: 'raviye', જ્ઞાન: 'gnaan', ઋતુ: 'rutu', મિત્ર: 'mitra', ઔષધ: 'aushadh', ફૂલ: 'fool' }
  for (const [w, want] of Object.entries(cases)) eq(romanise(w, 'gu-IN').join(''), want)
  eq(scriptOf('એક હતો ચકો.', 'hi-IN'), 'gu-IN')
})

test('spells Odia in English letters', () => {
  const cases = { ଘର: 'ghara', ଓଡ଼ିଆ: 'odiaa', ପଢ଼ିବା: 'padhibaa', ଏବଂ: 'ebang', ଅକ୍ଷର: 'akhyara', ମାଙ୍କଡ଼: 'maankada', ପଞ୍ଚମୀ: 'panchamee', ସ୍ୱର: 'swara', ଗାଁ: 'gaan', ସ୍କୁଲ: 'skul' }
  for (const [w, want] of Object.entries(cases)) eq(romanise(w.normalize('NFC'), 'or-IN').join(''), want)
  eq(splitWord('ୱ', 'or-IN'), ['ୱ'])
  eq(scriptOf('ଗୋଟିଏ ଗାଁ ଥିଲା।', 'hi-IN'), 'or-IN')
})

test('spells Bengali the way it is said', () => {
  const cases = {
    ঘর: 'ghor', বাংলা: 'baanglaa', কলকাতা: 'kolkaataa', গল্প: 'golpo', বন্ধু: 'bondhu', বাড়ি: 'baari', মেয়ে: 'meye', খাওয়া: 'khaaowaa',
    সত্য: 'shotto', বিশ্ব: 'bissho', স্বর: 'shor', শিক্ষা: 'shikkhaa', জ্ঞান: 'gaen', ব্যাঙ: 'baeng', সন্ধ্যা: 'shondhaa', সকাল: 'shokaal', হঠাৎ: 'hothaat', রাস্তা: 'raastaa',
    দেখল: 'dekhlo', করব: 'korbo', ছিল: 'chhilo', উঠল: 'uthlo', সকল: 'shokol', পাগল: 'paagol', আষাঢ়: 'aashaarho',
  }
  for (const [w, want] of Object.entries(cases)) eq(romanise(w.normalize('NFC'), 'bn-IN').join(''), want)
  eq(splitWord('হঠাৎ', 'bn-IN'), ['হ', 'ঠা', 'ৎ'])
  eq(scriptOf('এক ছিল পাখি।', 'hi-IN'), 'bn-IN')
})

test('the books of a language read in order teach at least nine in ten of its letters', () => {
  const missed = {
    'te-IN': 'ఙఝఞఱ', 'kn-IN': 'ಙಝಱ', 'ta-IN': '', 'hi-IN': 'ङऑ', 'mr-IN': 'ङञ', 'pa-IN': 'ਙਞਲ਼',
    'ml-IN': 'ഝഋഔ', 'gu-IN': 'ઙઍઑ', 'or-IN': 'ୱ', 'bn-IN': 'ঈঊ',
  }
  eq(Object.keys(missed), ORDER)
  const books = JSON.parse(readFileSync(new URL('../web/books/index.json', import.meta.url), 'utf8'))
  for (const [lang, left] of Object.entries(missed)) {
    const known = new Set()
    for (const id of books.filter((b) => b.startsWith(lang.slice(0, 2)))) {
      const { pages } = JSON.parse(readFileSync(new URL(`../web/books/${id}/book.json`, import.meta.url), 'utf8'))
      for (const p of pages) for (const s of nextSigns(p.text, known, lang, 4, p.teach)) known.add(s)
    }
    const { base, vowels } = LANGS[lang]
    const letters = [...chartConsonants(lang), ...Object.keys(vowels)]
    // A letter met only as part of a joined one counts, as ઞ in જ્ઞ.
    const missing = letters.filter((c) => !known.has(c) && !known.has(String.fromCharCode(base + 0x4d) + c))
    eq(missing.join(''), left)
    ok(missing.length <= letters.length / 10, lang)
  }
})

test('Marathi leaves out the dotted letters of Hindi, but can still spell them', () => {
  const dotted = ['क़', 'ख़', 'ग़', 'ज़', 'ड़', 'ढ़', 'फ़'].map((c) => c.normalize('NFC'))
  eq(chartConsonants('hi-IN').filter((c) => dotted.includes(c)), dotted)
  eq(chartConsonants('mr-IN').filter((c) => dotted.includes(c)), [])
  ok(chartConsonants('mr-IN').includes('ऱ'))
  eq(romanise('ज़रा', 'mr-IN').join(''), 'zaraa')
  ok(!aboutLetters('What is the Marathi letter for da?', null).includes('ड\u093c'))
  eq(aboutLetters('How is ड different from ड़?', 'mr-IN'), 'ड is “da” (retroflex: tongue curled back). ड\u093c is “da” (a quick flap of the tongue).')
  eq(aboutLetters('How is ढ different from ढ़?', 'mr-IN'), 'ढ is “dha” (retroflex: tongue curled back). ढ\u093c is “dha” (a quick flap with a breath).')
})

test('every language has its books, in the agreed order', () => {
  const ids = JSON.parse(readFileSync(new URL('../web/books/index.json', import.meta.url), 'utf8'))
  eq(ids.map((id) => id.slice(0, 2)), ORDER.flatMap((l, i) => Array(i < 6 ? 4 : 3).fill(l.slice(0, 2))))
  eq([...ORDER].sort(), Object.keys(LANGS).sort())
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
  for (const [id, signs] of [['te-sample', 4], ['hi-sample', 4], ['kn-sample', 4], ['mr-sample', 4], ['hi-tokri', 3], ['hi-kuan', 3], ['kn-railu', 3], ['pa-sample', 4], ['ta-sample', 4], ['pa-kaan', 3], ['ta-kakkai', 3], ['ta-konangi', 3], ['mr-suruvat', 3], ['mr-isap', 3], ['pa-billi', 3], ['te-chepalu', 3], ['ml-sample', 4], ['ml-mannankatta', 3], ['ml-mothiram', 3], ['gu-sample', 4], ['gu-chako', 3], ['gu-unt', 3], ['or-sample', 4], ['or-mankada', 3], ['or-rebati', 3], ['bn-sample', 4], ['bn-tuntuni', 3], ['bn-tota', 3], ['te-hamsalu', 3], ['kn-rushi', 3], ['ta-avvai', 3], ['hi-dhol', 3], ['mr-chhatri', 3], ['pa-uth', 3]]) {
    const book = JSON.parse(readFileSync(new URL(`../web/books/${id}/book.json`, import.meta.url), 'utf8'))
    const known = new Set()
    for (const p of book.pages) for (const s of nextSigns(p.text, known, book.lang, 4, p.teach)) known.add(s)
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

test('a sign can be typed in English letters the way people spell', () => {
  const right = {
    'te-IN': { రైతుబజార్: 'Rythu Bazar, raitu bajaar, raithubazaar', కాకినాడ: 'kakinada', వడ: 'vada, wada, వడ' },
    'kn-IN': { ಮೈಸೂರು: 'mysuru, mysore', ಕಾಫಿ: 'coffee, kaafi', 'ಕೂರ್ಮಗಿರಿ ಕ್ಷೇತ್ರ': 'kurmagiri kshetra' },
    'ta-IN': { தளபதி: 'thalapathi, dalapathi', கவிதை: 'kavithai, kavidai', சுண்டல்: 'sundal, chundal' },
    'hi-IN': { 'सवारी गाड़ी': 'savari gadi, sawari gari', नासिक: 'nasik, nashik', दीवार: 'deewar, diwar' },
    'mr-IN': { 'महाराष्ट्र पोलीस मुख्यालय': 'maharashtra police mukhyalay', छंद: 'chand, chhand' },
    'pa-IN': { ਪਟਿਆਲਾ: 'patiala, patyala', ਲੱਸੀ: 'lassi, lasi' },
    'ml-IN': { 'കോഫി ഹൗസ്': 'coffee house, kofi haus', നാറാത്ത്: 'narath' },
    'gu-IN': { દહીં: 'dahi, daheen', ગાંધીનગર: 'gandhi nagar' },
    'or-IN': { ଘର: 'ghar, ghara', ବରଗଡ଼: 'bargarh, baragada', କବିତା: 'kavita, kabita' },
    'bn-IN': { হাওড়া: 'howrah, haora', 'বিশুদ্ধ ঘিয়ের': 'bishuddho ghiyer, vishuddha ghier' },
  }
  eq(Object.keys(right), ORDER)
  for (const [lang, signs] of Object.entries(right)) {
    for (const [text, ways] of Object.entries(signs)) for (const w of ways.split(', ')) ok(typedIt(text, w, lang), `${text} ${w}`)
  }
})

test('a wrong word typed for a sign does not match', () => {
  const wrong = { వడ: 'vida, voda, veda, vana, pada, kada, a, 123, ,  , 😀', వాన: 'vina, vada, va', కాకినాడ: 'kakinara, kakinada station, vada' }
  for (const [text, words] of Object.entries(wrong)) for (const w of words.split(',')) ok(!typedIt(text, w, TE), `${text} ${w}`)
  // No sign passes for another in the same language, nor with its first consonant changed.
  const books = JSON.parse(readFileSync(new URL('../web/books/index.json', import.meta.url), 'utf8'))
    .map((id) => JSON.parse(readFileSync(new URL(`../web/books/${id}/book.json`, import.meta.url), 'utf8')))
  for (const lang of ORDER) {
    const signs = [...new Set([REAL[lang], ...books.filter((b) => b.lang === lang).flatMap((b) => b.scenes)].map((s) => s.text))]
    const spelling = (text) => wordsOf(text, lang).map((w) => romanise(w, lang).join('')).join(' ')
    for (const text of signs) {
      ok(typedIt(text, spelling(text), lang), text)
      for (const other of signs) if (other !== text) ok(!typedIt(text, spelling(other), lang), `${text} ${spelling(other)}`)
      const [changed] = [spelling(text).replace(/[^aeiouhy]+/, (c) => (c[0] === 'm' ? 'k' : 'm'))]
      ok(!typedIt(text, changed, lang), `${text} ${changed}`)
    }
  }
})

test('“mother” and the commonest late letters are taught by the page that needs them', () => {
  const by = { 'ta-IN': ['அம்மா', 3], 'hi-IN': ['माँ', 3], 'mr-IN': ['आई', 3], 'pa-IN': ['ਮਾਂ', 3], 'ml-IN': ['അമ്മ', 3], 'gu-IN': ['મા', 3], 'or-IN': ['ମା', 3] }
  const end = { 'gu-IN': 'છે', 'pa-IN': 'ਪੜ੍ਹਿਆ', 'or-IN': 'ବଡ଼' }
  for (const [lang, [word, page]] of Object.entries(by)) {
    const { pages } = JSON.parse(readFileSync(new URL(`../web/books/${lang.slice(0, 2)}-sample/book.json`, import.meta.url), 'utf8'))
    const known = new Set()
    pages.forEach((p, i) => {
      const fresh = nextSigns(p.text, known, lang, 4, p.teach)
      eq(fresh, p.teach)
      fresh.forEach((s) => known.add(s))
      const signs = wordsOf(p.text, lang).flatMap((w) => splitWord(w, lang)).map((s) => signsOf(s, lang))
      for (const s of fresh) ok(signs.some((x) => x.includes(s) && x.every((y) => known.has(y))), `${lang} page ${i + 1} ${s} can be seen`)
      if (i + 1 === page) eq(readableShare(word, known, lang), 1, word)
    })
    if (end[lang]) eq(readableShare(end[lang], known, lang), 1, end[lang])
  }
})

test('someone who skipped the earlier letters still gets letters that show', () => {
  for (const lang of ORDER) {
    const { pages } = JSON.parse(readFileSync(new URL(`../web/books/${lang.slice(0, 2)}-sample/book.json`, import.meta.url), 'utf8'))
    pages.forEach((p, i) => {
      const fresh = nextSigns(p.text, new Set(), lang, 4, p.teach)
      const signs = wordsOf(p.text, lang).flatMap((w) => splitWord(w, lang)).map((s) => signsOf(s, lang))
      ok(fresh.length > 0, `${lang} page ${i + 1}`)
      for (const s of fresh) ok(signs.some((x) => x.includes(s) && x.every((y) => fresh.includes(y))), `${lang} page ${i + 1} ${s}`)
    })
  }
})

test('the wrong choices for a letter sound close to it', () => {
  const shown = new Set(['త'])
  const [{ options }] = makeQuiz('త', shown, ['త'], TE, () => 0.99)
  eq(options.map((o) => o.roman).sort(), ['na', 'ta', 'tha']) // ణ, త and థ are neighbours
})

test('the owl answers questions about letters from our own table', () => {
  eq(aboutLetters('How is ద different from డ?', null), 'ద is “da” (dental: tongue on the teeth). డ is “da” (retroflex: tongue curled back).')
  eq(aboutLetters('How do I tell the two Telugu da letters apart?', null).match(/[దడ] is/g).length, 2)
  eq(aboutLetters('What is ద?', 'te-IN'), aboutLetters('How is ద different from డ?', null)) // names its twin too
  eq(aboutLetters('ર and the number ૨ look the same', 'te-IN'), 'ર is “ra”. ૨ is the number 2.')
  eq(aboutLetters('What does ৩ mean?', null), '৩ is the number 3.')
  eq(aboutLetters('What is the Odia letter for ma?', null), 'ମ is “ma”.')
  eq(aboutLetters('what is ి', TE), 'ి makes the letter before it end in “i”.')
  eq(aboutLetters('What is the “a” letter?', TE), 'అ is “a”.')
  eq(aboutLetters('What is the letter for a?', TE), 'అ is “a”.')
  eq(aboutLetters('How do letters change?', 'bn-IN'), null)
  for (const [ask, lang, sound] of [['What is क्ष?', 'hi-IN', 'ksha'], ['What is ൻ?', 'ml-IN', 'n'], ['How does కా sound?', TE, 'kaa']]) ok(aboutLetters(ask, lang).includes(`is “${sound}”`), ask)
  ok(aboutLetters('How do I tell the da letters apart?', null).startsWith('Which language?'))
  for (const other of ['What does అమ్మ mean?', 'How does the app work?', 'How many letters are in Telugu?', 'Who is Ravi?', 'Which letter should I learn first?', 'Is the letter from his grandmother?', 'Who wrote a letter to Ravi?', 'What happens when I miss a letter twice?', 'Which letter is a good start?', 'What does మా mean?', 'What is అమ్మ?']) eq(aboutLetters(other, TE), null, other)
})

test('a word typed with an invisible joiner matches what Saaras writes', () => {
  ok(saidIt('గౌతమి ఎక్స్‌ప్రెస్', 'గౌతమి ఎక్స్ప్రెస్.', TE))
})

test('every language ends its practice with a photo of a real sign', () => {
  for (const lang of ORDER) {
    const { file, clip, ask, text, meaning } = REAL[lang]
    ok(ask && meaning && saidIt(text, `${text}.`, lang), text)
    for (const f of [file, clip]) ok(existsSync(new URL(`../web/signs/${f}`, import.meta.url)), f)
  }
  for (const { file, box: [x, y, w, h] } of Object.values(SAMPLES)) {
    ok(x + w <= 1 && y + h <= 1 && existsSync(new URL(`../web/signs/${file}`, import.meta.url)), file)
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
  eq(scriptOf('आईने पत्र वाचले.', 'mr-IN'), 'mr-IN') // the reader chose Marathi, which shares its script with Hindi
  eq(scriptOf('माँ ने कहानी सुनाई।', 'hi-IN'), 'hi-IN')
  eq(scriptOf('हे माझे पुस्तक आहे.', 'te-IN'), 'mr-IN') // only Marathi has these words
  eq(scriptOf('అమ్మ కథ చెప్పింది.', 'mr-IN'), 'te-IN')
  eq(scriptOf('ਮਾਂ ਨੇ ਕਹਾਣੀ ਸੁਣਾਈ।', 'hi-IN'), 'pa-IN')
  eq(scriptOf('அம்மா கதை சொன்னாள்.', 'hi-IN'), 'ta-IN')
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

test('index.html loads every script at once', () => {
  const page = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8')
  const scripts = readdirSync(new URL('../web/', import.meta.url)).filter((f) => f.endsWith('.js') && f !== 'start.js')
  // The start links are in the page itself, so they show before the books load.
  eq([...page.matchAll(/class="action" href="#\/(\w+)-sample\/1"/g)].map((m) => `${m[1]}-IN`), ORDER)
  eq([...page.matchAll(/modulepreload" href="([^"]+)"/g)].map((m) => m[1]).sort(), scripts.sort())
})

test('a sign keeps its own words and drops what Sarvam says about the photo', () => {
  eq(signText('This image shows a board that reads "हॉलीडे स्पेशल" in Hindi.\n\nजबलपुर 11450 कटड़ा\n\n12193', 'hi-IN'), 'जबलपुर कटड़ा')
  eq(signText('తిరుపతి 12733 CDO/TPTY హౌరా\nధర 25', 'te-IN'), 'తిరుపతి హౌరా\nధర 25')
  eq(signText('ਇਹ ਤਸਵੀਰ ਇੱਕ ਬੋਰਡ ਦੀ ਹੈ।\nਚੀਮਾ\nਚੀਮਾ', 'pa-IN'), 'ਚੀਮਾ')
  eq(signText('41-48', 'te-IN'), '')
  // English on the same line goes, and the Indian words stay
  eq(signText('Bata బాటా', 'te-IN'), 'బాటా')
  eq(signText('MEDICAL मेडिकल\nHotel', 'hi-IN'), 'मेडिकल')
  eq(signText('The photo shows "सहारनपुर जं."', 'hi-IN'), '')
  eq(signText('Yellow railway board with black letters that say "सहारनपुर" near a platform', 'hi-IN'), '')
  eq(signText('A yellow board that says "విజయవాడ"', 'te-IN'), '')
  eq(signText('Board reads: “విజయవాడ”', 'te-IN'), '')
  // Boards keep these letters side by side, and Sarvam's reply stacks them
  eq(signText('గౌతమి ఎక్స్ప్రెస్', 'te-IN'), 'గౌతమి ఎక్స్\u200Cప్రెస్')
  eq(signText('గౌతమి ఎక్స్\u200Cప్రెస్', 'te-IN'), 'గౌతమి ఎక్స్\u200Cప్రెస్')
})

test('addak with nothing after it to double', () => {
  eq(romanise('ਸੱ', 'pa-IN'), ['sa'])
  eq(romanise('ਇੱਕ', 'pa-IN').join(''), 'ikk')
})

test('Marathi drops the “a” after an n sound and has a letter for “app”', () => {
  eq(romanise('चांगली', 'mr-IN').join(''), 'chaanglee')
  eq(romanise('ॲप', 'mr-IN').join(''), 'ap')
  eq(romanise('कॅमेरा', 'mr-IN').join(''), 'kameraa')
})

test('letters that sound the same are never rival answers', () => {
  const pairs = [['bn-IN', 'সে', 'শ'], ['bn-IN', 'ন', 'ণ'], ['bn-IN', 'জ', 'য'], ['or-IN', 'ଜ', 'ଯ']]
  for (const [lang, syllable, twin] of pairs) {
    const met = new Set([...signsOf(syllable, lang), twin])
    const [item] = makeQuiz(syllable, met, [signsOf(syllable, lang)[0]], lang, () => 0)
    eq(new Set(item.options.map((o) => o.roman)).size, item.options.length, `${syllable} and ${twin}`)
  }
  // ই and ঈ are spelled “i” and “ee”, and said the same.
  const [ki] = makeQuiz('কি', new Set(['ক', 'ি', 'ী']), ['ি'], 'bn-IN', () => 0)
  ok(!ki.options.some((o) => o.roman === 'kee'))
})

test('a letter that never takes a vowel has no other shapes', () => {
  eq(alphabet(['ർ', 'ാ', 'ം', '്'], 'ml-IN').find((l) => l.sign === 'ർ').forms, [])
  eq(alphabet(['ৎ', 'া'], 'bn-IN').find((l) => l.sign === 'ৎ').forms, [])
})

test('loanwords and names in the new languages are spelled as they are said', () => {
  eq(romanise('র‍্যালি', 'bn-IN').join(''), 'raeli')
  eq(romanise('কার্য', 'bn-IN').join(''), 'kaarjo')
  eq(romanise('ગાંધીનગર', 'gu-IN').join(''), 'gaandheenagar')
  ok(saidIt('കോഫി ഹൗസ്', 'കോഫി ഹൌസ്', 'ml-IN'))
})
