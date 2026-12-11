/**
 * Dev check: runs every piece of Gurbani text the app shows through the same steps the screen uses,
 * and reports anything that would come out wrong.
 *
 * - Gurmukhi in Unicode: no sign without a letter, no doubled signs, no loose virama.
 * - Gurmukhi fonts (Amar Lipi …): every letter has a font code, and the code reads back unchanged.
 * - Hindi in Unicode (Noto Devanagari): no Gurmukhi left over, no broken sign sequences.
 * - Teekas, translations, transliteration and kosh as shown: see audit/translation-checks.ts.
 *
 * Usage: npx tsx scripts/audit-text.ts <gurbani.db>   (the db is public/db/gurbani.db.* joined)
 * Exits 1 when anything is found.
 */
import Database from 'better-sqlite3';

import { asciiToUnicode } from '../src/lib/gurmukhi/ascii-to-unicode';
import { toDisplayWords } from '../src/lib/gurmukhi/display';
import { toDevanagari } from '../src/lib/gurmukhi/to-devanagari';
import { unicodeToAscii } from '../src/lib/gurmukhi/unicode-to-ascii';
import { checkTranslations } from './audit/translation-checks';

const dbPath = process.argv[2];
if (!dbPath) {
  console.error('usage: audit-text <gurbani.db>');
  process.exit(1);
}
const db = new Database(dbPath, { readonly: true });

const texts: string[] = [];
for (const sql of [
  'select gurmukhi from lines',
  'select gurmukhi from gutka_lines',
  'select name_pa from gutka_banis',
  'select text from labels',
]) {
  for (const row of db.prepare(sql).raw().all() as string[][]) if (row[0]) texts.push(row[0]);
}

/** Each distinct word exactly as the screen gets it (stray spaces repaired, pauses taken off). */
const words = new Map<string, number>();
for (const text of texts) {
  for (const { text: word } of toDisplayWords(text, { hindiScript: false, larivaar: false })) {
    if (/[\u0A00-\u0A7F]/.test(word)) words.set(word, (words.get(word) ?? 0) + 1);
  }
}

const GURMUKHI = /[\u0A00-\u0A7F]/;
/**
 * Spellings checked on screen (Noto Gurmukhi and Noto Devanagari) and drawn correctly, so not faults:
 * hora with aunkar on one letter (ਤੋੁਹੀ, the source marks two readings), ura-hora with aunkar (ਓੁਹੀ),
 * and sihari with a second matra on a yakash or pairin-yaya letter (ਗੵਿਾਨ, Sri Guru Granth Sahib).
 */
const ALLOWED = /\u0A4B\u0A41|\u0A13\u0A41|\u094B\u0941|\u0913\u0941|(?:\u0A75|\u0A4D\u0A2F)\u0A3F(?=[\u0A3E-\u0A4C])|\u094D\u092F\u093F(?=[\u093E-\u094C])/g;
/** One-off typos in the Bhai Nand Lal, Vaar and Kabit texts, shown as the source has them (checked on screen). */
const KNOWN_SOURCE_TYPOS = new Set([
  'ਜਪੀੲੈ', 'ਚੁਆੲੈ', 'ਜਵਾਂਅੁਕ:', 'ਦਰਅਿਾਓ', 'ਮਾਅਨੀਇੇ', 'ੲੋਕੋ', 'ਜਪਾਉੂ',
  'ਆੁਂਕ:', 'ਆਸ਼ਿਕ-ਕਿੁਸ਼', 'ਚੁਣੇੈ', 'ਦਲੇੋਰੋ', 'ਦਸਵੀਾ', 'ਨਹਿਾਲ', 'ਬਦਿਾਰਨੰ', 'ਸ਼ੌੋਕਿ',
]);
const withoutAllowed = (s: string) => s.normalize('NFC').replace(ALLOWED, (m) => m.slice(0, -1) || m);

const BROKEN_GURMUKHI = [
  { name: 'two vowel signs', pattern: /[\u0A3E-\u0A4C][\u0A3E-\u0A4C]/ },
  { name: 'sign with no letter before it', pattern: /(^|[^\u0A00-\u0A7F])[\u0A3E-\u0A4D\u0A70\u0A71\u0A01-\u0A03\u0A3C\u0A75\u0A51]/ },
  { name: 'virama at the end of a word', pattern: /\u0A4D$/ },
  { name: 'bindi or tippi before a matra', pattern: /[\u0A02\u0A70][\u0A3E-\u0A4C]/ },
  { name: 'character that is not Gurmukhi inside a word', pattern: /[\u0A00-\u0A7F][^\u0A00-\u0A7F\s.,;:!?'"‘’“”()\-\u0964\u0965*{}\/0-9\u00B9\u00B2\u00B3\u2070-\u2079]/ },
];
const BROKEN_DEVANAGARI = [
  { name: 'virama before a vowel sign', pattern: /\u094D[\u093E-\u094C\u0901-\u0903]/ },
  { name: 'virama at the end of a word', pattern: /\u094D$/ },
  { name: 'two vowel signs', pattern: /[\u093E-\u094C][\u093E-\u094C]/ },
  { name: 'vowel sign after a vowel letter', pattern: /[\u0904-\u0914][\u093E-\u094D]/ },
  { name: 'sign with no letter before it', pattern: /(^|[^\u0900-\u097F])[\u093E-\u094D\u0901-\u0903\u093C]/ },
];

const faults = new Map<string, { count: number; examples: string[] }>();
const fault = (kind: string, word: string, detail: string) => {
  const entry = faults.get(kind) ?? { count: 0, examples: [] };
  entry.count += words.get(word) ?? 1;
  if (entry.examples.length < 8) entry.examples.push(`${word} → ${detail}`);
  faults.set(kind, entry);
};
const codes = (s: string) => [...s].map((c) => (c.codePointAt(0) ?? 0).toString(16)).join(' ');

for (const word of words.keys()) {
  if (KNOWN_SOURCE_TYPOS.has(word)) continue;
  for (const { name, pattern } of BROKEN_GURMUKHI) if (pattern.test(withoutAllowed(word))) fault(`Gurmukhi (Unicode): ${name}`, word, codes(word));

  const ascii = unicodeToAscii(word);
  if (GURMUKHI.test(ascii)) fault('Gurmukhi font: letter with no font code', word, ascii);
  const back = asciiToUnicode(ascii);
  if (back.normalize('NFC') !== word.normalize('NFC')) fault('Gurmukhi font: does not read back the same', word, `${ascii} → ${back}`);

  const deva = toDevanagari(word);
  // ੴ is kept as it is in Hindi on purpose
  if (GURMUKHI.test(deva.replace(/ੴ/g, ''))) fault('Hindi (Unicode): Gurmukhi left over', word, deva);
  for (const { name, pattern } of BROKEN_DEVANAGARI) if (pattern.test(withoutAllowed(deva))) fault(`Hindi (Unicode): ${name}`, word, deva);
}

for (const { kind, example } of checkTranslations(db)) {
  const entry = faults.get(kind) ?? { count: 0, examples: [] };
  entry.count += 1;
  if (entry.examples.length < 8) entry.examples.push(example);
  faults.set(kind, entry);
}

console.log(`checked ${words.size} distinct Gurbani words from ${texts.length} texts, and every translation`);
if (faults.size === 0) console.log('no faults');
for (const [kind, { count, examples }] of faults) {
  console.log(`\n${kind}: ${count} occurrences`);
  for (const e of examples) console.log(`   ${e}`);
}
process.exit(faults.size === 0 ? 0 : 1);
