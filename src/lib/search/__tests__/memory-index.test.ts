/**
 * The website's in-memory search must find the same lines as the database search.
 * Runs against the built database and search index (npm run build:db, then build-web-assets).
 */
import Database from 'better-sqlite3';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { BindValue, Db, SourceId } from '../../db/types';
import { parseSourceIndex, searchIndexes, type SourceIndex } from '../memory-index';
import type { SearchRequest } from '../query';
import { search } from '../search';

const ROOT = join(__dirname, '..', '..', '..', '..');
const DB_PATH = join(ROOT, 'assets', 'db', 'gurbani.db');
const INDEX_DIR = join(ROOT, 'public', 'search-index');
const hasData = existsSync(DB_PATH) && existsSync(join(INDEX_DIR, 'index.json'));
const describeIfData = hasData ? describe : describe.skip;

function adapter(raw: Database.Database): Db {
  return {
    getAllAsync: async <T,>(sql: string, params: readonly BindValue[] = []) => raw.prepare(sql).all(...params) as T[],
    getFirstAsync: async <T,>(sql: string, params: readonly BindValue[] = []) => (raw.prepare(sql).get(...params) as T | undefined) ?? null,
    runAsync: async () => ({ changes: 0, lastInsertRowId: 0 }),
  };
}

const base: SearchRequest = { mode: 'first-letters', text: '', sources: ['sggs'], position: 'start', fuzzy: false, limit: 500 };

describe('in-memory search rules', () => {
  const index = parseSourceIndex(
    'sggs',
    ['1\t1\t1-1\t1\tਰਜਤਤ\tਰਸਨਾ ਜਪਤੀ ਤੂਹੀ ਤੂਹੀ ॥', '2\t1\t1-1\t2\tਮਗਤਪਮਸਤਸ\tਮਾਤ ਗਰਭ ਤੁਮ ਹੀ ਪ੍ਰਤਿਪਾਲਕ ॥'].join('\n'),
  );

  test('first letters: start, anywhere and exact', () => {
    expect(searchIndexes([index], { ...base, text: 'rj' }).map((r) => r.id)).toEqual([1]);
    expect(searchIndexes([index], { ...base, text: 'ਤਤ', position: 'anywhere' }).map((r) => r.id)).toEqual([1]);
    expect(searchIndexes([index], { ...base, text: 'ਰਜ', position: 'exact' })).toEqual([]);
  });

  test('words: prefix, substring and whole word; results carry no translation yet', () => {
    const words = { ...base, mode: 'words' as const };
    expect(searchIndexes([index], { ...words, text: 'ਗਰ' }).map((r) => r.id)).toEqual([2]);
    expect(searchIndexes([index], { ...words, text: 'ਪਾਲਕ', position: 'anywhere' }).map((r) => r.id)).toEqual([2]);
    expect(searchIndexes([index], { ...words, text: 'ਤੂਹੀ', position: 'exact' })[0]).toMatchObject({ id: 1, en: null, shabad_id: '1-1' });
  });

  test('rejects empty input and no granths', () => {
    expect(() => searchIndexes([index], { ...base, text: '   ' })).toThrow('first letter');
    expect(() => searchIndexes([index], { ...base, sources: [], text: 'rj' })).toThrow('at least one');
  });
});

describeIfData('in-memory search matches the database', () => {
  let raw: Database.Database;
  let db: Db;
  let indexes: SourceIndex[];

  beforeAll(() => {
    raw = new Database(DB_PATH, { readonly: true });
    db = adapter(raw);
    const manifest = JSON.parse(readFileSync(join(INDEX_DIR, 'index.json'), 'utf8')) as { order: SourceId[]; files: Record<string, string> };
    indexes = manifest.order.map((s) => parseSourceIndex(s, readFileSync(join(INDEX_DIR, manifest.files[s]), 'utf8')));
  });
  afterAll(() => raw.close());

  const cases: SearchRequest[] = [
    { ...base, text: 'rjqq' },
    { ...base, text: 'hjkkhs', position: 'anywhere' },
    { ...base, text: 'ਸਨਕਪ', position: 'anywhere', sources: ['sggs', 'dasamgranth', 'vaar'] },
    { ...base, text: 'ਗਪ', position: 'exact', sources: ['sggs', 'dasamgranth', 'vaar', 'kabitbhaigurdasji', 'prosebhainandlalji', 'amritkirtan'] },
    { ...base, mode: 'words', text: 'ਰਸਨਾ ਜਪ' },
    { ...base, mode: 'words', text: 'ਨਾਨਕ ਨਾਮ', position: 'exact', sources: ['sggs', 'vaar'] },
    { ...base, mode: 'words', text: 'ਪ੍ਰਭ', fuzzy: true },
    { ...base, mode: 'words', text: 'ਪਰਭ', fuzzy: true, position: 'exact' },
    { ...base, mode: 'words', text: 'rsnw', sources: ['sggs', 'dasamgranth'] },
  ];

  test.each(cases)('$mode "$text" ($position, fuzzy $fuzzy)', async (req) => {
    const fromDb = (await search(db, req)).map((r) => r.id);
    const fromMemory = searchIndexes(indexes, req).map((r) => r.id);
    expect(fromMemory).toEqual(fromDb);
  });

  test('substring word search finds what the prefix search finds and more', async () => {
    const req: SearchRequest = { ...base, mode: 'words', text: 'ਪਾਲਕ', position: 'anywhere' };
    const memory = new Set(searchIndexes(indexes, req).map((r) => r.id));
    const prefix = searchIndexes(indexes, { ...req, position: 'start' }).map((r) => r.id);
    expect(prefix.every((id) => memory.has(id))).toBe(true);
    expect(memory.size).toBeLessThan(500);
    expect(memory.size).toBeGreaterThan(prefix.length);
  });
});
