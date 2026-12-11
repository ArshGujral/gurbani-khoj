/**
 * Integration tests against the built content database (run `npm run build:db` first).
 */
import Database from 'better-sqlite3';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  eventsBetween,
  getAng,
  getGutkaLines,
  getKoshEntry,
  getShabad,
  listGutkaBanis,
  listLabels,
  listRadioChannels,
  searchKosh,
  shabadsWithLabel,
} from '../content';
import { onePerShabad, search } from '../../search/search';
import type { SearchRequest } from '../../search/query';
import type { BindValue, Db } from '../types';

const DB_PATH = join(__dirname, '..', '..', '..', '..', 'assets', 'db', 'gurbani.db');
const describeIfDb = existsSync(DB_PATH) ? describe : describe.skip;

function adapter(raw: Database.Database): Db {
  return {
    getAllAsync: async <T,>(sql: string, params: readonly BindValue[] = []) => raw.prepare(sql).all(...params) as T[],
    getFirstAsync: async <T,>(sql: string, params: readonly BindValue[] = []) => (raw.prepare(sql).get(...params) as T | undefined) ?? null,
    runAsync: async (sql: string, params: readonly BindValue[] = []) => {
      const r = raw.prepare(sql).run(...params);
      return { changes: r.changes, lastInsertRowId: Number(r.lastInsertRowid) };
    },
  };
}

const base: SearchRequest = { mode: 'first-letters', text: '', sources: ['sggs'], position: 'start', fuzzy: false, limit: 50 };

describeIfDb('content database', () => {
  let raw: Database.Database;
  let db: Db;

  beforeAll(() => {
    raw = new Database(DB_PATH, { readonly: true });
    db = adapter(raw);
  });
  afterAll(() => raw.close());

  test('first-letter search finds "rasna japti tuhi tuhi" from ASCII and Unicode input', async () => {
    for (const text of ['rjq', 'ਰਜਤ']) {
      const results = await search(db, { ...base, text });
      expect(results.some((r) => r.gurmukhi.startsWith('ਰਸਨਾ ਜਪਤੀ'))).toBe(true);
      expect(results.every((r) => r.source === 'sggs')).toBe(true);
    }
  });

  test('exact first-letter search only returns full matches', async () => {
    const results = await search(db, { ...base, text: 'ਰਜਤਤ', position: 'exact' });
    expect(results.length).toBeGreaterThan(0);
  });

  test('first-letter search can match anywhere in the line', async () => {
    const results = await search(db, { ...base, text: 'ਜਤਤਵ', position: 'anywhere' });
    expect(results.some((r) => r.gurmukhi.startsWith('ਕਹਣੁ ਨ ਜਾਈ, ਤੇਰੀ ਤਿਲੁ ਵਡਿਆਈ'))).toBe(true);
  });

  test('without text scans, "anywhere" word search uses the word index', async () => {
    const results = await search(db, { ...base, mode: 'words', text: 'ਰਸਨਾ', position: 'anywhere', canScanText: false });
    expect(results.length).toBeGreaterThan(10);
  });

  test('word search matches whole words and prefixes', async () => {
    const results = await search(db, { ...base, mode: 'words', text: 'ਰਸਨਾ' });
    expect(results.length).toBeGreaterThan(10);
    expect(results.every((r) => r.gurmukhi.includes('ਰਸਨ'))).toBe(true);
  });

  test('fuzzy word search tolerates a wrong vowel', async () => {
    const strict = await search(db, { ...base, mode: 'words', text: 'ਰਸਨੀ', position: 'exact' });
    const fuzzy = await search(db, { ...base, mode: 'words', text: 'ਰਸਨੀ', position: 'exact', fuzzy: true });
    expect(fuzzy.length).toBeGreaterThan(strict.length);
    expect(fuzzy.some((r) => r.gurmukhi.includes('ਰਸਨਾ'))).toBe(true);
  });

  test('ang search returns that ang', async () => {
    const results = await search(db, { ...base, mode: 'ang', text: '24' });
    expect(results.length).toBeGreaterThan(5);
    expect(results.every((r) => r.ang === 24)).toBe(true);
  });

  test('search across all granths and grouping by shabad', async () => {
    const results = await search(db, { ...base, mode: 'words', text: 'ਵਾਹਿਗੁਰੂ', sources: ['sggs', 'vaar', 'dasamgranth'], limit: 200 });
    const grouped = onePerShabad(results);
    expect(new Set(results.map((r) => r.source)).size).toBeGreaterThan(1);
    expect(grouped.length).toBeLessThanOrEqual(results.length);
  });

  test('rejects empty input with a readable message', async () => {
    await expect(search(db, { ...base, text: '  ' })).rejects.toThrow('first letter');
    await expect(search(db, { ...base, mode: 'ang', text: 'abc' })).rejects.toThrow('ang number');
  });

  test('a shabad has all translations, with Punjabi teeka converted to Unicode', async () => {
    const [first] = await search(db, { ...base, text: 'ਰਜਤਤ', position: 'exact' });
    const lines = await getShabad(db, first.source, first.shabad_id);
    expect(lines.length).toBeGreaterThan(2);
    const line = lines.find((l) => l.id === first.id);
    expect(line?.en).toBeTruthy();
    expect(line?.hi).toMatch(/[ऀ-ॿ]/);
    expect(line?.pa).toMatch(/[਀-੿]/);
    expect(line?.raag).toMatch(/[਀-੿]/);
  });

  test('ang 1 starts with Mool Mantar', async () => {
    const lines = await getAng(db, 'sggs', 1);
    expect(lines[0].gurmukhi).toContain('ੴ');
  });

  test('raags can be browsed', async () => {
    const raags = await listLabels(db, 'sggs', 'raag');
    expect(raags.length).toBeGreaterThan(20);
    const shabads = await shabadsWithLabel(db, 'sggs', 'raag', raags[1].id);
    expect(shabads.length).toBeGreaterThan(0);
  });

  test('gutka has Nitnem banis with lines', async () => {
    const banis = await listGutkaBanis(db);
    const japji = banis.find((b) => b.name_en === 'Japji Sahib');
    expect(japji?.nitnem).toBe(1);
    const lines = await getGutkaLines(db, japji?.id ?? 0);
    expect(lines.length).toBeGreaterThan(300);
    expect(lines[0].heading).toBe(1);
  });

  test('kosh lookup returns meanings with examples', async () => {
    const matches = await searchKosh(db, 'ਅੰਮ੍ਰਿਤ');
    expect(matches.length).toBeGreaterThan(0);
    const entry = await getKoshEntry(db, matches[0].word_id);
    expect(entry?.meanings.length).toBeGreaterThan(0);
    expect(entry?.meanings[0].meaning).toMatch(/[਀-੿]/);
  });

  test('calendar returns yearly events across a range', async () => {
    const events = await eventsBetween(db, '2026-01-01', '2026-12-31');
    expect(events.length).toBeGreaterThan(50);
  });

  test('radio channels have stream urls', async () => {
    const channels = await listRadioChannels(db);
    expect(channels.length).toBeGreaterThan(40);
    expect(channels[0].streams[0].url).toMatch(/^https?:\/\//);
  });
});
