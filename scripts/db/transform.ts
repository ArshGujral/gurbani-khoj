/** Pure transforms from exported index documents to database rows. */
import { asciiToUnicode } from '../../src/lib/gurmukhi/ascii-to-unicode';
import { firstLetters, skeleton, stripVishraam } from '../../src/lib/gurmukhi/normalize';
import { cleanEnglish, cleanTranslit } from '../../src/lib/text/clean-english';
import { cleanHindiTeeka } from '../../src/lib/text/teeka-hindi';
import { buildTeekaVocabulary, cleanPunjabiTeeka, type TeekaVocabulary } from '../../src/lib/text/teeka-punjabi';
import { ASCII_GURMUKHI_FIELDS, HINDI_FIELDS, type SourceId } from './sources';

export type RawDoc = Readonly<Record<string, string>>;

export interface LineRow {
  source: SourceId;
  line_id: number;
  shabad_id: string;
  shabad_index: number;
  prev_shabad_id: string | null;
  next_shabad_id: string | null;
  ang: number;
  line_no: number;
  gurmukhi: string;
  first_letters: string;
  translit: string | null;
  author: string | null;
  raag: string | null;
  section: string | null;
  bani: string | null;
  sub_topic: string | null;
  vaar_no: number | null;
  pauri_no: number | null;
  kabit_no: number | null;
  prose_type: string | null;
  en: string | null;
  pa: string | null;
  pa_arth: string | null;
  pa_bhav: string | null;
  faridkot: string | null;
  hi: string | null;
  hi_arth: string | null;
  hi_bhav: string | null;
}

/**
 * Long Punjabi teeka fields stay in the 1-byte ASCII font form (a third of the size of
 * Unicode Gurmukhi), cleaned by cleanPunjabiTeeka, and are converted with teekaToUnicode when displayed.
 */
export const STORED_AS_ASCII = new Set([
  'fieldDesPunjabiTrans',
  'fieldDesPunjabiTeekaShabadArth',
  'fieldDesPunjabiTeekaBhavArth',
  'fieldFaridkotTeeka',
]);

/** Kosh fields shown as Gurmukhi text: meanings, their examples and references, other spellings. */
const KOSH_TEEKA_FIELD = /^field(?:WordMeaning|WordMeaningIll|WordMeaningIllMeta|AltFWord)#/;
const ENGLISH_FIELDS = new Set(['fieldDesEngTrans', 'fieldWordEnglishMeaning']);

/** The vocabulary that tells English typed in the font code from Gurmukhi, built from every document. */
export function vocabularyOf(docs: Iterable<RawDoc>): TeekaVocabulary {
  const english: string[] = [];
  const teeka: string[] = [];
  for (const doc of docs) {
    for (const [field, value] of Object.entries(doc)) {
      if (ENGLISH_FIELDS.has(field)) english.push(value);
      else if (STORED_AS_ASCII.has(field) || KOSH_TEEKA_FIELD.test(field)) teeka.push(value);
    }
  }
  return buildTeekaVocabulary(english, teeka);
}

/** Converts and cleans one field for storage, or null when it is missing/blank. */
export function fieldText(doc: RawDoc, field: string, vocabulary: TeekaVocabulary): string | null {
  const raw = doc[field];
  if (raw === undefined || raw.trim() === '') return null;
  if (STORED_AS_ASCII.has(field)) return cleanPunjabiTeeka(raw.trim(), vocabulary) || null;
  if (ASCII_GURMUKHI_FIELDS.has(field)) return asciiToUnicode(raw).trim();
  if (HINDI_FIELDS.has(field)) return cleanHindiTeeka(raw.replace(/~/g, ',')) || null;
  if (field === 'fieldDesEngTrans') return cleanEnglish(raw);
  if (field === 'fieldDesEngTranslitration') return cleanTranslit(raw);
  return raw.trim();
}

function toInt(value: string | undefined): number | null {
  if (value === undefined) return null;
  const n = Number.parseInt(value, 10);
  return Number.isNaN(n) ? null : n;
}

/** Index documents without a line id are per-index metadata records. */
export function isLineDoc(doc: RawDoc): boolean {
  return doc.fieldLineId !== undefined && doc.fieldDesGurmukhi !== undefined;
}

