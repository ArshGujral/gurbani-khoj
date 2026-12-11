/**
 * The Punjabi teekas and the kosh come typed in the GurbaniAkhar ASCII font code. Their typists left
 * slips that draw badly once converted: English words typed in the same code ("the" → ਟਹੲ), Sanskrit
 * in Devanagari mixed with font codes (पुनÚ → पुनਃ), signs stored out of order (ਗੰ੍ਰਥ), signs cut off
 * their word by a space or a comma (ਹ,ੈ), and stray keystrokes at the start of a word (ੋਮੈਨੂੰ).
 *
 * cleanPunjabiTeeka runs once when the database is built and returns text for storage: Gurmukhi
 * stays in the compact ASCII code, and any run that must not be converted (English, or a word whose
 * repaired form has no ASCII spelling) is kept between LITERAL_START and LITERAL_END.
 * teekaToUnicode turns stored text into what the screen shows.
 */
import { asciiToUnicode } from '../gurmukhi/ascii-to-unicode';
import { repairWord } from '../gurmukhi/display';
import { unicodeToAscii } from '../gurmukhi/unicode-to-ascii';

/** Private-use marks around text that is stored as it is shown (not in the ASCII font code). */
export const LITERAL_START = '';
export const LITERAL_END = '';
const LITERAL = /([^]*)/g;

/** Stored teeka text → what the screen shows. */
export function teekaToUnicode(stored: string): string {
  let out = '';
  let last = 0;
  for (const match of stored.matchAll(LITERAL)) {
    out += asciiToUnicode(stored.slice(last, match.index)) + match[1];
    last = match.index + match[0].length;
  }
  return out + asciiToUnicode(stored.slice(last));
}

const SIGN = '\\u0A01-\\u0A03\\u0A3C\\u0A3E-\\u0A4C\\u0A51\\u0A70\\u0A71\\u0A75';
const SIGNS = `(?:[${SIGN}]|\\u0A4D[\\u0A15-\\u0A39])+`;
/** A token of signs only (with brackets or quotes) names a matra in a grammar note: "(ਿ)", "‘ੁ’". */
const NOT_A_LETTER = '[^\\u0A00-\\u0A7F\\u0900-\\u097FA-Za-z]*';
const SIGN_NAME = new RegExp(`^${NOT_A_LETTER}${SIGNS}${NOT_A_LETTER}$`);
const LEADING_SIGNS = new RegExp(`^(${SIGNS})(?=[\\u0A05-\\u0A39\\u0A59-\\u0A5E\\u0A72-\\u0A74])`);
/**
 * Signs typed after a comma or bracket that closes their word go back on it (ਹ,ੈ → ਹੈ,); when the
 * letter already has its sign, or they follow a hyphen, they are stray keystrokes ((ਦੂਜੇ)ੇ, ਕੇ-ੇੇ).
 */
const SIGNS_AFTER_PUNCT = new RegExp(`([\\u0A05-\\u0A39\\u0A59-\\u0A5E${SIGN}])([,;!?'"’”)\\]}\\-]+)(${SIGNS})`, 'g');
/** ‘ between a letter and its matra stands for pairin vava in the kosh (ਦ‘ੈਖ → ਦ੍ਵੈਖ). */
const QUOTE_AS_VAVA = new RegExp(`([\\u0A15-\\u0A39])‘(?=[${SIGN}])`, 'g');
/** An addak typed after its letter, before kanna, bihari, lavan …, belongs before the letter: ਉਚੱਾ → ਉੱਚਾ. */
const ADDAK_AFTER_LETTER = /([ਅ-ਹਾ-ੌਖ਼-ਫ਼])([ਕ-ਹਖ਼-ਫ਼]਼?)ੱ(?=[ਾੀੇੈੋੌ])/g;
/** An addak at the end of a word has no letter to double. */
const ADDAK_AT_END = /ੱ+(?=[^਀-ੰੲ-੿]|$)/g;
/** A visarg after a bracket or quote is a colon: "(ਤਿੱਥ)ਃ" → "(ਤਿੱਥ):". */
const VISARG_AFTER_PUNCT = /([^਀-੿\s])ਃ/g;
/** Gurmukhi signs typed onto Devanagari (Sanskrit quoted in the teeka), as their Devanagari forms. */
const TO_DEVANAGARI_SIGN: Readonly<Record<string, string>> = {
  'ਃ': 'ः', 'ਾ': 'ा', 'ੀ': 'ी', 'ੁ': 'ु', 'ੂ': 'ू', 'ੇ': 'े', 'ੈ': 'ै', 'ੋ': 'ो', 'ੌ': 'ौ',
  'ੰ': 'ं', 'ਂ': 'ं', '੍': '्', '਼': '़',
};
const DEVANAGARI_LETTER = /[ऄ-ह़-्ॐ-ॗॠ-ॣ]/;

