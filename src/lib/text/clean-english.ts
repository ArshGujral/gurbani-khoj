/**
 * Cleans the English translation and the transliteration when the database is built: stray
 * characters from the typists' fonts, soft hyphens, commas typed inside words and spacing slips.
 */

/** Words whose slip has only one right reading. */
const WORD_FIXES: readonly (readonly [RegExp, string])[] = [
  [/\bm,illions\b/g, 'millions'],
  [/\bKrishn?,a\b/g, 'Krishna'],
  [/\bth,is\b/g, 'this'],
  [/\bre,mains\b/g, 'remains'],
  [/\bi,e\./g, 'i.e.'],
  [/\bbanish:d\b/g, 'banished'],
  [/\bgurmukh;s\b/g, "gurmukh's"],
];

/** '¨' is the font key for ੂ, which this transliteration writes "oo". */
const FONT_U = /¨/g;
/** '¤' is the font key for addak: it doubles the next letter (Ha¤ka → Hakka). */
const FONT_ADDAK = /¤([A-Za-z])/g;

function collapseSpaces(text: string): string {
  return text.replace(/[ \t ]{2,}/g, ' ').trim();
}

/** Cleans one English translation; null when the field holds no English (a Hindi line pasted in). */
export function cleanEnglish(text: string): string | null {
  if (/[ऀ-ॿ]/.test(text) && !/[A-Za-z]{3}/.test(text)) return null;
  const fixed = WORD_FIXES.reduce((acc, [pattern, to]) => acc.replace(pattern, to), text)
    .replace(/­/g, '')
    .replace(FONT_ADDAK, '$1$1')
    .replace(FONT_U, 'oo')
    // a comma, semicolon or colon run into the next word
    .replace(/([a-z\)])([,;])(?=[A-Za-z])/g, '$1$2 ')
    .replace(/([a-z])(:)(?=[A-Z])/g, '$1$2 ');
  return collapseSpaces(fixed).replace(/ +([,;:!?])/g, '$1') || null;
}

/** Cleans one transliteration line. */
export function cleanTranslit(text: string): string | null {
  const fixed = text
    .replace(/­/g, '')
    .replace(FONT_ADDAK, '$1$1')
    .replace(FONT_U, 'oo')
    .replace(/[੦-੯]/g, (d) => String(d.charCodeAt(0) - 0x0a66));
  return collapseSpaces(fixed) || null;
}