export function toLineRow(source: SourceId, doc: RawDoc, vocabulary: TeekaVocabulary): LineRow {
  const field = (name: string) => fieldText(doc, name, vocabulary);
  const gurmukhi = field('fieldDesGurmukhi') ?? '';
  return {
    source,
    line_id: toInt(doc.fieldLineId) ?? 0,
    shabad_id: doc.fieldShabadNumber ?? '',
    shabad_index: toInt(doc.fieldShabadIndex) ?? 0,
    prev_shabad_id: doc.fieldPrevShabadId ?? null,
    next_shabad_id: doc.fieldNextShabadId ?? null,
    ang: toInt(doc.fieldPage) ?? 0,
    line_no: toInt(doc.fieldLineNumber) ?? 0,
    gurmukhi,
    first_letters: firstLetters(gurmukhi),
    translit: field('fieldDesEngTranslitration'),
    author: field('fieldAuthor'),
    raag: field('fieldRaag'),
    section: field('fieldSection'),
    bani: field('fieldBani'),
    sub_topic: field('fieldSubTopic'),
    vaar_no: toInt(doc.fieldVaarIndex),
    pauri_no: toInt(doc.fieldPauriIndex),
    kabit_no: toInt(doc.fieldKabitIndex),
    prose_type: field('fieldProseType'),
    en: field('fieldDesEngTrans'),
    pa: field('fieldDesPunjabiTrans'),
    pa_arth: field('fieldDesPunjabiTeekaShabadArth'),
    pa_bhav: field('fieldDesPunjabiTeekaBhavArth'),
    faridkot: field('fieldFaridkotTeeka'),
    hi: field('fieldHindiTranslation'),
    hi_arth: field('fieldHindiTeekaShabadArth'),
    hi_bhav: field('fieldHindiTeekaBhavArth'),
  };
}

export interface SearchText {
  words: string;
  skeleton: string;
}

/** Text indexed by full-text search for a line (stored only inside the FTS index). */
export function toSearchText(gurmukhi: string): SearchText {
  return { words: stripVishraam(gurmukhi), skeleton: skeleton(gurmukhi) };
}


export interface KoshRow {
  word_id: number;
  word: string;
  skeleton: string;
  roman: string | null;
  data: string;
}

/**
 * A kosh entry keeps its numbered meaning/illustration fields as JSON. Gurmukhi values are cleaned
 * and stay in ASCII font form (converted on display with teekaToUnicode).
 */
export function toKoshRow(doc: RawDoc, vocabulary: TeekaVocabulary): KoshRow | null {
  if (doc.fieldWordId === undefined || doc.fieldWord === undefined) return null;
  const data: Record<string, string> = {};
  for (const [key, value] of Object.entries(doc)) {
    if (key === 'fieldMetaDataSource') continue;
    if (KOSH_TEEKA_FIELD.test(key)) data[key] = cleanPunjabiTeeka(value.trim(), vocabulary);
    else if (key === 'fieldWordEnglishMeaning') data[key] = cleanEnglish(value) ?? '';
    else data[key] = value;
  }
  const word = asciiToUnicode(doc.fieldWord).trim();
  return {
    word_id: toInt(doc.fieldWordId) ?? 0,
    word,
    skeleton: skeleton(word),
    roman: doc.fieldWordRoman ?? null,
    data: JSON.stringify(data),
  };
}

export interface GutkaLine {
  order: number;
  gurmukhi: string;
  heading: 0 | 1 | 2 | 3;
}

const TITLE_SUFFIX = /\s*\(Title:H([123])\)\s*$/;

/** Parses a gutka text file: one ASCII-font line per row, headings tagged "(Title:Hn)". */
export function parseGutka(text: string): GutkaLine[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/^﻿/, ''))
    .filter((line) => line.trim().length > 0)
    .map((line, order) => {
      const match = TITLE_SUFFIX.exec(line);
      const heading = (match ? Number(match[1]) : 0) as GutkaLine['heading'];
      return { order, heading, gurmukhi: asciiToUnicode(line.replace(TITLE_SUFFIX, '')).trim() };
    });
}
