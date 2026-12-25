// One table per script. Indian scripts share a Unicode layout, so a sign sits
// at the same distance from `base` in each of them.

const consonants = (chars, spellings) =>
  Object.fromEntries([...chars].map((c, i) => [c, spellings.split(' ')[i]]))

const hint = (chars, note) => Object.fromEntries([...chars].map((c) => [c, note]))

export const LANGS = {
  'te-IN': {
    name: 'Telugu',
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
    // For sounds that share an English spelling.
    notes: {
      ...hint('తథదధ', 'tongue on the teeth'),
      ...hint('టఠడఢణళ', 'tongue curled back'),
      ...hint('ఎఒెొ', 'short'),
      ...hint('ఏఓేో', 'long'),
      ...hint('శ', 'a soft “sh”'),
      ...hint('ష', '“sh” with the tongue curled back'),
      ...hint('ఱ', 'an old letter, now usually written ర'),
      ...hint('ఙఞ', 'rare'),
    },
  },
  'hi-IN': {
    name: 'Hindi',
    base: 0x0900,
    beta: false,
    // ponytail: only word splitting works for Hindi so far; spelling comes in Task 17.
    consonants: {},
    vowels: {},
    vowelSigns: {},
  },
}
