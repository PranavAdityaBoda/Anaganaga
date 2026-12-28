// One table per script. Indian scripts share a Unicode layout, so a sign sits
// at the same distance from `base` in each of them.

const consonants = (chars, spellings) =>
  Object.fromEntries([...chars].map((c, i) => [c, spellings.split(' ')[i]]))

const hint = (chars, note) => Object.fromEntries([...chars].map((c) => [c, note]))

// The order languages are listed in, everywhere.
export const ORDER = ['te-IN', 'kn-IN', 'ta-IN', 'hi-IN', 'mr-IN', 'pa-IN', 'ml-IN', 'gu-IN', 'or-IN', 'bn-IN']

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
  // Hindi's dotted letters aren't in the Marathi alphabet. They keep a sound for names and Hindi words on a reader's own page.
  loans: Object.keys(hi.consonants).filter((c) => c.endsWith('\u093c')),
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
    'ड\u093c': 'a quick flap of the tongue', 'ढ\u093c': 'a quick flap with a breath',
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

// A few Malayalam letters change their sound with their neighbours: ട is “t” in ടീച്ചർ and “d” in വീട്.
function malayalamSound(letter, before, next, _, syllable) {
  const usual = LANGS['ml-IN'].consonants[letter]
  if (letter === 'ട' || letter === 'ഠ') return (/്[ക-ഹ]/.test(syllable) ? syllable.startsWith('ണ്ട') : before) ? 'd' : usual
  if (letter === 'റ') return /^(സ്)?റ്റ|^ന്റ/.test(syllable) || before?.startsWith('ൻ') ? 't' : usual
  if (letter === 'ങ') return /^ങ്[ക-ഘ]/.test(syllable) ? 'n' : usual
  if (letter === 'ഞ') return /^ഞ്[ച-ഝ]/.test(syllable) ? 'n' : usual
  return usual
}

LANGS['ml-IN'] = {
  name: 'Malayalam',
  native: 'മലയാളം',
  title: 'മലയാളം അക്ഷരങ്ങൾ',
  base: 0x0d00,
  beta: true,
  sound: malayalamSound,
  extra: '\u0d57', // the “au” sign in use today
  extraVowel: 'ൺ-ൿ', // the chillu letters stand alone, like vowels do
  chillu: { ൺ: 'n', ൻ: 'n', ർ: 'r', ൽ: 'l', ൾ: 'l', ൿ: 'k' },
  endsInU: true, // കത്ത് is said “katthu”
  consonants: consonants(
    'കഖഗഘങചഛജഝഞടഠഡഢണതഥദധനപഫബഭമയരറലളഴവശഷസഹ',
    'k kh g gh ng ch chh j jh nj t th d dh n th th d dh n p f b bh m y r r l l zh v sh sh s h',
  ),
  vowels: { അ: 'a', ആ: 'aa', ഇ: 'i', ഈ: 'ee', ഉ: 'u', ഊ: 'oo', ഋ: 'ru', എ: 'e', ഏ: 'e', ഐ: 'ai', ഒ: 'o', ഓ: 'o', ഔ: 'au' },
  vowelSigns: { 'ാ': 'aa', 'ി': 'i', 'ീ': 'ee', 'ു': 'u', 'ൂ': 'oo', 'ൃ': 'ru', 'െ': 'e', 'േ': 'e', 'ൈ': 'ai', 'ൊ': 'o', 'ോ': 'o', 'ൌ': 'au', 'ൗ': 'au' },
  // Borrowed words that end without the short “u”.
  words: { ബസ്: ['ba', 's'], പോലീസ്: ['po', 'lee', 's'], ഹൗസ്: ['hau', 's'], പേജ്: ['pe', 'j'], എക്സ്പ്രസ്: ['e', 'ks', 'pra', 's'] },
  joins: 'ക്ക ങ്ക ങ്ങ ച്ച ഞ്ച ഞ്ഞ ട്ട ണ്ട ണ്ണ ത്ത ന്ത ന്ദ ന്ന പ്പ മ്പ മ്മ യ്യ ല്ല ള്ള വ്വ റ്റ ന്റ',
  changed: { 'ക്ഷ': 'ക and ഷ', 'പ്ര': '“r” second: a hook in front', 'ക്യ': '“y” second: a tail at the end', 'ക്വ': '“v” second: a small mark at the end' },
  notes: {
    ...hint('തഥദധ', 'dental: tongue on the teeth'),
    ...hint('ഡഢ', 'retroflex: tongue curled back'),
    ...hint('ടഠ', 'retroflex: tongue curled back, “d” inside a word'),
    ...hint('ണൺ', 'retroflex nasal: tongue curled back'),
    ...hint('ളൾ', 'tongue curled back'),
    ...hint('ലൽ', 'like the English “l”'),
    ഴ: 'tongue curled back without touching, as in മഴ',
    ര: 'a light “r”', റ: 'a rolled “r”, “tt” when doubled',
    ശ: 'front of the mouth', ഷ: 'retroflex: tongue curled back',
    ങ: 'nasal, like “ng” in “song”', ഞ: 'nasal, like “ny” in “canyon”',
    ...hint('എഒെൊ', 'short'), ...hint('ഏഓേോ', 'long'),
    'ൌ': 'the older shape', ൿ: 'rare', '\u0d4d': 'a very short “u” at the end of a word',
  },
}

