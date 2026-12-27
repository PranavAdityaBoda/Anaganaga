// Photos of real signs from Wikimedia Commons. Where they come from is in content/SOURCES.md.
import { el } from './dom.js'

const COMMONS = 'https://commons.wikimedia.org/wiki/File:'
const BY_SA_3 = ['CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0']
const CC0 = ['CC0', 'https://creativecommons.org/publicdomain/zero/1.0/']

// To try on the page where readers add their own. `box` is around the sign: left, top, width and height, from 0 to 1.
// Any `meanings` or `translation` here are ours, and are shown in place of Sarvam’s.
export const SAMPLES = {
  'te-IN': { file: 'te-try.jpg', box: [0.07, 0.43, 0.9, 0.26], by: 'Adityamadhav83', licence: BY_SA_3, page: 'Goutami_Express_Sign_board_in_Telugu_01.jpg',
    meanings: { గౌతమి: 'Gautami, a name for the Godavari river' } },
  'ta-IN': { file: 'ta-try.jpg', box: [0.07, 0, 0.86, 0.7], by: 'த*உழவன்', licence: BY_SA_3, page: 'Police_station(NAME_BOARD)TAMILNADU39INDIA.jpg' },
  'hi-IN': { file: 'hi-try.jpg', box: [0.15, 0.17, 0.66, 0.56], by: 'Pareekabhijay', licence: ['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0'], page: '12205_Nanda_Devi_AC_express_-_Train_board.jpg' },
  'pa-IN': { file: 'pa-try.jpg', box: [0.34, 0.14, 0.62, 0.72], by: 'D.aspis9394', licence: BY_SA_3, page: 'Aloona_Tola_Sign_board_near_house_of_D.Aspis.JPG',
    // All names of places, which Sarvam has little to say about.
    translation: 'Aloona Tola, Payal, Cheema',
    meanings: { ਅਲੂਣਾ: 'part of “Aloona Tola”, the name of a place', ਤੋਲਾ: 'part of “Aloona Tola”, the name of a place', ਪਾਇਲ: 'Payal, the name of a place', ਚੀਮਾ: 'Cheema, the name of a place' } },
}

// The last sign in each language’s practice. Someone typed in the words, so nothing has to read the photo.
export const REAL = {
  'te-IN': { file: 'te.jpg', clip: 'te.mp3', height: 238, ask: 'What is this place? Read the big word.', text: 'రైతుబజార్', meaning: 'Rythu Bazar, a farmers’ market', by: 'Khyathi Kancharla', licence: CC0, page: 'Raitubazar_krishnalanka.jpg' },
  'kn-IN': { file: 'kn.jpg', clip: 'kn.mp3', ask: 'Where does the arrow point? Read the red words.', text: 'ಕೂರ್ಮಗಿರಿ ಕ್ಷೇತ್ರ', meaning: 'Kurmagiri Kshetra. A kshetra is a holy place.', by: 'Sathyanveshane', licence: CC0, page: 'Kurmagiri_kshetra_sign_board.jpg' },
  'ta-IN': { file: 'ta.jpg', clip: 'ta.mp3', ask: 'Which place is this?', text: 'ஆலம்பட்டு', meaning: 'Alampattu, the name of a place', by: 'Staravindan', licence: BY_SA_3, page: 'Alampattu_South_Entrance.jpg' },
  'hi-IN': { file: 'hi.jpg', clip: 'hi.mp3', ask: 'What kind of train is this? Read the big red words.', text: 'सवारी गाड़ी', meaning: 'Passenger train', by: 'Santulan Mahanta', licence: ['CC BY 2.0', 'https://creativecommons.org/licenses/by/2.0'], page: '6_coacher_was_powered_by_WDM3A._Does_it_need_so_much_power_-_Flickr_-_Dr._Santulan_Mahanta.jpg' },
  'mr-IN': { file: 'mr.jpg', clip: 'mr.mp3', ask: 'Whose building is this?', text: 'महाराष्ट्र पोलीस मुख्यालय', meaning: 'Maharashtra Police Headquarters', by: 'महाराष्ट्रीयन', licence: BY_SA_3, page: 'Marathi_sign_board.JPG' },
  'pa-IN': { file: 'pa.jpg', clip: 'pa.mp3', ask: 'Which station is this?', text: 'ਅਨੰਦਪੁਰ ਸਾਹਿਬ', meaning: 'Anandpur Sahib, a town in Punjab', by: 'Gurtej Chauhan', licence: BY_SA_3, page: 'ਅਨੰਦਪੁਰ_ਸਾਹਿਬ_ਰੇਲਵੇ_ਸਟੇਸ਼ਨ.jpg' },
}

// The licences ask for the name, the licence and what was changed.
export const credit = ({ by, licence: [name, link], page }) => el('p', { class: 'note credit' },
  'Photo: ', el('a', { href: COMMONS + encodeURIComponent(page) }, by), ', ', el('a', { href: link }, name), ', cropped or made smaller')
