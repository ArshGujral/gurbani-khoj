/**
 * Prepares public/ for the website: splits assets/db/gurbani.db into fixed-size chunks with a
 * config for sql.js-httpvfs, and copies the SQLite engines (httpvfs worker + sql.js).
 * Run after `npm run build:db`.
 */
import { copyFileSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(__dirname, '..');
const DB = join(ROOT, 'assets', 'db', 'gurbani.db');
const PUBLIC = join(ROOT, 'public');
const OUT = join(PUBLIC, 'db');
const CHUNK_BYTES = 10 * 1024 * 1024; // GitHub Pages limits files to 100 MB
const SUFFIX_LENGTH = 3;

function splitDatabase(): void {
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  const bytes = readFileSync(DB);
  const chunks = Math.ceil(bytes.length / CHUNK_BYTES);
  for (let i = 0; i < chunks; i += 1) {
    const name = `gurbani.db.${String(i).padStart(SUFFIX_LENGTH, '0')}`;
    writeFileSync(join(OUT, name), bytes.subarray(i * CHUNK_BYTES, (i + 1) * CHUNK_BYTES));
  }
  const pageSize = bytes.readUInt16BE(16) || 65536;
  const config = {
    serverMode: 'chunked',
    requestChunkSize: pageSize,
    databaseLengthBytes: bytes.length,
    serverChunkSize: CHUNK_BYTES,
    urlPrefix: 'gurbani.db.',
    suffixLength: SUFFIX_LENGTH,
    cacheBust: String(Math.floor(statSync(DB).mtimeMs)),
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
copyEngines();