LANGS['gu-IN'] = {
  name: 'Gujarati',
  native: 'ગુજરાતી',
  title: 'ગુજરાતી અક્ષરો',
  base: 0x0a80,
  beta: true,
  silentA: true, // ઘર is said “ghar”
  dropsAfterN: true,
  dot: true,
  joined: true,
  consonants: consonants(
    'કખગઘઙચછજઝઞટઠડઢણતથદધનપફબભમયરલળવશષસહ',
    'k kh g gh ng ch chh j jh ny t th d dh n t th d dh n p f b bh m y r l l v sh sh s h',
  ),
  vowels: { અ: 'a', આ: 'aa', ઇ: 'i', ઈ: 'ee', ઉ: 'u', ઊ: 'oo', ઋ: 'ru', ઍ: 'e', એ: 'e', ઐ: 'ai', ઑ: 'o', ઓ: 'o', ઔ: 'au' },
  vowelSigns: { 'ા': 'aa', 'િ': 'i', 'ી': 'ee', 'ુ': 'u', 'ૂ': 'oo', 'ૃ': 'ru', 'ૅ': 'e', 'ે': 'e', 'ૈ': 'ai', 'ૉ': 'o', 'ો': 'o', 'ૌ': 'au' },
  glide: /[િીઇઈ]એ$/, // રવિએ is said “raviye”
  words: { એક્સપ્રેસ: ['e', 'ks', 'pre', 's'], ગાંધીનગર: ['gaan', 'dhee', 'na', 'ga', 'r'] },
  joins: 'ક્ક ખ્ય ગ્ય ચ્ચ ચ્છ જ્ય ટ્ટ ડ્ય ણ્ય ત્ત ત્ય ધ્ય ન્ન ન્ય પ્પ બ્દ મ્મ લ્લ લ્ય વ્ય શ્ક સ્ત સ્થ સ્ય',
  changed: {
    'ક્ષ': 'ક and ષ', 'ત્ર': 'ત and ર', 'જ્ઞ': 'જ and ઞ, said “gna”', 'શ્ર': 'શ and ર', 'દ્ધ': 'દ and ધ', 'દ્ય': 'દ and ય', 'હ્ય': 'હ and ય',
    'ર્ક': '“r” first: a hook on top', 'ક્ર': '“r” second: a slanted line below',
  },
  notes: {
    ...hint('તથદધ', 'dental: tongue on the teeth'),
    ...hint('ટઠડઢ', 'retroflex: tongue curled back'),
    ...hint('ણ', 'retroflex nasal: tongue curled back'),
    ...hint('ળ', 'tongue curled back'), ...hint('લ', 'like the English “l”'),
    ...hint('શ', 'front of the mouth'), ...hint('ષ', 'retroflex: tongue curled back'),
    ...hint('ઙઞ', 'nasal; almost never on its own'),
    ...hint('ઍૅ', 'as in “app”, for English words'), ...hint('ઑૉ', 'as in “doctor”, for English words'),
  },
}

