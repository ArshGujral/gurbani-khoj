/** Read-only queries against the bundled content database (gurbani.db). */
import { teekaToUnicode } from '../text/teeka-punjabi';
import { skeleton } from '../gurmukhi/normalize';
import { toGurmukhi } from '../search/query';
import type { Db, SourceId } from './types';

export interface SearchResult {
  id: number;
  source: SourceId;
  shabad_id: string;
  ang: number;
  line_no: number;
  gurmukhi: string;
  translit: string | null;
  en: string | null;
}

export interface ShabadLine extends SearchResult {
  line_id: number;
  shabad_index: number;
  prev_shabad_id: string | null;
  next_shabad_id: string | null;
  author: string | null;
  raag: string | null;
  section: string | null;
  bani: string | null;
  sub_topic: string | null;
  vaar_no: number | null;
  pauri_no: number | null;
  kabit_no: number | null;
  pa: string | null;
  pa_arth: string | null;
  pa_bhav: string | null;
  faridkot: string | null;
  hi: string | null;
  hi_arth: string | null;
  hi_bhav: string | null;
}

const LINE_COLUMNS = `
  l.id, l.source, l.shabad_id, l.ang, l.line_no, l.gurmukhi, l.translit, l.en,
  l.line_id, l.shabad_index, l.prev_shabad_id, l.next_shabad_id,
  a.text AS author, r.text AS raag, s.text AS section, b.text AS bani, t.text AS sub_topic,
  l.vaar_no, l.pauri_no, l.kabit_no,
  l.pa, l.pa_arth, l.pa_bhav, l.faridkot, l.hi, l.hi_arth, l.hi_bhav`;

const LINE_JOINS = `
  LEFT JOIN labels a ON a.id = l.author_id
  LEFT JOIN labels r ON r.id = l.raag_id
  LEFT JOIN labels s ON s.id = l.section_id
  LEFT JOIN labels b ON b.id = l.bani_id
  LEFT JOIN labels t ON t.id = l.sub_topic_id`;

/** Punjabi teeka columns are stored in the compact ASCII font form; convert for display. */
const ASCII_COLUMNS = ['pa', 'pa_arth', 'pa_bhav', 'faridkot'] as const;

function toDisplayLine(row: ShabadLine): ShabadLine {
  const converted = { ...row };
  for (const column of ASCII_COLUMNS) {
    const value = row[column];
    converted[column] = value === null ? null : teekaToUnicode(value);
  }
  return converted;
}

export async function getShabad(db: Db, source: SourceId, shabadId: string): Promise<ShabadLine[]> {
  const rows = await db.getAllAsync<ShabadLine>(
    `SELECT ${LINE_COLUMNS} FROM lines l ${LINE_JOINS} WHERE l.source = ? AND l.shabad_id = ? ORDER BY l.id`,
    [source, shabadId],
  );
  return rows.map(toDisplayLine);
}

export async function getShabadOfLine(db: Db, lineRowId: number): Promise<{ source: SourceId; shabadId: string } | null> {
  const row = await db.getFirstAsync<{ source: SourceId; shabad_id: string }>(
    'SELECT source, shabad_id FROM lines WHERE id = ?',
    [lineRowId],
  );
  return row ? { source: row.source, shabadId: row.shabad_id } : null;
}

export async function getAng(db: Db, source: SourceId, ang: number): Promise<ShabadLine[]> {
  const rows = await db.getAllAsync<ShabadLine>(
    `SELECT ${LINE_COLUMNS} FROM lines l ${LINE_JOINS} WHERE l.source = ? AND l.ang = ? ORDER BY l.id`,
    [source, ang],
  );
  return rows.map(toDisplayLine);
}

export async function getAngRange(db: Db, source: SourceId): Promise<{ first: number; last: number }> {
  const row = await db.getFirstAsync<{ first: number; last: number }>(
    'SELECT MIN(ang) AS first, MAX(ang) AS last FROM lines WHERE source = ?',
    [source],
  );
  return row ?? { first: 1, last: 1 };
}

export interface SourceRow {
  id: SourceId;
  name_en: string;
  name_pa: string;
}

export function listSources(db: Db): Promise<SourceRow[]> {
  return db.getAllAsync<SourceRow>('SELECT id, name_en, name_pa FROM sources ORDER BY sort');
}

export interface Label {
  id: number;
  text: string;
  lines: number;
}

