/**
 * Builds assets/db/gurbani.db from the bundled dataset in data/.
 * Usage: npm run build:db
 */
import Database from 'better-sqlite3';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { GUTKA_BANIS } from './db/gutka-catalog';
import { parseIcs, parseRadioChannels } from './db/parse-assets';
import { SCHEMA } from './db/schema';
import { SOURCES, type SourceId } from './db/sources';
import type { TeekaVocabulary } from '../src/lib/text/teeka-punjabi';
import { isLineDoc, parseGutka, toKoshRow, toLineRow, toSearchText, vocabularyOf, type LineRow, type RawDoc } from './db/transform';

const ROOT = resolve(__dirname, '..');
const DATA = join(ROOT, 'data');
const OUT_DIR = join(ROOT, 'assets', 'db');
const OUT_FILE = join(OUT_DIR, 'gurbani.db');

function readJsonl(file: string): RawDoc[] {
  const text = gunzipSync(readFileSync(file)).toString('utf8');
  return text
    .split('\n')
    .filter((line) => line.trim().length > 0)
    .map((line, i) => {
      try {
        return JSON.parse(line) as RawDoc;
      } catch (error: unknown) {
        throw new Error(`${file}: bad JSON on line ${i + 1}: ${String(error)}`);
      }
    });
}

/** Repeated descriptive strings are stored once in `labels` and referenced by id. */
const LABEL_COLUMNS = ['author', 'raag', 'section', 'bani', 'sub_topic'] as const;
type LabelColumn = (typeof LABEL_COLUMNS)[number];

function labelResolver(db: Database.Database): (kind: LabelColumn, text: string | null) => number | null {
  const select = db.prepare('SELECT id FROM labels WHERE kind = ? AND text = ?');
  const insert = db.prepare('INSERT INTO labels (kind, text) VALUES (?, ?)');
  return (kind, text) => {
    if (text === null) return null;
    const found = select.get(kind, text) as { id: number } | undefined;
    return found ? found.id : Number(insert.run(kind, text).lastInsertRowid);
  };
}

function toStoredRow(row: LineRow, resolve: ReturnType<typeof labelResolver>): Record<string, unknown> {
  const stored: Record<string, unknown> = { ...row };
  for (const column of LABEL_COLUMNS) {
    delete stored[column];
    stored[`${column}_id`] = resolve(column, row[column]);
  }
  return stored;
}

function insertLines(db: Database.Database, source: SourceId, docs: readonly RawDoc[], vocabulary: TeekaVocabulary): number {
  const resolve = labelResolver(db);
  const columns = Object.keys(toStoredRow(toLineRow(source, docs.find(isLineDoc) ?? {}, vocabulary), () => null));
  const insert = db.prepare(
    `INSERT INTO lines (${columns.join(', ')}) VALUES (${columns.map((c) => `@${c}`).join(', ')})`,
  );
  const insertFts = db.prepare('INSERT INTO lines_fts (rowid, words, skeleton) VALUES (?, ?, ?)');
  const rows = docs.filter(isLineDoc).map((doc) => toLineRow(source, doc, vocabulary));
  db.transaction(() => {
    for (const row of rows) {
      const { lastInsertRowid } = insert.run(toStoredRow(row, resolve));
      const text = toSearchText(row.gurmukhi);
      insertFts.run(lastInsertRowid, text.words, text.skeleton);
    }
  })();
  return rows.length;
}

type Dataset = ReadonlyMap<SourceId | 'kosh', readonly RawDoc[]>;

function readDataset(): Dataset {
  const ids = [...SOURCES.map((s) => s.id), 'kosh' as const];
  return new Map(ids.map((id) => [id, readJsonl(join(DATA, 'indexes', `${id}.jsonl.gz`))]));
}

function buildScripture(db: Database.Database, dataset: Dataset, vocabulary: TeekaVocabulary): void {
  const insertSource = db.prepare('INSERT INTO sources (id, name_en, name_pa, sort) VALUES (?, ?, ?, ?)');
  SOURCES.forEach((s, i) => insertSource.run(s.id, s.nameEn, s.namePa, i));
  for (const source of SOURCES) {
    const count = insertLines(db, source.id, dataset.get(source.id) ?? [], vocabulary);
    process.stdout.write(`  ${source.id}: ${count} lines\n`);
  }
}

