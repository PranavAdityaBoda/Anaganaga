// One table per script. Indian scripts share a Unicode layout, so a sign sits
// at the same distance from `base` in each of them.

const consonants = (chars, spellings) =>
  Object.fromEntries([...chars].map((c, i) => [c, spellings.split(' ')[i]]))

const hint = (chars, note) => Object.fromEntries([...chars].map((c) => [c, note]))

// The order languages are listed in, everywhere.
export const ORDER = ['te-IN', 'kn-IN', 'ta-IN', 'hi-IN', 'mr-IN', 'pa-IN']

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
    gya: 'gy', // ज्ञ is said “gya”
    dot: true, // its “n” sign is a dot, not a circle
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
    words: {
      माँ: ['maa'], वह: ['vo', 'h'], यह: ['ye', 'h'], लिए: ['li', 'ye'], स्वयं: ['sva', 'yam'], मृतप्राय: ['mri', 't', 'praa', 'y'], बदनसीब: ['ba', 'd', 'na', 'see', 'b'],
      एक्सप्रेस: ['e', 'ks', 'pre', 's'], पहले: ['pe', 'h', 'le'], पहला: ['pe', 'h', 'laa'], रहने: ['re', 'h', 'ne'],
      कहने: ['ke', 'h', 'ne'], कहकर: ['ke', 'h', 'ka', 'r'], बहने: ['be', 'h', 'ne'], दुःख: ['du', 'kh'], सिंह: ['sin', 'gh'],
    },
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
      व: 'but वह is said “voh”', य: 'but यह is said “yeh”',
      'ड\u093c': 'a quick flap of the tongue, as in लड़का', 'ढ\u093c': 'a quick flap with a breath, as in पढ़ना',
    },
  },
}

// Each language's name in its own script, for the bookshelf.
LANGS['te-IN'].native = 'తెలుగు'
LANGS['hi-IN'].native = 'हिंदी'

// Marathi is written in the same script as Hindi, with a few letters and sounds of its own.
const hi = LANGS['hi-IN']
LANGS['mr-IN'] = {
  ...hi,
  name: 'Marathi',
  native: 'मराठी',
  title: 'मराठी अक्षरे',
  beta: true,
  gya: 'dny', // ज्ञ is said “dnya”
  keepsA: true, // शब्द is said "shabda"
  extraVowel: 'ॲ', // stands apart from the other vowels in Unicode
  dropsAfterN: true, // चांगली is said "chaanglee"
  consonants: { ...hi.consonants, ळ: 'l', ऱ: 'r' },
  vowels: { ...hi.vowels, ऋ: 'ru', ॲ: 'a' },
  vowelSigns: { ...hi.vowelSigns, 'ृ': 'ru', 'ॅ': 'a' },
  words: {
    झाला: ['zaa', 'laa'], झाली: ['zaa', 'lee'], झाले: ['zaa', 'le'], झालास: ['zaa', 'laa', 's'], एकही: ['e', 'ka', 'hee'], हळूहळू: ['ha', 'loo', 'ha', 'loo'],
    एक्सप्रेस: ['e', 'ks', 'pre', 's'], वजीर: ['va', 'zee', 'r'], माझ्याकडे: ['maa', 'jhyaa', 'ka', 'de'],
    त्याच्याजवळ: ['tyaa', 'chyaa', 'ja', 'va', 'l'], आमच्याजवळ: ['aa', 'm', 'chyaa', 'ja', 'va', 'l'],
    उलटीकडून: ['u', 'l', 'tee', 'ka', 'doo', 'n'], सगळ्या: ['sa', 'g', 'lyaa'], सगळ्यात: ['sa', 'g', 'lyaa', 't'],
    सगळ्यांना: ['sa', 'g', 'lyaan', 'naa'], चांगल्या: ['chaan', 'g', 'lyaa'], दुसऱ्या: ['du', 's', 'ryaa'],
    नवऱ्याने: ['na', 'v', 'ryaa', 'ne'], एकुलत्या: ['e', 'ku', 'l', 'tyaa'], जितक्या: ['ji', 't', 'kyaa'],
    तितक्या: ['ti', 't', 'kyaa'], झांथस: ['zaan', 'tha', 's'], झांथसने: ['zaan', 'tha', 's', 'ne'],
  },
  joins: 'क्क ग्य च्च च्या ज्य ट्ट त्त त्या द्ध न्न न्ह प्प ब्द म्ह ल्ल ळ्य व्य श्व ष्ट स्त स्थ',
  changed: { ...hi.changed, 'ज्ञ': 'ज and ञ, said “dnya”', 'ऱ्य': '“r” first: a curl before य' },
  notes: {
    ...hi.notes,
    ...hint('चज', 'in some words the tongue is on the teeth: “ts”, “dz” or “z”'),
    झ: 'often “z”, as in झाला, said “zaalaa”', ...hint('ॲॅ', 'as in “app”, for English words'),
    व: undefined, य: undefined, // the Hindi words these explain aren't Marathi
    ळ: 'retroflex: tongue curled back', ऱ: 'only before य or ह, as in साऱ्या',
  },
}