/** Distinct raags / authors / banis of a granth, for browsing. */
export function listLabels(db: Db, source: SourceId, kind: 'raag' | 'author' | 'bani'): Promise<Label[]> {
  return db.getAllAsync<Label>(
    `SELECT lb.id, lb.text, c.lines FROM label_counts c JOIN labels lb ON lb.id = c.label_id
     WHERE c.source = ? AND c.kind = ? ORDER BY c.first_id`,
    [source, kind],
  );
}

/** First line of every shabad carrying a label (one row per shabad). */
export function shabadsWithLabel(db: Db, source: SourceId, kind: 'raag' | 'author' | 'bani', labelId: number): Promise<SearchResult[]> {
  return db.getAllAsync<SearchResult>(
    `SELECT l.id, l.source, l.shabad_id, l.ang, l.line_no, l.gurmukhi, l.translit, l.en
     FROM lines l WHERE l.source = ? AND l.${kind}_id = ?
     AND l.id = (SELECT MIN(x.id) FROM lines x WHERE x.source = l.source AND x.shabad_id = l.shabad_id)
     ORDER BY l.id LIMIT 10000`,
    [source, labelId],
  );
}

/** Transliteration and English of search results (the website's search index holds Gurbani only). */
export function resultDetails(db: Db, ids: readonly number[]): Promise<{ id: number; translit: string | null; en: string | null }[]> {
  if (ids.length === 0) return Promise.resolve([]);
  return db.getAllAsync(`SELECT id, translit, en FROM lines WHERE id IN (${ids.map(() => '?').join(', ')}) ORDER BY id`, [...ids]);
}

/** Raag and writer of the given lines (by row id), for grouping saved shabads. */
export function lineLabels(db: Db, lineIds: readonly number[]): Promise<{ id: number; raag: string | null; author: string | null }[]> {
  if (lineIds.length === 0) return Promise.resolve([]);
  return db.getAllAsync(
    `SELECT l.id, r.text AS raag, a.text AS author FROM lines l
     LEFT JOIN labels r ON r.id = l.raag_id LEFT JOIN labels a ON a.id = l.author_id
     WHERE l.id IN (${lineIds.map(() => '?').join(', ')})`,
    [...lineIds],
  );
}

/** A raag / writer / bani label of a granth found by its exact text (used by the home screen tiles). */
export function findLabel(db: Db, source: SourceId, kind: 'raag' | 'author' | 'bani', text: string): Promise<Label | null> {
  return db.getFirstAsync<Label>(
    `SELECT lb.id, lb.text, c.lines FROM label_counts c JOIN labels lb ON lb.id = c.label_id
     WHERE c.source = ? AND c.kind = ? AND lb.text = ?`,
    [source, kind, text],
  );
}

/** The SGGS shabad on an ang whose line matches `gurmukhi` (vishraam marks ignored). */
export async function findSggsShabad(db: Db, ang: number, gurmukhi: string): Promise<{ shabadId: string; lineId: number } | null> {
  const rows = await db.getAllAsync<{ id: number; shabad_id: string; gurmukhi: string }>(
    "SELECT id, shabad_id, gurmukhi FROM lines WHERE source = 'sggs' AND ang = ? ORDER BY id",
    [ang],
  );
  const target = skeleton(gurmukhi);
  const match = rows.find((r) => skeleton(r.gurmukhi) === target);
  return match ? { shabadId: match.shabad_id, lineId: match.id } : null;
}

// ---------- Gutka (Nitnem and other banis) ----------

export interface GutkaBani {
  id: number;
  name_en: string;
  name_pa: string;
  nitnem: number;
}

export interface GutkaLine {
  line_order: number;
  heading: number;
  gurmukhi: string;
}

export function listGutkaBanis(db: Db): Promise<GutkaBani[]> {
  return db.getAllAsync<GutkaBani>('SELECT id, name_en, name_pa, nitnem FROM gutka_banis ORDER BY nitnem DESC, sort');
}

export function getGutkaBani(db: Db, id: number): Promise<GutkaBani | null> {
  return db.getFirstAsync<GutkaBani>('SELECT id, name_en, name_pa, nitnem FROM gutka_banis WHERE id = ?', [id]);
}

export function getGutkaLines(db: Db, baniId: number): Promise<GutkaLine[]> {
  return db.getAllAsync<GutkaLine>(
    'SELECT line_order, heading, gurmukhi FROM gutka_lines WHERE bani_id = ? ORDER BY line_order',
    [baniId],
  );
}

// ---------- Kosh (dictionary) ----------

export interface KoshMatch {
  word_id: number;
  word: string;
  roman: string | null;
}

export interface KoshMeaning {
  meaning: string;
  examples: { line: string; reference: string }[];
}