/** Gurmukhi signs that follow a Devanagari letter become Devanagari; a sihari goes after its letter. */
function fixDevanagari(word: string): string {
  if (!/[ऀ-ॣ]/.test(word)) return word;
  const chars = [...word];
  let out = '';
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    const before = out.slice(-1);
    if (ch === 'ਿ' && /[क-ह]/.test(chars[i + 1] ?? '') && (before === '' || DEVANAGARI_LETTER.test(before))) {
      let end = i + 2;
      while (chars[end] === '़' || (chars[end] === '्' && /[क-ह]/.test(chars[end + 1] ?? ''))) end += chars[end] === '्' ? 2 : 1;
      out += chars.slice(i + 1, end).join('') + 'ि';
      i = end - 1;
    } else if (TO_DEVANAGARI_SIGN[ch] && DEVANAGARI_LETTER.test(before)) {
      out += TO_DEVANAGARI_SIGN[ch];
    } else {
      out += ch;
    }
  }
  // a Devanagari word run straight into a Gurmukhi one gets a space between them
  return out.replace(/([ऀ-ॣ])(?=[ਅ-ਹ])/g, '$1 ');
}

function moveSignsBack(_: string, before: string, punct: string, signs: string): string {
  const stray = punct.includes('-') || /[\u0A3E-\u0A4C]/.test(before);
  return stray ? before + punct : before + signs + punct;
}

/** Two vowel signs on one letter: the one the word means. Pairs not listed keep the first sign. */
const KEEP_SECOND = new Set(['ਿੁ', 'ਿਾ', 'ੁੂ', 'ੁਾ', 'ਿੀ', 'ੁੇ', 'ੋੇ', 'ੁੀ', 'ਿੂ']);
const TWO_SIGNS = /([ਾ-ੌ])([ਾ-ੌ])/g;
function oneSignPerLetter(word: string): string {
  return word.replace(TWO_SIGNS, (pair, first: string, second: string) => {
    if (pair === 'ੋੁ') return pair; // a Gurbani spelling (ਸੋੁ), drawn correctly
    if (pair === 'ੁੋ') return 'ੋੁ';
    if (pair === 'ੀਾ') return 'ੀਆ'; // ਨਦੀਾਂ → ਨਦੀਆਂ
    return KEEP_SECOND.has(pair) ? second : first;
  });
}

/** ੲ and ੳ carry a vowel sign; with none (in a word, not named alone) they stand for ਇ and ਉ. */
function fixCarriers(word: string): string {
  if (!/[ਅ-ਹ\u0A59-\u0A5E]/.test(word)) return word;
  return word
    .replace(/ੳਾ/g, 'ਆ')
    .replace(/ੲ(?![ਿੀੇੈ])/g, 'ਇ')
    .replace(/ੳ(?![ੁੂੋ])/g, 'ਉ');
}

/** A carrier with its sign written as one vowel letter. */
const COMPOSE: readonly (readonly [RegExp, string])[] = [
  [/ਅਾ/g, 'ਆ'], [/ਅੈ/g, 'ਐ'], [/ਅੌ/g, 'ਔ'], [/ੲਿ/g, 'ਇ'], [/ੲੀ/g, 'ਈ'], [/ੲੇ/g, 'ਏ'], [/ੳੁ/g, 'ਉ'], [/ੳੂ/g, 'ਊ'], [/ੳੋ/g, 'ਓ'],
];

/** Repairs one converted word of teeka text. */
export function repairTeekaWord(word: string): string {
  if (SIGN_NAME.test(word)) return word;
  const repaired = oneSignPerLetter(repairWord(
    oneSignPerLetter(
      fixCarriers(fixDevanagari(word))
        .replace(QUOTE_AS_VAVA, '$1੍ਵ')
        .replace(LEADING_SIGNS, '')
        .replace(SIGNS_AFTER_PUNCT, moveSignsBack)
        .replace(ADDAK_AFTER_LETTER, '$1ੱ$2'),
    ),
  ));
  const composed = COMPOSE.reduce((acc, [from, to]) => acc.replace(from, to), repaired);
  return composed.replace(ADDAK_AT_END, '').replace(VISARG_AFTER_PUNCT, '$1:');
}

/** Words that mean nothing on their own: '@@' marks an empty kosh example. */
const EMPTY = /^[\sੑ]*$/;
/** Dandas run into the next word get a space: "ਹੈ।ਇਹ" → "ਹੈ। ਇਹ". */
const DANDA_BEFORE_WORD = /([।॥])(?=[ਅ-ਹਖ਼-ਫ਼ੲ-ੴऄ-हA-Za-z])/g;