// In Odia the “a” of a consonant is always said: ଘର is “ghara”. କ୍ଷ is said “khya”.
function odiaSound(letter, before, next, _, syllable) {
  if (letter === 'ଷ' && syllable.startsWith('କ୍ଷ')) return 'hy'
  if (/^(ଙ୍[କ-ଘ]|ଞ୍[ଚ-ଝ])/.test(syllable) && letter === syllable[0]) return 'n'
  return LANGS['or-IN'].consonants[letter]
}

LANGS['or-IN'] = {
  name: 'Odia',
  native: 'ଓଡ଼ିଆ',
  title: 'ଓଡ଼ିଆ ଅକ୍ଷର',
  base: 0x0b00,
  beta: true,
  sound: odiaSound,
  ng: true, // ଏବଂ is said “ebang”
  nasal: true,
  gya: 'gy',
  words: { ସ୍କୁଲ: ['sku', 'l'] },
  same: ['ଯଜ', 'ଶଷସ'],
  extraConsonant: 'ୱ', // stands apart from the other letters in Unicode
  consonants: {
    ...consonants(
      'କଖଗଘଙଚଛଜଝଞଟଠଡଢଣତଥଦଧନପଫବଭମଯୟରଲଳଶଷସହୱ',
      'k kh g gh ng ch chh j jh ny t th d dh n t th d dh n p ph b bh m j y r l l sh sh s h w',
    ),
    // A dot below makes another letter: ଡ଼ ଢ଼
    'ଡ\u0b3c': 'd', 'ଢ\u0b3c': 'dh',
  },
  vowels: { ଅ: 'a', ଆ: 'aa', ଇ: 'i', ଈ: 'ee', ଉ: 'u', ଊ: 'oo', ଋ: 'ru', ଏ: 'e', ଐ: 'ai', ଓ: 'o', ଔ: 'au' },
  vowelSigns: { 'ା': 'aa', 'ି': 'i', 'ୀ': 'ee', 'ୁ': 'u', 'ୂ': 'oo', 'ୃ': 'ru', 'େ': 'e', 'ୈ': 'ai', 'ୋ': 'o', 'ୌ': 'au' },
  joins: 'କ୍କ ଖ୍ୟ ଙ୍କ ଙ୍ଗ ଚ୍ଚ ଞ୍ଚ ଞ୍ଜ ଣ୍ଟ ଣ୍ଡ ତ୍ୟ ଦ୍ଧ ନ୍ତ ନ୍ଦ ନ୍ଧ ନ୍ନ ପ୍ର ବ୍ଦ ମ୍ବ ମ୍ଭ ଲ୍ଲ ଶ୍ୱ ଷ୍ଟ ଷ୍ଠ ସ୍ତ ସ୍ୱ',
  changed: { 'କ୍ଷ': 'କ and ଷ, said “khya”', 'ଜ୍ଞ': 'ଜ and ଞ, said “gya”', 'ତ୍ର': 'ତ and ର', 'ର୍କ': '“r” first: a hook on top', 'କ୍ୟ': '“y” second: a tail at the end' },
  endings: { 'ଂ': 'adds “ng”', 'ଁ': 'said through the nose', 'ଃ': 'a light “h”' },
  notes: {
    ...hint('ତଥଦଧ', 'dental: tongue on the teeth'),
    ...hint('ଟଠଡଢ', 'retroflex: tongue curled back'),
    ...hint('ଣ', 'retroflex nasal: tongue curled back'),
    ...hint('ଳ', 'tongue curled back'), ...hint('ଲ', 'like the English “l”'),
    ...hint('ଶଷ', 'often said like “s”'),
    ...hint('ଙଞ', 'nasal; rare on its own'),
    ଯ: 'starts a word', ଜ: 'the usual “j”', ୟ: 'inside a word', ୱ: 'mostly under another letter',
    'ଡ\u0b3c': 'a quick flap of the tongue, as in ଓଡ଼ିଆ', 'ଢ\u0b3c': 'a quick flap with a breath, as in ପଢ଼ିବା',
  },
}

