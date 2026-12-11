/** Pure transforms from exported index documents to database rows. */
import { asciiToUnicode } from '../../src/lib/gurmukhi/ascii-to-unicode';
import { firstLetters, skeleton, stripVishraam } from '../../src/lib/gurmukhi/normalize';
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
 * Unicode Gurmukhi) and are converted with asciiToUnicode when displayed.
 */
export const STORED_AS_ASCII = new Set([
  'fieldDesPunjabiTrans',
  'fieldDesPunjabiTeekaShabadArth',
  'fieldDesPunjabiTeekaBhavArth',
  'fieldFaridkotTeeka',
]);

/** Converts one field for storage, or null when it is missing/blank. */
export function fieldText(doc: RawDoc, field: string): string | null {
  const raw = doc[field];
  if (raw === undefined || raw.trim() === '') return null;
  if (STORED_AS_ASCII.has(field)) return raw.trim();
  if (ASCII_GURMUKHI_FIELDS.has(field)) return asciiToUnicode(raw).trim();
  if (HINDI_FIELDS.has(field)) return raw.replace(/~/g, ',').trim();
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

export function toLineRow(source: SourceId, doc: RawDoc): LineRow {
  const gurmukhi = fieldText(doc, 'fieldDesGurmukhi') ?? '';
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
    translit: fieldText(doc, 'fieldDesEngTranslitration'),
    author: fieldText(doc, 'fieldAuthor'),
    raag: fieldText(doc, 'fieldRaag'),
    section: fieldText(doc, 'fieldSection'),
    bani: fieldText(doc, 'fieldBani'),
    sub_topic: fieldText(doc, 'fieldSubTopic'),
    vaar_no: toInt(doc.fieldVaarIndex),
    pauri_no: toInt(doc.fieldPauriIndex),
    kabit_no: toInt(doc.fieldKabitIndex),
    prose_type: fieldText(doc, 'fieldProseType'),
    en: fieldText(doc, 'fieldDesEngTrans'),
    pa: fieldText(doc, 'fieldDesPunjabiTrans'),
    pa_arth: fieldText(doc, 'fieldDesPunjabiTeekaShabadArth'),
    pa_bhav: fieldText(doc, 'fieldDesPunjabiTeekaBhavArth'),
    faridkot: fieldText(doc, 'fieldFaridkotTeeka'),
    hi: fieldText(doc, 'fieldHindiTranslation'),
    hi_arth: fieldText(doc, 'fieldHindiTeekaShabadArth'),
    hi_bhav: fieldText(doc, 'fieldHindiTeekaBhavArth'),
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

/** Kosh fields that are not Gurmukhi (romanisation and English text). */
const KOSH_LATIN_FIELD = /Roman|English|WordId|Count/;

export interface KoshRow {
  word_id: number;
  word: string;
  skeleton: string;
  roman: string | null;
  data: string;
}

/**
 * A kosh entry keeps its numbered meaning/illustration fields as JSON. Gurmukhi values stay in
 * ASCII font form (converted on display); `KOSH_LATIN_FIELD` names the fields that are not Gurmukhi.
 */
export function toKoshRow(doc: RawDoc): KoshRow | null {
  if (doc.fieldWordId === undefined || doc.fieldWord === undefined) return null;
  const data: Record<string, string> = {};
  for (const [key, value] of Object.entries(doc)) {
    if (key !== 'fieldMetaDataSource') data[key] = value;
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