export interface KoshEntry extends KoshMatch {
  englishMeaning: string;
  meanings: KoshMeaning[];
  alternateForms: string[];
}

export function searchKosh(db: Db, text: string, limit = 100): Promise<KoshMatch[]> {
  const word = toGurmukhi(text);
  const skel = skeleton(word);
  if (!skel) return Promise.resolve([]);
  return db.getAllAsync<KoshMatch>(
    `SELECT word_id, word, roman FROM kosh
     WHERE (word >= ? AND word < ?) OR (skeleton >= ? AND skeleton < ?)
     ORDER BY (word = ?) DESC, length(word), word LIMIT ?`,
    [word, `${word}￿`, skel, `${skel}￿`, word, limit],
  );
}

export type KoshData = Readonly<Record<string, string>>;

function count(data: KoshData, key: string): number {
  const n = Number.parseInt(data[key] ?? '0', 10);
  return Number.isNaN(n) ? 0 : n;
}

function gurmukhiOf(data: KoshData, key: string): string {
  const value = data[key];
  return value ? teekaToUnicode(value).trim() : '';
}

/** Expands the numbered kosh fields (meaning#i, illustration#i#j …) into a structure. */
export function parseKoshData(data: KoshData): Pick<KoshEntry, 'meanings' | 'alternateForms' | 'englishMeaning'> {
  const meanings: KoshMeaning[] = [];
  for (let i = 0; i < count(data, 'fieldWordMeaningCount'); i += 1) {
    const examples = [];
    for (let j = 0; j < count(data, `fieldWordMeaningIllCount#${i}`); j += 1) {
      const line = gurmukhiOf(data, `fieldWordMeaningIll#${i}#${j}`);
      // an example with no line ('@@' in the source) is left out
      if (line) examples.push({ line, reference: gurmukhiOf(data, `fieldWordMeaningIllMeta#${i}#${j}`) });
    }
    meanings.push({ meaning: gurmukhiOf(data, `fieldWordMeaning#${i}`), examples });
  }
  const alternateForms = Object.keys(data)
    .filter((key) => /^fieldAltFWord#\d+$/.test(key))
    .map((key) => gurmukhiOf(data, key))
    .filter(Boolean);
  return { meanings, alternateForms, englishMeaning: (data.fieldWordEnglishMeaning ?? '').trim() };
}

export async function getKoshEntry(db: Db, wordId: number): Promise<KoshEntry | null> {
  const row = await db.getFirstAsync<KoshMatch & { data: string }>(
    'SELECT word_id, word, roman, data FROM kosh WHERE word_id = ?',
    [wordId],
  );
  if (!row) return null;
  const data = JSON.parse(row.data) as KoshData;
  return { word_id: row.word_id, word: row.word, roman: row.roman, ...parseKoshData(data) };
}

// ---------- Calendar (jantri) ----------

export interface CalendarEvent {
  id: number;
  calendar: string;
  date: string;
  yearly: number;
  summary: string;
  description: string;
}

/**
 * Events between two ISO dates (inclusive). Yearly events recur on the same month-day.
 * Dated events from the yearly jantri files are matched exactly.
 */
export function eventsBetween(db: Db, fromIso: string, toIso: string): Promise<CalendarEvent[]> {
  const fromMd = fromIso.slice(5);
  const toMd = toIso.slice(5);
  const wraps = fromMd > toMd; // range crosses new year
  const yearlyClause = wraps
    ? '(substr(date, 6) >= ? OR substr(date, 6) <= ?)'
    : '(substr(date, 6) BETWEEN ? AND ?)';
  return db.getAllAsync<CalendarEvent>(
    `SELECT id, calendar, date, yearly, summary, description FROM calendar_events
     WHERE (yearly = 0 AND date BETWEEN ? AND ?) OR (yearly = 1 AND ${yearlyClause})
     ORDER BY substr(date, 6), summary`,
    [fromIso, toIso, fromMd, toMd],
  );
}

// ---------- Live kirtan radio ----------

export interface RadioStream {
  url: string;
  bitrate: string;
}

export interface RadioChannel {
  id: number;
  name: string;
  description: string;
  streams: RadioStream[];
}

export async function listRadioChannels(db: Db): Promise<RadioChannel[]> {
  const rows = await db.getAllAsync<{ id: number; name: string; description: string; streams: string }>(
    'SELECT id, name, description, streams FROM radio_channels ORDER BY id',
  );
  return rows.map((row) => ({ ...row, streams: JSON.parse(row.streams) as RadioStream[] }));
}