// Joined Bengali letters are often not said the way they are written: a য or ব at the end of a join
// doubles the letter before it, and is silent at the start of a word. সত্য is “shotto”, স্বর is “shor”.
const twice = (sound) => (sound === 'sh' ? 'ssh' : sound[0] + sound)
function bengaliBlend(letters, vowel, first, syllable) {
  // র‍্যালি, “rally”: an invisible joiner keeps the র whole, so it isn't the “rj” of কার্য.
  if (syllable.startsWith('র\u200d')) return `r${vowel === 'aa' || vowel === 'o' ? 'ae' : vowel}`
  const { consonants } = LANGS['bn-IN']
  const text = letters.join('')
  if (text.startsWith('ক্ষ'.replace('্', ''))) return (first ? 'kh' : 'kkh') + vowel
  if (text === 'জঞ') return first ? `g${vowel === 'aa' ? 'ae' : vowel}` : `gg${vowel}`
  if (text === 'হয') return `jjh${vowel}`
  if (text === 'হন' || text === 'হণ' || text === 'হম' || text === 'হল') return `${consonants[letters[1]]}h${vowel}`
  let list = [...letters]
  const end = list.at(-1)
  const above = list.at(-2)
  let double = false
  const quiet = above !== 'র' && (end === 'য'
    || (end === 'ব' && 'শসতথদধজটকষ'.includes(above)) || (end === 'ম' && 'শষসতদক'.includes(above)))
  if (quiet) {
    list = list.slice(0, -1)
    double = !first && list.length === 1
    if (first && end === 'য' && (vowel === 'aa' || vowel === 'o')) vowel = 'ae'
  }
  const sounds = list.map((c, i) => {
    if (c === 'ঞ' && 'চছজঝ'.includes(list[i + 1])) return 'n'
    if (c === 'স' && list.length > 1) return 's'
    if (c === 'শ' && 'রল'.includes(list[i + 1])) return 's'
    return consonants[c]
  })
  const start = double ? twice(sounds[0]) : sounds.join('').replace(/^chchh?/, (s) => s.slice(0, 1) + s.slice(2))
  return start + vowel
}

// After ও the letter য় is said “w”: যাওয়া is “jaaowaa”.
const bengaliSound = (letter, before) =>
  letter === 'য\u09bc' && before?.endsWith('ও') ? 'w' : LANGS['bn-IN'].consonants[letter]

