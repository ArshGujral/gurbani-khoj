/**
 * Cleans the Hindi teekas and translation (stored in Unicode Devanagari) when the database is built.
 *
 * The typists left slips that draw on a dotted circle or read wrongly: two vowel signs on one letter
 * (मेिथ्या), a nasal sign before the vowel sign (मँुह), a virama before a vowel letter (हरि्आउ),
 * ॅ (their sign for addak) on a vowel letter (अॅटल), Latin I and o for the danda and zero, and
 * spacing slips around the danda. Spellings that copy Gurbani (होईअै) are kept: they draw correctly.
 */

/** Whole words the rules cannot know: typing slips with one right reading. */
const WORD_FIXES: Readonly<Record<string, string>> = {
  'अॅधकार': 'अंधकार', 'आॅफत': 'आफत', 'आॅम्ंख': 'आँख', 'सि्fार': 'स्थिर', 'सरfफ': 'सर्राफ',
  'ठण्उ': 'ठण्ड', 'पणि्उत': 'पण्डित', 'भंउार': 'भंडार', 'उासे': 'उसे', 'उासके': 'उसके', 'उासको': 'उसको',
  'उाल': 'डाल', 'अउोलता': 'अडोलता', 'इा': 'आ', 'औा': 'और', 'औार': 'और', 'छूअीअै': 'छूईअै',
  'पाई्रअहि': 'पाईअहि', 'भाई्': 'भाई', 'कृा': 'कृपा', 'नोै': 'नौ', 'हृीषकं': 'हृषीकं',
  'तृष्ण्एा': 'तृष्णा', 'रं्रगा': 'रंगा', 'सत्सं्रग': 'सत्संग', 'श्रंृ्रगार': 'श्रृंगार', 'प्ऐ': 'पै',
  'काफ.ी': 'काफ़ी', 'अहमं्': 'अहं', 'जापउु': 'जापउ', 'मेुं': 'में', 'हैुं': 'हैं', 'केू': 'के',
  'मिलीे': 'मिली', 'मलेरिेए': 'मलेरिए', 'मूानव': 'मानव', 'मेरीा': 'मेरा',
  'बड़ऋे': 'बड़े', 'सदइा': 'सदा', 'बैइा': 'बैठा', 'वडिआइै': 'वडिआई',
};

/** Two vowel signs on one letter: which one the word means. Unlisted pairs keep the second. */
const KEEP_FIRST = new Set(['िे', 'ेु', 'ीे', 'ैु', 'ेू']);
/** Pairs that are one sign in the other order (Gurbani spelling ਤੋੁਹੀ, addak after the matra). */
const SWAP = new Set(['ुो', 'ॅू', 'ॅु']);

const VOWEL_SIGN = 'ा-ौ';
const TWO_SIGNS = new RegExp(`([${VOWEL_SIGN}])([${VOWEL_SIGN}])`, 'g');
/** A vowel letter followed by its own sign, or one that makes another vowel letter. */
/** Vowel letters with a sign, as the teeka copies Gurbani spelling (ਹੋਈਐ → होईअै); they draw correctly. */
const GURBANI_SPELLINGS = new Set(['अै', 'अु', 'अे', 'ओु', 'अो', 'अू', 'अौ']);
const VOWEL_LETTER_FIXES: readonly (readonly [RegExp, string | ((pair: string, letter: string) => string)])[] = [
  // pairin r or a virama typed onto a vowel letter (अ्रगर → अगर)
  [/([\u0904-\u0914])\u094D\u0930?/g, '$1'],
  [/ऊू/g, 'ऊ'], [/आा/g, 'आ'], [/ओो/g, 'ओ'], [/एै/g, 'ऐ'], [/आो/g, 'ओ'], [/ऋि/g, 'ऋ'],
  // ॅ is this teeka's addak: on आ, ऊ and ओ it stands for chandrabindu (आॅखें → आँखें)
  [/([आऊओ])ॅ/g, '$1ँ'],
  // on अ, इ, उ and ए it doubles the next letter, as addak does (अॅटल → अट्टल)
  [/([अइउए])ॅ([क-ह]़?)(?!्)/g, '$1$2्$2'],
  [/([अइउए])ॅ/g, '$1'],
  // any other vowel sign on a vowel letter is a stray keystroke (औैर → और), except the Gurbani spellings
  [/([\u0904-\u0914])([\u093E-\u094C])/g, (pair: string, letter: string) => (GURBANI_SPELLINGS.has(pair) ? pair : letter)],
];
/** A nasal sign typed before the vowel sign of its letter: मँुह → मुँह, श्रंृगार → श्रृंगार. */
const NASAL_BEFORE_SIGN = new RegExp(`([ँं])([${VOWEL_SIGN}ृ])`, 'g');
/** A stray vowel sign after a closing chandrabindu: हूँे → हूँ. */
const SIGN_AFTER_NASAL_END = new RegExp(`ँ[${VOWEL_SIGN}]+(?=[\\s।॥,;:!?)]|$)`, 'g');
const REPEATED_SIGN = new RegExp(`([${VOWEL_SIGN}ँं])\\1+`, 'g');
/** Pairin r typed before a nasal (गं्रथ → ग्रंथ). */
const NASAL_BEFORE_PAIRIN = /([ंँ])(्[क-ह])/g;
/** A virama before a vowel letter or nasal has no letter to join: हरि्आउ → हरिआउ, ध्ंनि → धंनि. */
const VIRAMA_BEFORE_VOWEL = /्(?=[ऄ-औंँ])/g;
/** A nukta typed after the vowel sign goes on its letter: आखी़र → आख़ीर. */
const NUKTA_AFTER_SIGN = new RegExp(`([${VOWEL_SIGN}]+)़`, 'g');
/** A token that starts with a sign lost its letter to a stray space or keystroke; the sign goes. */
const LEADING_SIGNS = new RegExp(`^[${VOWEL_SIGN}ँ-ः़्ॅ]+(?=[ऄ-ह])`);
/** A token of signs only names a matra in a grammar note ("‘ु’") and stays. */
const SIGN_NAME = new RegExp(`^[^ऀ-ॿ]*[${VOWEL_SIGN}ँ-ः़्ॅ]+[^ऀ-ॿ]*$`);

