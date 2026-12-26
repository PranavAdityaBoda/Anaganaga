// One table per script. Indian scripts share a Unicode layout, so a sign sits
// at the same distance from `base` in each of them.

const consonants = (chars, spellings) =>
  Object.fromEntries([...chars].map((c, i) => [c, spellings.split(' ')[i]]))

const hint = (chars, note) => Object.fromEntries([...chars].map((c) => [c, note]))

export const LANGS = {
  'te-IN': {
    name: 'Telugu',
    title: 'తెలుగు అక్షరాలు',
    base: 0x0c00,
    beta: false,
    consonants: consonants(
      'కఖగఘఙచఛజఝఞటఠడఢణతథదధనపఫబభమయరఱలళవశషసహ',
      'k kh g gh ng ch chh j jh ny t th d dh n t th d dh n p ph b bh m y r r l l v sh sh s h',
    ),
    vowels: {
      అ: 'a', ఆ: 'aa', ఇ: 'i', ఈ: 'ee', ఉ: 'u', ఊ: 'oo', ఋ: 'ru',
      ఎ: 'e', ఏ: 'e', ఐ: 'ai', ఒ: 'o', ఓ: 'o', ఔ: 'au',
    },
    vowelSigns: {
      'ా': 'aa', 'ి': 'i', 'ీ': 'ee', 'ు': 'u', 'ూ': 'oo', 'ృ': 'ru',
      'ె': 'e', 'ే': 'e', 'ై': 'ai', 'ొ': 'o', 'ో': 'o', 'ౌ': 'au',
    },
    // Pairs that are common in real words, for the letter chart.
    joins: 'క్క చ్చ చ్ఛ జ్జ జ్ఞ ట్ట డ్డ ష్ణ త్త స్థ ద్ద ద్ధ న్న ప్ప బ్బ ద్భ మ్మ య్య ప్ర ల్ల ళ్ళ స్వ క్ష స్స',
    // For sounds that share an English spelling.
    notes: {
      ...hint('తథదధ', 'dental: tongue on the teeth'),
      ...hint('టఠడఢళ', 'retroflex: tongue curled back'),
      ...hint('ణ', 'retroflex nasal: tongue curled back'),
      ...hint('ఎఒెొ', 'short'),
      ...hint('ఏఓేో', 'long'),
      ...hint('శ', 'front of the mouth, as in శశి'),
      ...hint('ష', 'retroflex: tongue curled back, as in షట్కోణం'),
      ...hint('ఱ', 'an old letter, now usually written ర'),
      ...hint('ఙ', 'nasal, like “ng” in “song”; rare'),
      ...hint('ఞ', 'nasal, like “ny” in “canyon”; rare'),
    },
  },
  'hi-IN': {
    name: 'Hindi',
    title: 'हिंदी अक्षर',
    base: 0x0900,
    beta: false,
    silentA: true, // राम is said "raam", not "raama"
    joined: true, // consonants join side by side, not one below the other
    consonants: {
      ...consonants(
        'कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसह',
        'k kh g gh ng ch chh j jh ny t th d dh n t th d dh n p ph b bh m y r l v sh sh s h',
      ),
      // A dot below makes another letter: क़ ख़ ग़ ज़ ड़ ढ़ फ़
      'क\u093c': 'q', 'ख\u093c': 'kh', 'ग\u093c': 'g', 'ज\u093c': 'z', 'ड\u093c': 'd', 'ढ\u093c': 'dh', 'फ\u093c': 'f',
    },
    vowels: {
      अ: 'a', आ: 'aa', इ: 'i', ई: 'ee', उ: 'u', ऊ: 'oo', ऋ: 'ri', ए: 'e', ऐ: 'ai', ऑ: 'o', ओ: 'o', औ: 'au',
    },
    vowelSigns: {
      'ा': 'aa', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ॉ': 'o', 'ो': 'o', 'ौ': 'au',
    },
    // Words the rules spell differently from how people say them, one spelling per syllable.
    words: { माँ: ['maa'], में: ['mein'], वह: ['vo', 'h'], यह: ['ye', 'h'], लिए: ['li', 'ye'], स्वयं: ['sva', 'yam'], मृतप्राय: ['mri', 't', 'praa', 'y'], बदनसीब: ['ba', 'd', 'na', 'see', 'b'] },
    joins: 'क्क क्ख ग्य च्च च्छ ज्ज ट्ट ट्ठ ड्ड त्त त्थ त्म द्द द्ध न्न न्त न्द प्प ब्ब म्म ल्ल श्व ष्ट ष्ठ स्त स्थ स्स ह्म',
    // These no longer look like the letters they are made of.
    changed: { 'क्ष': 'क and ष', 'त्र': 'त and र', 'ज्ञ': 'ज and ञ, said “gya”', 'श्र': 'श and र', 'र्क': '“r” first: a hook on top', 'क्र': '“r” second: a slanted line below', 'ट्र': '“r” under a round letter' },
    notes: {
      ...hint('तथदध', 'dental: tongue on the teeth'),
      ...hint('टठडढ', 'retroflex: tongue curled back'),
      ...hint('ण', 'retroflex nasal: tongue curled back'),
      ...hint('ष', 'retroflex: tongue curled back'),
      ...hint('ङञ', 'nasal; rare on its own'),
      ...hint('ऑॉ', 'as in “doctor”, for English words'),
      'ड\u093c': 'a quick flap of the tongue, as in लड़का', 'ढ\u093c': 'a quick flap with a breath, as in पढ़ना',
    },
  },
}

// Each language's name in its own script, for the bookshelf.
LANGS['te-IN'].native = 'తెలుగు'
LANGS['hi-IN'].native = 'हिंदी'

// Kannada has the same letters as Telugu in the same order, 128 places later.
const shift = (text) => text.replace(/[\u0c00-\u0c7f]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x80))
const kannada = (table) => Object.fromEntries(Object.entries(table).map(([k, v]) => [shift(k), v]))
const te = LANGS['te-IN']
LANGS['kn-IN'] = {
  name: 'Kannada',
  native: 'ಕನ್ನಡ',
  title: 'ಕನ್ನಡ ಅಕ್ಷರಗಳು',
  base: 0x0c80,
  beta: true,
  consonants: kannada(te.consonants),
  vowels: kannada(te.vowels),
  vowelSigns: kannada(te.vowelSigns),
  joins: shift(te.joins),
  arkavattu: 'ರ್',
  // ರ್ before another letter is the exception: it is said first but written after.
  changed: { 'ರ್ವ': '“r” is said first but written after ವ', 'ರ್ಮ': '“r” is said first but written after ಮ' },
  notes: {
    ...kannada(te.notes),
    ಶ: 'front of the mouth', ಷ: 'retroflex: tongue curled back', ಱ: 'an old letter, now usually written ರ',
  },
}