LANGS['bn-IN'] = {
  name: 'Bengali',
  native: 'বাংলা',
  title: 'বাংলা অক্ষর',
  base: 0x0980,
  beta: true,
  inherent: 'o', // ঘর is said “ghor”
  silentA: true,
  keepsA: true, // গল্প is said “golpo”
  dropsAfterN: true,
  // Words that keep their last “o”: past, future and “used to” verbs, a few common words, and words in -হ and -িয়.
  // ponytail: the common verbs only. Another one loses its last “o” in English letters.
  open: new RegExp(`(?:^(?:${[
    '.*ছিল', '(?:গে|এ|দি|নি|হ|পে|খে|র|রই|গাই|চাই)ল', '(?:যে|খে|পে|দি|নি|হ|গাই|চাই)ত', '(?:যা|খা|পা|দে|নে|হ|হবে|রইব)ব',
    '[অ-হ].*[ক-হ\u09bc]ল(?<!সকল|কমল|সরল|তরল|নকল|দখল|ফসল|আসল|জঙ্গল|মঙ্গল|পাগল|শিকল|দুর্বল|বাদল|কাজল|আঁচল)', 'উঠল', 'আনল', 'বানাল', 'পাঠাল',
    '(?:কর|বল|দেখ|থাক|পড\u09bc|চল|আন|রাখ|শুন|লিখ|শিখ|উড\u09bc|ভাব|খুঁজ)[তবছ]', 'লাফাত',
    'ক?ত', 'যত', 'তত', 'এত', 'মত', 'শত', 'গত', 'বড\u09bc', 'ছোট', 'ভাল', 'কাল', 'যেন', 'কেন', 'তব', 'মৃত', 'নত', 'মৌন',
  ].join('|')})$)|[হঢ]\u09bc?$|[িীৃ]য\u09bc$`),
  sound: bengaliSound,
  blend: bengaliBlend,
  same: ['নণ', 'জয', 'শষস', 'ইঈ', 'িী', 'উঊ', 'ুূ'],
  ng: true,
  extraVowel: 'ৎ', // “t” with no vowel stands alone, like vowels do
  chillu: { ৎ: 't' },
  consonants: {
    ...consonants(
      'কখগঘঙচছজঝঞটঠডঢণতথদধনপফবভমযরলশষসহ',
      'k kh g gh ng ch chh j jh n t th d dh n t th d dh n p f b bh m j r l sh sh sh h',
    ),
    // A dot below makes another letter: ড় ঢ় য়
    'ড\u09bc': 'r', 'ঢ\u09bc': 'rh', 'য\u09bc': 'y',
  },
  vowels: { অ: 'o', আ: 'aa', ই: 'i', ঈ: 'ee', উ: 'u', ঊ: 'oo', ঋ: 'ri', এ: 'e', ঐ: 'oi', ও: 'o', ঔ: 'ou' },
  vowelSigns: { 'া': 'aa', 'ি': 'i', 'ী': 'ee', 'ু': 'u', 'ূ': 'oo', 'ৃ': 'ri', 'ে': 'e', 'ৈ': 'oi', 'ো': 'o', 'ৌ': 'ou' },
  words: { এক্সপ্রেস: ['e', 'ks', 'pre', 's'], চকচকে: ['cho', 'k', 'cho', 'ke'], এখনই: ['e', 'kho', 'n', 'i'], তখনই: ['to', 'kho', 'n', 'i'] },
  joins: 'ক্ক ঙ্ক ঙ্গ চ্চ চ্ছ ঞ্চ ঞ্জ জ্জ ট্ট ণ্ট ণ্ড ত্ত দ্দ দ্ধ ন্ত ন্দ ন্ধ ন্ন প্ত প্প ব্দ ব্ব ম্ব ম্ভ ম্ম ল্প ল্ল শ্চ ষ্ট ষ্ঠ স্ত স্থ',
  changed: {
    'ক্ষ': 'ক and ষ, said “kh”', 'জ্ঞ': 'জ and ঞ, said “g”', 'ত্র': 'ত and র', 'ক্র': 'ক and র', 'ক্ত': 'ক and ত', 'হ্ম': 'হ and ম', 'ষ্ণ': 'ষ and ণ',
    'র্ক': '“r” first: a hook on top', 'প্র': '“r” second: a wave below', 'ত্য': '“y” second: doubles the letter before it',
  },
  endings: { 'ং': 'adds “ng”', 'ঁ': 'said through the nose', 'ঃ': 'a light “h”' },
  notes: {
    ...hint('তথদধ', 'dental: tongue on the teeth'),
    ...hint('টঠডঢ', 'retroflex: tongue curled back'),
    ...hint('ন', 'the usual “n”'), ...hint('ণ', 'said the same as ন today'),
    ...hint('শষ', 'said the same: “sh”'), ...hint('স', '“sh” too, but “s” in স্ত and স্থ'),
    ...hint('জ', 'the usual “j”'), ...hint('য', 'said the same as জ'),
    ঙ: 'nasal, like “ng” in “song”', ঞ: 'nasal; almost never on its own',
    ...hint('অ', 'as in “hot”'), ...hint('ওো', 'as in “go”'),
    ...hint('ইি', 'the usual “i”'), ...hint('ঈী', 'said the same as ই today'),
    ...hint('উু', 'the usual “u”'), ...hint('ঊূ', 'said the same as উ today'),
    এ: 'but “ae” in some words, as in এক', র: 'a light “r”',
    'ড\u09bc': 'a quick flap of the tongue, as in বাড়ি', 'ঢ\u09bc': 'a quick flap with a breath; rare', 'য\u09bc': '“w” after ও', ৎ: '“t” with no vowel after it',
  },
}