function fixTwoSigns(word: string): string {
  return word.replace(TWO_SIGNS, (pair, first: string, second: string) => {
    if (SWAP.has(pair)) return second + first;
    if (pair === 'िॅ' || pair === 'ुॅ' || pair === 'ूॅ' || pair === 'ोु') return pair;
    return KEEP_FIRST.has(pair) ? first : second;
  });
}

function fixWord(token: string): string {
  if (SIGN_NAME.test(token)) return token;
  const core = token.replace(/^[^\u0900-\u0963\u0966-\u097FA-Za-z]+|[^\u0900-\u0963\u0966-\u097FA-Za-z]+$/g, '');
  const fixed = WORD_FIXES[core];
  if (fixed) return token.replace(core, fixed);
  let word = token.replace(LEADING_SIGNS, '');
  for (const [pattern, replacement] of VOWEL_LETTER_FIXES) {
    word = typeof replacement === 'string' ? word.replace(pattern, replacement) : word.replace(pattern, replacement);
  }
  word = word
    .replace(NUKTA_AFTER_SIGN, '़$1')
    .replace(NASAL_BEFORE_PAIRIN, '$2$1')
    .replace(NASAL_BEFORE_SIGN, '$2$1')
    .replace(VIRAMA_BEFORE_VOWEL, '');
  return fixTwoSigns(word.replace(REPEATED_SIGN, '$1')).replace(REPEATED_SIGN, '$1').replace(SIGN_AFTER_NASAL_END, 'ँ');
}

/** A sign typed onto a digit, bracket or punctuation mark has no letter: it goes (दातार!् → दातार!). */
const SIGN_AFTER_NON_LETTER = /([0-9\u0966-\u096F!?,.;:()\-–])[\u0900-\u0903\u093C-\u094D]+/g;
/** A lone sign before a digit (ै8।) is a stray keystroke. */
const SIGN_BEFORE_DIGIT = /(^|\s)[\u093E-\u094C\u0901-\u0903](?=[0-9\u0966-\u096F])/g;

const GUJARATI_DIGIT = /[૦-૯]/g;
const DEVANAGARI = 'ऀ-ॿ';

/** Cleans one Hindi teeka or translation text. */
export function cleanHindiTeeka(text: string): string {
  const characters = text
    .replace(/[​­]/g, '')
    .replace(/[ÊÛ۰·]/g, '')
    .replace(/‘ुੴ’/g, '‘ੴ’')
    .replace(GUJARATI_DIGIT, (d) => String.fromCharCode(d.charCodeAt(0) - 0x0ae6 + 0x0966))
    // Latin I typed for the danda, and o for zero among Devanagari digits
    .replace(new RegExp(`(?<=[${DEVANAGARI}])I(?![A-Za-z])|(?<=\\s)I(?=\\s+[${DEVANAGARI}])`, 'g'), '।')
    .replace(/(?<=[०-९])o|o(?=[०-९])/g, '०');
  const spaced = characters
    // a danda or closing quote run into the next word gets a space: "॥इकना" → "॥ इकना", "‘ि’उसका" → "‘ि’ उसका"
    .replace(/([।॥’”;)])(?=[\u0904-\u0939])/g, '$1 ')
    .replace(/\( +/g, '(')
    // a word run into a quoted sign gets a space: "मात्रा‘ु’" → "मात्रा ‘ु’"
    .replace(/([\u0900-\u0963–])(?=[‘'][\u093E-\u094D])/g, '$1 ')
    .replace(SIGN_AFTER_NON_LETTER, '$1')
    .replace(SIGN_BEFORE_DIGIT, '$1');
  const words = spaced.split(/([ \t]+|\n)/).map((part) => (/^\s*$/.test(part) ? part : fixWord(part)));
  return words
    .join('')
    .replace(new RegExp(`([${DEVANAGARI}])(?=[A-Za-z]{2})|([A-Za-z]{2})(?=[ऄ-ह])`, 'g'), '$1$2 ')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/ +([।,;!?])/g, '$1')
    .replace(/।(\s*।)+/g, '।')
    .replace(new RegExp(`([।])(?=[ऄ-हA-Za-z])`, 'g'), '$1 ')
    .trim();
}
