/**
 * Prepares public/ for the website:
 * - a copy of assets/db/gurbani.db with 64 KB pages (each network read fetches one page, so big pages
 *   mean far fewer round trips), split into fixed-size chunks with a config for sql.js-httpvfs
 * - a compact search index per granth (public/search/), searched in memory by the website
 * - the SQLite engines (httpvfs worker + sql.js)
 * Run after `npm run build:db`.
 */
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import Database from 'better-sqlite3';

const ROOT = join(__dirname, '..');
const DB = join(ROOT, 'assets', 'db', 'gurbani.db');
const PUBLIC = join(ROOT, 'public');
const OUT = join(PUBLIC, 'db');
const SEARCH_OUT = join(PUBLIC, 'search-index');
const CHUNK_BYTES = 10 * 1024 * 1024; // GitHub Pages limits files to 100 MB
const SUFFIX_LENGTH = 3;
const WEB_PAGE_SIZE = 65536;

/** Copies the database with large pages; the copy is what the website reads. */
function makeWebDatabase(): string {
  const copy = join(tmpdir(), `gurbani-web-${process.pid}.db`);
  copyFileSync(DB, copy);
  const db = new Database(copy);
  db.pragma('journal_mode = DELETE');
  db.pragma(`page_size = ${WEB_PAGE_SIZE}`);
  db.exec('VACUUM');
  const pageSize = db.pragma('page_size', { simple: true });
  db.close();
  if (pageSize !== WEB_PAGE_SIZE) throw new Error(`page size is ${String(pageSize)}, expected ${WEB_PAGE_SIZE}`);
  return copy;
}

interface IndexRow {
  id: number;
  source: string;
  ang: number;
  shabad_id: string;
  line_no: number;
  first_letters: string;
  gurmukhi: string;
}

/** Tabs and newlines separate fields and rows; the Gurbani text never contains them, but be safe. */
function field(value: string | number): string {
  return String(value).replace(/[\t\n\r]/g, ' ');
}

/**
 * One text file per granth: "id ang shabad_id line_no first_letters gurmukhi" per line, tab-separated.
 * The file name carries a content hash so browsers can cache it forever.
 */
function buildSearchIndex(): void {
  rmSync(SEARCH_OUT, { recursive: true, force: true });
  mkdirSync(SEARCH_OUT, { recursive: true });
  const db = new Database(DB, { readonly: true });
  const sources = db.prepare('SELECT id FROM sources ORDER BY sort').all() as { id: string }[];
  const rows = db.prepare('SELECT id, source, ang, shabad_id, line_no, first_letters, gurmukhi FROM lines ORDER BY id').all() as IndexRow[];
  db.close();
  const files: Record<string, string> = {};
  for (const { id: source } of sources) {
    const text = rows
      .filter((r) => r.source === source)
      .map((r) => [r.id, r.ang, r.shabad_id, r.line_no, r.first_letters, r.gurmukhi].map(field).join('\t'))
      .join('\n');
    const hash = createHash('sha256').update(text).digest('hex').slice(0, 12);
    const name = `${source}.${hash}.txt`;
    writeFileSync(join(SEARCH_OUT, name), text);
    files[source] = name;
  }
  writeFileSync(join(SEARCH_OUT, 'index.json'), JSON.stringify({ order: sources.map((s) => s.id), files }, null, 2));
  console.log(`search index: ${rows.length} lines in ${sources.length} files`);
}

function splitDatabase(): void {
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  const webDb = makeWebDatabase();
  const bytes = readFileSync(webDb);
  rmSync(webDb, { force: true });
  const chunks = Math.ceil(bytes.length / CHUNK_BYTES);
  for (let i = 0; i < chunks; i += 1) {
    const name = `gurbani.db.${String(i).padStart(SUFFIX_LENGTH, '0')}`;
    writeFileSync(join(OUT, name), bytes.subarray(i * CHUNK_BYTES, (i + 1) * CHUNK_BYTES));
  }
  // SQLite stores a 65536-byte page size as 1 in the header
  const headerPageSize = bytes.readUInt16BE(16);
  const pageSize = headerPageSize === 1 ? 65536 : headerPageSize;
  const config = {
    serverMode: 'chunked',
    requestChunkSize: pageSize,
    databaseLengthBytes: bytes.length,
    serverChunkSize: CHUNK_BYTES,
    urlPrefix: 'gurbani.db.',
    suffixLength: SUFFIX_LENGTH,
    // a hash of the served bytes, so a browser never mixes pages of two different builds
    cacheBust: createHash('sha256').update(bytes).digest('hex').slice(0, 16),
  };
  writeFileSync(join(OUT, 'config.json'), JSON.stringify(config, null, 2));
  console.log(`db: ${chunks} chunks, ${(bytes.length / 1e6).toFixed(1)} MB, page size ${pageSize}`);
}

function copyEngines(): void {
  const httpvfs = join(ROOT, 'node_modules', 'sql.js-httpvfs', 'dist');
  copyFileSync(join(httpvfs, 'sqlite.worker.js'), join(PUBLIC, 'sqlite.worker.js'));
  copyFileSync(join(httpvfs, 'sql-wasm.wasm'), join(PUBLIC, 'sql-wasm-httpvfs.wasm'));
  const sqljs = join(ROOT, 'node_modules', 'sql.js', 'dist');
  mkdirSync(join(PUBLIC, 'sqljs'), { recursive: true });
  for (const file of ['sql-wasm.js', 'sql-wasm.wasm']) copyFileSync(join(sqljs, file), join(PUBLIC, 'sqljs', file));
}

splitDatabase();
buildSearchIndex();
copyEngines();