function buildKosh(db: Database.Database, dataset: Dataset, vocabulary: TeekaVocabulary): void {
  const insert = db.prepare('INSERT INTO kosh (word_id, word, skeleton, roman, data) VALUES (@word_id, @word, @skeleton, @roman, @data)');
  const rows = (dataset.get('kosh') ?? []).map((doc) => toKoshRow(doc, vocabulary)).filter((r) => r !== null);
  db.transaction(() => rows.forEach((row) => insert.run(row)))();
  process.stdout.write(`  kosh: ${rows.length} words\n`);
}

function buildGutka(db: Database.Database): void {
  const insertBani = db.prepare('INSERT INTO gutka_banis (id, file, name_en, name_pa, nitnem, sort) VALUES (?, ?, ?, ?, ?, ?)');
  const insertLine = db.prepare('INSERT INTO gutka_lines (bani_id, line_order, heading, gurmukhi) VALUES (?, ?, ?, ?)');
  db.transaction(() => {
    GUTKA_BANIS.forEach((bani, i) => {
      const id = i + 1;
      insertBani.run(id, bani.file, bani.nameEn, bani.namePa, bani.nitnem ? 1 : 0, i);
      const text = readFileSync(join(DATA, 'assets', 'gutka_data', bani.file), 'utf8');
      parseGutka(text).forEach((line) => insertLine.run(id, line.order, line.heading, line.gurmukhi));
    });
  })();
  process.stdout.write(`  gutka: ${GUTKA_BANIS.length} banis\n`);
}

function buildCalendar(db: Database.Database): void {
  const dir = join(DATA, 'assets', 'calender');
  const insert = db.prepare(
    'INSERT OR IGNORE INTO calendar_events (calendar, date, yearly, summary, description) VALUES (@calendar, @date, @yearly, @summary, @description)',
  );
  let count = 0;
  db.transaction(() => {
    for (const file of readdirSync(dir).filter((f) => f.endsWith('.ics')).sort()) {
      for (const event of parseIcs(readFileSync(join(dir, file), 'utf8'))) {
        count += insert.run(event).changes;
      }
    }
  })();
  process.stdout.write(`  calendar: ${count} events\n`);
}

function buildRadio(db: Database.Database): void {
  const channels = parseRadioChannels(readFileSync(join(DATA, 'assets', 'radio', 'channels.xml'), 'utf8'));
  const insert = db.prepare('INSERT INTO radio_channels (uid, name, description, streams) VALUES (?, ?, ?, ?)');
  db.transaction(() => channels.forEach((c) => insert.run(c.uid, c.name, c.description, JSON.stringify(c.streams))))();
  process.stdout.write(`  radio: ${channels.length} channels\n`);
}

function main(): void {
  mkdirSync(OUT_DIR, { recursive: true });
  if (existsSync(OUT_FILE)) rmSync(OUT_FILE);
  const db = new Database(OUT_FILE);
  db.pragma('journal_mode = OFF');
  db.pragma('synchronous = OFF');
  db.exec(SCHEMA);
  process.stdout.write('Building gurbani.db\n');
  const dataset = readDataset();
  const vocabulary = vocabularyOf([...dataset.values()].flat());
  buildScripture(db, dataset, vocabulary);
  buildKosh(db, dataset, vocabulary);
  buildGutka(db);
  buildCalendar(db);
  buildRadio(db);
  for (const kind of LABEL_COLUMNS.filter((c) => c !== 'section' && c !== 'sub_topic')) {
    db.exec(`INSERT INTO label_counts (source, kind, label_id, lines, first_id)
             SELECT source, '${kind}', ${kind}_id, COUNT(*), MIN(id) FROM lines
             WHERE ${kind}_id IS NOT NULL GROUP BY source, ${kind}_id`);
  }
  db.exec(`INSERT INTO lines_fts(lines_fts) VALUES ('optimize')`);
  db.pragma('journal_mode = DELETE');
  db.exec('ANALYZE; VACUUM;');
  db.close();
  process.stdout.write(`Done: ${OUT_FILE} (${(statSync(OUT_FILE).size / 1e6).toFixed(1)} MB)\n`);
}

main();
