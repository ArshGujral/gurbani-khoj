/**
 * Checks for the teekas, translations, transliteration and kosh, exactly as the screen shows them.
 * Used by scripts/audit-text.ts.
 */
import type Database from 'better-sqlite3';

import { parseKoshData, type KoshData } from '../../src/lib/db/content';
import { teekaToUnicode } from '../../src/lib/text/teeka-punjabi';

export interface Fault {
  kind: string;
  example: string;
}

const SIGN = '\\u0A01-\\u0A03\\u0A3C\\u0A3E-\\u0A4D\\u0A51\\u0A70\\u0A71\\u0A75';
const DEVA_SIGN = '\\u0900-\\u0903\\u093A-\\u094D\\u0955-\\u0957\\u0962\\u0963';
/** A token that only names a sign or a letter in a grammar note ("(ਿ)", "‘ੁ’", "ੳ.", "‘ि’"). */
const NOT_A_LETTER = '(?:[^\\u0A00-\\u0A7F\\u0900-\\u097FA-Za-z]|[।॥])*';
const NAMES_A_SIGN = new RegExp(`^${NOT_A_LETTER}(?:(?:[${SIGN}${DEVA_SIGN}ੳੲ]|\\u0A4D[\\u0A15-\\u0A39])+${NOT_A_LETTER})+$`);

const PUNJABI_FAULTS = [
  { name: 'two vowel signs', pattern: /(?!ੋੁ)[ਾ-ੌ][ਾ-ੌ]/ },
  { name: 'sign with no letter before it', pattern: new RegExp(`(^|[^\\u0A00-\\u0A7F\\u0900-\\u097F])[${SIGN}]`) },
  { name: 'nasal or addak before its sign', pattern: /[ਂੰੱ][ਾ-੍ੑੵ]/ },
  { name: 'ੳ or ੲ without its vowel sign', pattern: /ੳ(?![ੁੂੋ])|ੲ(?![ਿੀੇੈ])/ },
  { name: 'Gurmukhi sign on Devanagari', pattern: new RegExp(`[\\u0900-\\u097F][${SIGN}]`) },
  { name: 'Latin glued to Gurmukhi', pattern: /[਀-੿][A-Za-z]|[A-Za-z][਀-੿]/ },
  { name: 'storage marker left in text', pattern: /[]/ },
];

/** Gurbani spellings the Hindi teeka copies (होईअै) and addak after a matra (अभुॅल): drawn correctly. */
const HINDI_ALLOWED = /[अओ][ैुेोूौ]|[िुू]ॅ|ोु/g;
const HINDI_FAULTS = [
  { name: 'two vowel signs', pattern: /[ा-ौ][ा-ौ]/ },
  { name: 'vowel sign on a vowel letter', pattern: /[ऄ-औ][ा-्ॅ]/ },
  { name: 'sign with no letter before it', pattern: new RegExp(`(^|[^\\u0900-\\u097F])[${DEVA_SIGN}]`) },
  { name: 'nasal before its vowel sign', pattern: /[ँं][ा-्ृ]/ },
  { name: 'virama before a vowel', pattern: /्[ऄ-औँ-ः]/ },
  { name: 'Latin I or o for the danda or zero', pattern: /[ऀ-ॣ]I\b|[०-९]o|o[०-९]/ },
  { name: 'character from another script', pattern: /[઀-૿­​·Ê۰]/ },
];

const TEXT_FAULTS = [
  { name: 'two spaces', pattern: / {2}/ },
  { name: 'space before a danda or comma', pattern: / [।,]/ },
];
const ENGLISH_FAULTS = [
  { name: 'soft hyphen or font key', pattern: /[­¨¤]/ },
  { name: 'space before punctuation', pattern: / [,;:!?]/ },
  { name: 'two spaces', pattern: / {2}/ },
  { name: 'Devanagari in the English', pattern: /[ऀ-ॿ]/ },
];
const TRANSLIT_FAULTS = [
  { name: 'font key or Gurmukhi digit', pattern: /[­¨¤੦-੯]/ },
  { name: 'two spaces', pattern: / {2}/ },
];

type Rule = { name: string; pattern: RegExp };
const tokenFaults = (text: string, rules: readonly Rule[], allowed?: RegExp) =>
  text
    .split(/\s+/)
    .filter((t) => t && !NAMES_A_SIGN.test(t))
    .flatMap((t) => rules.filter((r) => r.pattern.test(allowed ? t.replace(allowed, (m) => m[0]) : t)).map((r) => ({ name: r.name, token: t })));
const textFaults = (text: string, rules: readonly Rule[]) => rules.filter((r) => r.pattern.test(text)).map((r) => ({ name: r.name, token: text.slice(0, 60) }));

/** Lines whose text names signs on purpose (hi_arth of Mool Mantar explains ੴ letter by letter). */
const EXPLAINS_LETTERS = new Set(['hi_arth#1']);

export function checkTranslations(db: Database.Database): Fault[] {
  const faults: Fault[] = [];
  const add = (column: string, id: number, found: { name: string; token: string }[]) =>
    found.forEach((f) => faults.push({ kind: `${column}: ${f.name}`, example: `#${id} ${f.token}` }));

  const rows = db.prepare('select id, en, translit, pa, pa_arth, pa_bhav, faridkot, hi, hi_arth, hi_bhav from lines').all() as Record<string, string | number | null>[];
  for (const row of rows) {
    const id = Number(row.id);
    for (const column of ['pa', 'pa_arth', 'pa_bhav', 'faridkot']) {
      const value = row[column];
      if (typeof value === 'string') add(column, id, tokenFaults(teekaToUnicode(value), PUNJABI_FAULTS));
    }
    for (const column of ['hi', 'hi_arth', 'hi_bhav']) {
      const value = row[column];
      if (typeof value !== 'string' || EXPLAINS_LETTERS.has(`${column}#${id}`)) continue;
      add(column, id, [...tokenFaults(value, HINDI_FAULTS, HINDI_ALLOWED), ...textFaults(value, TEXT_FAULTS)]);
    }
    if (typeof row.en === 'string') add('en', id, textFaults(row.en, ENGLISH_FAULTS));
    if (typeof row.translit === 'string') add('translit', id, textFaults(row.translit, TRANSLIT_FAULTS));
  }

  for (const { word_id, data } of db.prepare('select word_id, data from kosh').all() as { word_id: number; data: string }[]) {
    const kosh = parseKoshData(JSON.parse(data) as KoshData);
    const texts = [
      ...kosh.meanings.flatMap((m) => [m.meaning, ...m.examples.flatMap((e) => [e.line, e.reference])]),
      ...kosh.alternateForms,
    ];
    for (const text of texts) add('kosh', word_id, tokenFaults(text, PUNJABI_FAULTS));
  }
  return faults;
}