/** Words known to be English, and ASCII tokens common in the teekas that read as good Gurmukhi. */
export interface TeekaVocabulary {
  english: ReadonlySet<string>;
  gurmukhi: ReadonlySet<string>;
}

/** The token without brackets, quotes and punctuation around it (font-code keys such as ^ & ` stay). */
const lettersOf = (token: string) => token.replace(/^[(\[{'"‘“]+|[)\[\]}'"’”.,;:!?।॥]+$/g, '');
/** English spelling: lower case, or capitalised, never the mixed case of the font code (koeI, ^uS). */
const isLatinWord = (word: string) => word.length >= 2 && /^[A-Z]?[a-z]+(?:['-][A-Za-z][a-z]*)*$/.test(word);
/** Every part of a word (one's, daughter-in-law) is a known English word. */
const isKnownEnglish = (word: string, english: ReadonlySet<string>) =>
  word.toLowerCase().split(/['-]/).every((part) => part.length <= 1 || english.has(part));

/** Grammar terms the teekas quote in English that the English translation never uses. */
const GRAMMAR_TERMS = [
  'ablative', 'absolute', 'accusative', 'active', 'adjective', 'adverb', 'case', 'causative', 'conjunction',
  'dative', 'feminine', 'genitive', 'imperative', 'indeclinable', 'instrumental', 'locative', 'masculine',
  'mood', 'neuter', 'nominative', 'participle', 'passive', 'plural', 'preposition', 'pronoun', 'singular',
  'tense', 'verb', 'vocative', 'voice',
];

/** Builds the vocabulary from the English translations and the ASCII teeka texts. */
export function buildTeekaVocabulary(englishTexts: Iterable<string>, teekaTexts: Iterable<string>): TeekaVocabulary {
  const english = new Set(GRAMMAR_TERMS);
  for (const text of englishTexts) for (const word of text.toLowerCase().match(/[a-z]+/g) ?? []) english.add(word);
  const known: TeekaVocabulary = { english, gurmukhi: new Set() };
  const counts = new Map<string, number>();
  for (const text of teekaTexts) {
    const tokens = text.split(/\s+/).map(lettersOf);
    tokens.forEach((token, i) => {
      // words beside English are left out of the count: they are likely English too
      if (isEnglishToken(tokens[i - 1] ?? '', known) || isEnglishToken(tokens[i + 1] ?? '', known)) return;
      counts.set(token, (counts.get(token) ?? 0) + 1);
    });
  }
  const gurmukhi = new Set([...counts].filter(([token, n]) => n >= COMMON_GURMUKHI && !isEnglishToken(token, known)).map(([t]) => t));
  return { english, gurmukhi };
}

/** Short English words that join an English run even though they also spell a Gurmukhi word. */
const FUNCTION_WORDS = new Set(['a', 'A', 'an', 'An', 'the', 'The', 'to', 'To', 'of', 'by', 'in', 'on', 'at', 'as', 'is', 'be', 'or', 'and']);

/** Short English words that never spell Gurmukhi (ਟਹੲ, ੋਡ, ੳਨਦ): with them a short run is surely English. */
const SURE_SHORT_WORDS = new Set(['the', 'The', 'of', 'Of', 'and', 'And']);

/** How often a teeka token must appear (away from English) to count as an ordinary Gurmukhi word. */
const COMMON_GURMUKHI = 10;

/**
 * Would these letters, read in the font code, make Gurmukhi that cannot be? English does: a word
 * starting with a sign, ੳ or ੲ without their vowel signs, or two vowel signs on one letter.
 */
function readsAsBrokenGurmukhi(word: string): boolean {
  const unicode = asciiToUnicode(word);
  return (
    new RegExp(`^[${SIGN}\\u0A4D]`).test(unicode) ||
    /ੳ(?![ੁੂੋ])|ੲ(?![ਿੀੇੈ])/.test(unicode) ||
    /[ਾ-ੌ][ਾ-ੌ]/.test(unicode.replace(/ੋੁ/g, 'ੋ')) // ੋੁ is a Gurbani spelling (ਸੋੁ)
  );
}

/** Is this ASCII token English typed in the font code? */
export function isEnglishToken(token: string, vocabulary: TeekaVocabulary): boolean {
  const word = lettersOf(token);
  if (!isLatinWord(word) || !readsAsBrokenGurmukhi(word)) return false;
  if (isKnownEnglish(word, vocabulary.english)) return true;
  // a long word in brackets, spelled as English is and Gurmukhi in this code is not, is English
  // even when the translation never uses it: (Narcissism), {Pollen-dust}
  return word.length >= LONG_WORD && /[({]|[)}][^A-Za-z]*$/.test(token) && spelledAsEnglish(word) && !vocabulary.gurmukhi.has(word);
}

/** Letter pairs English never writes and the font code writes all the time: q for ਤ, w for ਾ after a consonant, x for ਣ. */
function spelledAsEnglish(word: string): boolean {
  return !/q(?!u)|ww|[bcfghjklmnpqrvxz]w|x(?![aeiouy\b])|[A-Z].*[A-Z]/.test(word);
}

/** Letters from which an English-spelled word that reads as broken Gurmukhi is taken as English. */
const LONG_WORD = 5;

/** Teeka tokens whose slip no rule can know: the English or font-code text they stand for. */
const TOKEN_FIXES: Readonly<Record<string, { english: string } | { ascii: string }>> = {
  '(sun),': { english: '(Sun),' },
  '(mon),': { english: '(Moon),' },
  '(jupitor),': { english: '(Jupiter),' },
  '(saptorn),': { english: '(Saturn),' },
  '(zirza),': { english: '(zirza),' },
  'immoveable}': { english: 'immovable}' },
  'eW[': { ascii: 'hW[' },
};

/** English runs: words that read as English, and the English words next to them. */
function englishRuns(tokens: readonly string[], vocabulary: TeekaVocabulary): boolean[] {
  const marks = tokens.map((t) => isEnglishToken(t, vocabulary));
  const joinsRun = (t: string) => {
    const w = lettersOf(t);
    if (FUNCTION_WORDS.has(w)) return true;
    if (!isLatinWord(w) || vocabulary.gurmukhi.has(w)) return false;
    return isKnownEnglish(w, vocabulary.english) || readsAsBrokenGurmukhi(w);
  };
  // one short word alone is more likely a Gurmukhi slip (es for ਇਸ) than English
  const sure = marks.map((m, i) => m && (lettersOf(tokens[i]).length >= 4 || SURE_SHORT_WORDS.has(lettersOf(tokens[i]))));
  let changed = true;
  while (changed) {
    changed = false;
    tokens.forEach((t, i) => {
      if (!marks[i] && (marks[i - 1] || marks[i + 1]) && joinsRun(t)) {
        marks[i] = true;
        changed = true;
      }
    });
  }
  return keepConfidentRuns(marks, sure);
}

/** Keeps a run of English marks only when a word in it is surely English, or it is 3+ words long. */
function keepConfidentRuns(marks: readonly boolean[], sure: readonly boolean[]): boolean[] {
  const out = [...marks];
  let start = 0;
  while (start < out.length) {
    let end = start;
    while (end < out.length && out[end]) end += 1;
    if (end > start && end - start < 3 && !sure.slice(start, end).some(Boolean)) out.fill(false, start, end);
    start = end + 1;
  }
  return out;
}

/** English keeps its letters; only the font's danda and visarg keys become punctuation. */
function englishText(token: string): string {
  return token.replace(/\[/g, '।').replace(/\]/g, '॥').replace(/Ú/g, ':');
}

/** Stores one cleaned Unicode word: in ASCII when that reads back exactly, else as a literal. */
function store(unicode: string): string {
  const ascii = unicodeToAscii(unicode);
  return asciiToUnicode(ascii) === unicode && !/[]/.test(ascii) ? ascii : LITERAL_START + unicode + LITERAL_END;
}

/** Cleans one ASCII-font teeka or kosh text and returns it ready for storage ('' when empty). */
export function cleanPunjabiTeeka(ascii: string, vocabulary: TeekaVocabulary): string {
  const lines = ascii
    .replace(/([A-Za-z`~])Ç(?=[A-Za-z])/g, '$1') // a line break inside a word is a slip
    .split('Ç')
    .map((line) => cleanLine(line, vocabulary));
  return lines.every((line) => line === '') ? '' : lines.join('\n');
}

function cleanLine(ascii: string, vocabulary: TeekaVocabulary): string {
  // a closing brace run into the next word gets a space ("entrance}phuMc"), unless a sign follows it
  const tokens = ascii.replace(/}(?=[A-Za-z])(?![wIuUyYoOMNiHR])/g, '} ').split(/\s+/).filter(Boolean);
  const isEnglish = englishRuns(tokens, vocabulary);
  const words = tokens.map((token, i) => {
    const fix = TOKEN_FIXES[token];
    if (fix) return 'english' in fix ? fix : { gurmukhi: fix.ascii };
    return isEnglish[i] ? { english: englishText(token) } : { gurmukhi: token };
  });
  const shown = words
    .map((w) => ('english' in w ? w.english : repairTeekaWord(asciiToUnicode(w.gurmukhi))))
    .join(' ')
    .replace(DANDA_BEFORE_WORD, '$1 ')
    .trim();
  if (EMPTY.test(shown)) return '';
  // store word by word, so English and repaired words keep their exact form
  return shown
    .split(' ')
    .map((part) => (/[A-Za-z]/.test(part) ? LITERAL_START + part + LITERAL_END : store(part)))
    .join(' ');
}