LANGS['pa-IN'] = {
  name: 'Punjabi',
  native: 'ਪੰਜਾਬੀ',
  title: 'ਪੰਜਾਬੀ ਅੱਖਰ',
  base: 0x0a00,
  beta: true,
  silentA: true,
  dot: true,
  extra: '\u0a70\u0a71', // tippi and addak, which only this script has
  consonants: {
    ...consonants(
      'ਸਹਕਖਗਘਙਚਛਜਝਞਟਠਡਢਣਤਥਦਧਨਪਫਬਭਮਯਰਲਵੜ',
      's h k kh g gh ng ch chh j jh ny t th d dh n t th d dh n p ph b bh m y r l v d',
    ),
    // A dot below makes another letter: ਸ਼ ਖ਼ ਗ਼ ਜ਼ ਫ਼ ਲ਼
    'ਸ\u0a3c': 'sh', 'ਖ\u0a3c': 'kh', 'ਗ\u0a3c': 'g', 'ਜ\u0a3c': 'z', 'ਫ\u0a3c': 'f', 'ਲ\u0a3c': 'l',
  },
  vowels: { ਅ: 'a', ਆ: 'aa', ਇ: 'i', ਈ: 'ee', ਉ: 'u', ਊ: 'oo', ਏ: 'e', ਐ: 'ai', ਓ: 'o', ਔ: 'au' },
  vowelSigns: { 'ਾ': 'aa', 'ਿ': 'i', 'ੀ': 'ee', 'ੁ': 'u', 'ੂ': 'oo', 'ੇ': 'e', 'ੈ': 'ai', 'ੋ': 'o', 'ੌ': 'au' },
  // An “h” after a short vowel changes how that vowel is said.
  words: {
    ਮਾਂ: ['maa'], ਉਹ: ['o', 'h'], ਇਹ: ['e', 'h'], ਬਾਅਦ: ['ba', 'a', 'd'], ਪਹਿਲਾਂ: ['pe', 'h', 'laan'], ਪਹਿਲਾ: ['pe', 'h', 'laa'], ਪਹਿਰਾ: ['pe', 'h', 'raa'],
    ਸ਼ਹਿਰ: ['she', 'ha', 'r'], ਸ਼ਹਿਤੂਤ: ['she', 'h', 'too', 't'], ਰਹਿੰਦਾ: ['re', 'hn', 'daa'], ਰਹਿੰਦੀ: ['re', 'hn', 'dee'], ਰਹਿਣ: ['re', 'h', 'n'],
    ਦੋਸਤ: ['do', 's', 't'], ਏਟੀਐਮ: ['e', 'tee', 'e', 'm'], ਪਾਰਕ: ['paa', 'r', 'k'], ਚਟਪਟਾ: ['cha', 't', 'pa', 'taa'], ਫ਼ਿਲਮ: ['fi', 'l', 'm'],
    ਸਟੇਸ਼ਨ: ['s', 'te', 'sha', 'n'], ਸਕੂਲ: ['s', 'koo', 'l'], ਕਹਿਣਾ: ['ke', 'h', 'naa'], ਆਇਆ: ['aa', 'y', 'aa'],
    ਖਾਇਆ: ['khaa', 'y', 'aa'], ਹੋਇਆ: ['ho', 'y', 'aa'], ਬਣਾਇਆ: ['ba', 'naa', 'y', 'aa'],
  },
  joins: 'ੜ੍ਹ ਨ੍ਹ ਲ੍ਹ ਮ੍ਹ ਰ੍ਹ ਪ੍ਰ ਕ੍ਰ ਗ੍ਰ ਤ੍ਰ ਦ੍ਰ ਸ੍ਰ ਸ੍ਵ',
  endings: { 'ੰ': 'adds “n” or “m”', 'ੱ': 'doubles the next letter', 'ਂ': 'makes the vowel nasal' },
  notes: {
    ...hint('ਤਥਦਧ', 'dental: tongue on the teeth'),
    ...hint('ਟਠਡਢ', 'retroflex: tongue curled back'),
    ...hint('ਣ', 'retroflex nasal: tongue curled back'),
    ...hint('ਙਞ', 'nasal; rare on its own'),
    ...hint('ਘਝਢਧਭ', 'said with a change of pitch, and often without the “h”'),
    ੜ: 'a quick flap of the tongue, as in ਸੜਕ', 'ਲ\u0a3c': 'retroflex: tongue curled back',
    'ਸ\u0a3c': 'but ਸ਼ਹਿਰ is said “shehar”', ਐ: 'but “e” in ਏਟੀਐਮ',
  },
}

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

