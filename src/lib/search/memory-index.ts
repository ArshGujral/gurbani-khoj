/**
 * In-memory search over a compact text index of every line (used by the website, where reading the
 * full database over the network would be slow). It follows the same rules as the SQL search in
 * query.ts: first letters (starts with / anywhere / exact) and words (prefix / substring / whole word,
 * optionally fuzzy).
 */
import type { SearchResult } from '../db/content';
import type { SourceId } from '../db/types';
import { skeleton, stripVishraam } from '../gurmukhi/normalize';
import { normalizeFirstLetters, toGurmukhi, type SearchRequest } from './query';

const MAX_LIMIT = 500;
/** Word characters: Gurmukhi (letters, signs, digits), plus ASCII letters and digits. A plain range keeps the regex fast. */
const TOKEN_SPLIT = /[^\u0A00-\u0A7FA-Za-z0-9]+/;

export interface SourceIndex {
  source: SourceId;
  ids: Int32Array;
  angs: Int32Array;
  lineNos: Int32Array;
  shabadIds: string[];
  firstLetters: string[];
  gurmukhi: string[];
  /** " word word " per line, built on first word search. */
  words?: string[];
  /** The same for fuzzy (skeleton) words. */
  skeletons?: string[];
}

/** Parses one index file: "id ang shabad_id line_no first_letters gurmukhi", tab-separated, a line per row. */
export function parseSourceIndex(source: SourceId, text: string): SourceIndex {
  const rows = text.split('\n').filter((r) => r.length > 0);
  const index: SourceIndex = {
    source,
    ids: new Int32Array(rows.length),
    angs: new Int32Array(rows.length),
    lineNos: new Int32Array(rows.length),
    shabadIds: new Array<string>(rows.length),
    firstLetters: new Array<string>(rows.length),
    gurmukhi: new Array<string>(rows.length),
  };
  rows.forEach((row, i) => {
    const [id, ang, shabadId, lineNo, first, gurmukhi] = row.split('\t');
    index.ids[i] = Number(id);
    index.angs[i] = Number(ang);
    index.lineNos[i] = Number(lineNo);
    index.shabadIds[i] = shabadId ?? '';
    index.firstLetters[i] = first ?? '';
    index.gurmukhi[i] = gurmukhi ?? '';
  });
  return index;
}

function tokens(text: string): string[] {
  return text.split(TOKEN_SPLIT).filter(Boolean);
}

function padded(text: string): string {
  return ` ${tokens(text).join(' ')} `;
}

function wordsOf(index: SourceIndex, fuzzy: boolean): string[] {
  if (fuzzy) {
    index.skeletons ??= index.gurmukhi.map((g) => padded(skeleton(g)));
    return index.skeletons;
  }
  index.words ??= index.gurmukhi.map((g) => padded(stripVishraam(g)));
  return index.words;
}

function toResult(index: SourceIndex, i: number): SearchResult {
  return {
    id: index.ids[i],
    source: index.source,
    shabad_id: index.shabadIds[i],
    ang: index.angs[i],
    line_no: index.lineNos[i],
    gurmukhi: index.gurmukhi[i],
    translit: null,
    en: null,
  };
}

type LineTest = (index: SourceIndex, i: number) => boolean;

function firstLettersTest(req: SearchRequest): LineTest {
  const letters = normalizeFirstLetters(req.text);
  if (!letters) throw new Error('Type the first letter of each word');
  if (req.position === 'exact') return (index, i) => index.firstLetters[i] === letters;
  if (req.position === 'start') return (index, i) => index.firstLetters[i].startsWith(letters);
  return (index, i) => index.firstLetters[i].includes(letters);
}

function wordsTest(req: SearchRequest): LineTest {
  const gurmukhi = stripVishraam(toGurmukhi(req.text));
  const wanted = tokens(req.fuzzy ? skeleton(gurmukhi) : gurmukhi);
  if (wanted.length === 0) throw new Error('Type a word to search');
  // whole word, start of a word, or anywhere inside a word
  const needles = wanted.map((t) => (req.position === 'exact' ? ` ${t} ` : req.position === 'start' ? ` ${t}` : t));
  return (index, i) => {
    const line = wordsOf(index, req.fuzzy)[i];
    return needles.every((n) => line.includes(n));
  };
}

/** Searches the loaded granths, which must be given in the granths' display order. */
export function searchIndexes(indexes: readonly SourceIndex[], req: SearchRequest): SearchResult[] {
  if (req.sources.length === 0) throw new Error('Choose at least one granth to search');
  if (req.mode === 'ang') throw new Error('Ang search reads the database');
  const test = req.mode === 'first-letters' ? firstLettersTest(req) : wordsTest(req);
  const limit = Math.max(1, Math.min(MAX_LIMIT, Math.floor(req.limit)));
  const results: SearchResult[] = [];
  for (const index of indexes) {
    if (!req.sources.includes(index.source)) continue;
    for (let i = 0; i < index.ids.length; i += 1) {
      if (!test(index, i)) continue;
      results.push(toResult(index, i));
      if (results.length >= limit) return results;
    }
  }
  return results;
}
