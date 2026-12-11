/**
 * Turns what the user typed into SQL for the content database.
 * Input may be Unicode Gurmukhi (Gurmukhi keyboard) or the ASCII font scheme (e.g. "rjq").
 */
import { asciiToUnicode, containsUnicodeGurmukhi } from '../gurmukhi/ascii-to-unicode';
import { skeleton, stripVishraam } from '../gurmukhi/normalize';
import type { BindValue, SourceId } from '../db/types';

export type SearchMode = 'first-letters' | 'words' | 'ang';

/** Where the typed text may match: at the start, anywhere, or exactly. */
export type MatchPosition = 'start' | 'anywhere' | 'exact';

export interface SearchRequest {
  mode: SearchMode;
  text: string;
  sources: readonly SourceId[];
  position: MatchPosition;
  /** Word mode only: ignore matras/nasals/addak so misspelt vowels still match. */
  fuzzy: boolean;
  limit: number;
  /**
   * Whether a search may read every line's text (substring match inside words). The website
   * reads the database over the network, so it sets this to false and uses the word index instead.
   */
  canScanText?: boolean;
}

export interface SqlQuery {
  sql: string;
  params: BindValue[];
}

const RESULT_COLUMNS = `l.id, l.source, l.shabad_id, l.ang, l.line_no, l.gurmukhi, l.translit, l.en`;
const MAX_LIMIT = 500;

const DEVANAGARI = /[\u0900-\u097F]/;
const DEVANAGARI_TO_GURMUKHI_OFFSET = 0x100;

/** Devanagari typed on a Hindi keyboard, read as Gurmukhi (the two Unicode blocks run in parallel). */
export function devanagariToGurmukhi(text: string): string {
  let out = '';
  for (const ch of text) {
    if (ch === 'ॐ') out += 'ੴ';
    else if (DEVANAGARI.test(ch)) out += String.fromCodePoint((ch.codePointAt(0) ?? 0) + DEVANAGARI_TO_GURMUKHI_OFFSET);
    else out += ch;
  }
  return out.normalize('NFC');
}

/** Unicode Gurmukhi for any kind of input: Gurmukhi, Hindi (Devanagari) or the ASCII font scheme. */
export function toGurmukhi(text: string): string {
  const trimmed = text.trim();
  if (containsUnicodeGurmukhi(trimmed)) return trimmed;
  if (DEVANAGARI.test(trimmed)) return devanagariToGurmukhi(trimmed);
  return asciiToUnicode(trimmed);
}

/** Letters to look for in the first-letters column: folded, no spaces. */
export function normalizeFirstLetters(text: string): string {
  return skeleton(toGurmukhi(text)).replace(/\s+/g, '');
}

function sourceFilter(sources: readonly SourceId[]): { clause: string; params: BindValue[] } {
  if (sources.length === 0) throw new Error('Choose at least one granth to search');
  return { clause: `l.source IN (${sources.map(() => '?').join(', ')})`, params: [...sources] };
}

function clampLimit(limit: number): number {
  return Math.max(1, Math.min(MAX_LIMIT, Math.floor(limit)));
}

/** Escapes LIKE wildcards so the user's text is matched literally. */
function likeLiteral(text: string): string {
  return text.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

const SOURCE_ORDER = `(SELECT sort FROM sources s WHERE s.id = l.source)`;

export function buildFirstLettersQuery(req: SearchRequest): SqlQuery {
  const letters = normalizeFirstLetters(req.text);
  if (!letters) throw new Error('Type the first letter of each word');
  const src = sourceFilter(req.sources);
  const match =
    req.position === 'exact'
      ? { clause: 'l.first_letters = ?', params: [letters] }
      : req.position === 'start'
        ? // range scan on the (source, first_letters) index
          { clause: "l.first_letters >= ? AND l.first_letters < ?", params: [letters, `${letters}￿`] }
        : // the subquery reads only the (source, first_letters) index, never the full rows
          {
            clause: `l.id IN (SELECT x.id FROM lines x WHERE x.source = l.source AND x.first_letters LIKE ? ESCAPE '\\')`,
            params: [`%${likeLiteral(letters)}%`],
          };
  return {
    sql: `SELECT ${RESULT_COLUMNS} FROM lines l WHERE ${src.clause} AND ${match.clause} ORDER BY ${SOURCE_ORDER}, l.id LIMIT ?`,
    params: [...src.params, ...match.params, clampLimit(req.limit)],
  };
}

/** Quotes one token for an FTS5 query (double quotes are doubled). */
function ftsToken(token: string, prefix: boolean): string {
  return `"${token.replace(/"/g, '""')}"${prefix ? '*' : ''}`;
}

export function buildWordsQuery(req: SearchRequest): SqlQuery {
  const gurmukhi = stripVishraam(toGurmukhi(req.text));
  const tokens = (req.fuzzy ? skeleton(gurmukhi) : gurmukhi).split(' ').filter(Boolean);
  if (tokens.length === 0) throw new Error('Type a word to search');
  const src = sourceFilter(req.sources);
  const limit = clampLimit(req.limit);

  if (req.position === 'anywhere' && !req.fuzzy && req.canScanText !== false) {
    // substring match inside words: FTS cannot do this, so scan the text
    const likes = tokens.map(() => "l.gurmukhi LIKE ? ESCAPE '\\'").join(' AND ');
    return {
      sql: `SELECT ${RESULT_COLUMNS} FROM lines l WHERE ${src.clause} AND ${likes} ORDER BY ${SOURCE_ORDER}, l.id LIMIT ?`,
      params: [...src.params, ...tokens.map((t) => `%${likeLiteral(t)}%`), limit],
    };
  }

  const column = req.fuzzy ? 'skeleton' : 'words';
  const prefix = req.position !== 'exact';
  const match = `${column} : (${tokens.map((t) => ftsToken(t, prefix)).join(' AND ')})`;
  return {
    sql: `SELECT ${RESULT_COLUMNS} FROM lines_fts f JOIN lines l ON l.id = f.rowid WHERE lines_fts MATCH ? AND ${src.clause} ORDER BY ${SOURCE_ORDER}, l.id LIMIT ?`,
    params: [match, ...src.params, limit],
  };
}

export function buildAngQuery(req: SearchRequest): SqlQuery {
  const ang = Number.parseInt(req.text.trim(), 10);
  if (!Number.isInteger(ang) || ang < 1) throw new Error('Enter an ang number, e.g. 24');
  const src = sourceFilter(req.sources);
  return {
    sql: `SELECT ${RESULT_COLUMNS} FROM lines l WHERE ${src.clause} AND l.ang = ? ORDER BY ${SOURCE_ORDER}, l.id LIMIT ?`,
    params: [...src.params, ang, clampLimit(req.limit)],
  };
}

export function buildSearchQuery(req: SearchRequest): SqlQuery {
  switch (req.mode) {
    case 'first-letters':
      return buildFirstLettersQuery(req);
    case 'words':
      return buildWordsQuery(req);
    case 'ang':
      return buildAngQuery(req);
  }
}