// A Tamil letter covers several sounds. These six are hard at the start of a word and when doubled,
// and soft between vowels or after a nasal letter: தம்பி is “thambi”, அது is “adhu”.
const HARD = 'கசடதபறஸஷ'
function tamilSound(letter, before, next, dead, syllable) {
  const usual = LANGS['ta-IN'].consonants[letter]
  const after = before?.endsWith('்') ? before[0] : ''
  if (dead) {
    if (letter === next?.[0]) return { ச: 'c', த: 't', ற: 't' }[letter] ?? usual
    return { ங: next ? 'n' : 'ng', ஞ: 'n', ச: 'ch' }[letter] ?? usual
  }
  if (letter === 'ற') return after === 'ன' ? 'dr' : 'r'
  if (after && HARD.includes(after)) return letter === 'ச' ? 'ch' : usual
  if (!before) return usual
  if (!after && syllable === 'பு' && next?.[0] === 'ர') return usual // -puram, as in காஞ்சிபுரம்
  return { க: 'g', ச: after === 'ஞ' ? 'j' : 's', ட: 'd', த: 'dh', ப: 'b' }[letter] ?? usual
}

LANGS['ta-IN'] = {
  name: 'Tamil',
  native: 'தமிழ்',
  title: 'தமிழ் எழுத்துகள்',
  base: 0x0b80,
  beta: true,
  separate: true, // a dot takes away the “a”, and the letters stay side by side
  sound: tamilSound,
  consonants: consonants('கஙசஞடணதநபமயரலவழளறனஜஷஸஹ', 'k ng s ny t n th n p m y r l v zh l r n j sh s h'),
  vowels: { அ: 'a', ஆ: 'aa', இ: 'i', ஈ: 'ee', உ: 'u', ஊ: 'oo', எ: 'e', ஏ: 'e', ஐ: 'ai', ஒ: 'o', ஓ: 'o', ஔ: 'au' },
  vowelSigns: { 'ா': 'aa', 'ி': 'i', 'ீ': 'ee', 'ு': 'u', 'ூ': 'oo', 'ெ': 'e', 'ே': 'e', 'ை': 'ai', 'ொ': 'o', 'ோ': 'o', 'ௌ': 'au' },
  // Borrowed words that start with “b”, “d” or “g”, which Tamil writes with the same letters as “p”, “t” and “k”.
  // ponytail: the common ones only. A stem counts when no vowel sign follows, so தேவை (need) isn't தேவன் (god).
  soft: {
    starts: { k: 'g', t: 'd', th: 'dh', p: 'b' },
    stems: new RegExp(`^(?:${[
      'பஸ் பல்ப் பிஸ்கட் பிரியாணி பீரோ பெல்ட் பேங்க் பேட்டரி பூமி பாஷை பாரத பாரதி பக்த பக்தி புத்தர் புத்தி பிரம்ம பாக்கிய',
      'பயம் பயந் பயப் பயத் பயங் பலம் பலத் பலமா பாகம் பாகத் பாகங்',
      'டாக்டர் டீசல் டிசம்பர் டெல்லி டிரைவர் டிரஸ் டான்ஸ் டஜன் டப்பா',
      'கிராம காந்தி கங்கை கணபதி கணேச கணேஷ் கோபம் கோபத் கோபால கோபுர கோவிந்த கோதுமை கிரக கீத கீதை',
      'தேச தேசிய தேவ தேவி தெய்வ தர்ம தின தீப தூரம் தூரத் துரை துரோக தோசை திசை தியான தயவு தசரா தானம் தானத் தண்டனை',
    ].join(' ').replaceAll(' ', '|')})(?![\u0bbe-\u0bcd])`),
  },
  words: {
    இட்லி: ['i', 'd', 'li'], சென்னை: ['che', 'n', 'nai'], மத்தியஸ்தம்: ['ma', 'dh', 'dhi', 'ya', 's', 'tha', 'm'],
    மகாராஜா: ['ma', 'haa', 'raa', 'jaa'], கம்பெனியிலே: ['ka', 'm', 'pe', 'ni', 'yi', 'le'],
    குடுகுடு: ['ku', 'du', 'ku', 'du'],
  },
  joins: 'க்க ங்க ச்ச ஞ்ச ட்ட ண்ட த்த ந்த ப்ப ம்ப ற்ற ன்ற',
  endings: {},
  notes: {
    க: '“g” inside a word, unless doubled', ச: '“ch” when doubled, “j” after ஞ்', ட: 'tongue curled back, “d” inside a word',
    த: 'tongue on the teeth, “dh” inside a word', ப: '“b” inside a word, unless doubled',
    ற: 'a rolled “r”, “tr” when doubled, “dr” after ன்', ர: 'a light “r”',
    ந: 'tongue on the teeth, mostly starts a word', ன: 'tongue behind the teeth, never starts a word', ண: 'tongue curled back',
    ல: 'like the English “l”', ள: 'tongue curled back', ழ: 'tongue curled back without touching, as in தமிழ்',
    ங: 'nasal, almost always before க', ஞ: 'nasal, mostly before ச',
    ...hint('ஜஷஸஹ', 'for words from other languages'),
    ...hint('எஒெொ', 'short'), ...hint('ஏஓேோ', 'long'),
  },
}
