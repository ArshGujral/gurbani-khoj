import Database from 'better-sqlite3';
import {
  addFavorite,
  exportFavorites,
  importFavorites,
  isFavorite,
  listFavorites,
  listSearchHistory,
  listShabadHistory,
  listTags,
  loadSettingsJson,
  migrateUserDb,
  purgeHistory,
  recordSearch,
  recordShabadView,
  removeFavorite,
  saveSetting,
  setFavoriteNote,
  setFavoriteTags,
} from '../user';
import { DEFAULT_SETTINGS, parseSettings } from '../../settings';
import type { BindValue, Db } from '../types';

function memoryDb(): Db {
  const raw = new Database(':memory:');
  return {
    getAllAsync: async <T,>(sql: string, params: readonly BindValue[] = []) => raw.prepare(sql).all(...params) as T[],
    getFirstAsync: async <T,>(sql: string, params: readonly BindValue[] = []) => (raw.prepare(sql).get(...params) as T | undefined) ?? null,
    runAsync: async (sql: string, params: readonly BindValue[] = []) => {
      const r = raw.prepare(sql).run(...params);
      return { changes: r.changes, lastInsertRowId: Number(r.lastInsertRowid) };
    },
  };
}

const shabad = { source: 'sggs' as const, shabadId: '24-12', lineId: 1000, gurmukhi: 'ਭਲਕੇ ਭਉਕਹਿ' };

describe('user database', () => {
  let db: Db;
  beforeEach(async () => {
    db = memoryDb();
    await migrateUserDb(db);
  });

  test('migrations are idempotent', async () => {
    await migrateUserDb(db);
    const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    expect(row?.user_version).toBe(2);
  });

  test('adds, lists and removes favorites without duplicates', async () => {
    await addFavorite(db, shabad);
    await addFavorite(db, { ...shabad, lineId: 1001 });
    expect(await isFavorite(db, 'sggs', '24-12')).toBe(true);
    const favs = await listFavorites(db);
    expect(favs).toHaveLength(1);
    expect(favs[0].line_id).toBe(1001);
    await removeFavorite(db, 'sggs', '24-12');
    expect(await listFavorites(db)).toHaveLength(0);
  });

  test('tags favorites, filters by tag and drops unused tags', async () => {
    const id = await addFavorite(db, shabad);
    await setFavoriteTags(db, id, ['Kirtan', ' Morning ', '', 'Kirtan']);
    expect((await listFavorites(db))[0].tags).toEqual(['Kirtan', 'Morning']);
    expect(await listFavorites(db, 'Morning')).toHaveLength(1);
    expect(await listFavorites(db, 'Other')).toHaveLength(0);
    await setFavoriteTags(db, id, ['Kirtan']);
    expect((await listTags(db)).map((t) => t.name)).toEqual(['Kirtan']);
  });

  test('exports and re-imports favorites with notes and tags', async () => {
    const id = await addFavorite(db, shabad);
    await setFavoriteNote(db, id, 'read daily');
    await setFavoriteTags(db, id, ['Nitnem']);
    const backup = JSON.stringify(await exportFavorites(db));

    const other = memoryDb();
    await migrateUserDb(other);
    expect(await importFavorites(other, backup)).toBe(1);
    const [fav] = await listFavorites(other);
    expect(fav.note).toBe('read daily');
    expect(fav.tags).toEqual(['Nitnem']);
  });

  test('import skips unknown granths and keeps tags added since the backup', async () => {
    const id = await addFavorite(db, shabad);
    const backup = JSON.stringify(await exportFavorites(db));
    await setFavoriteTags(db, id, ['Added later']);
    const withBad = JSON.parse(backup);
    withBad.favorites.push({ ...withBad.favorites[0], source: 'constructor', shabad_id: 'x' });
    expect(await importFavorites(db, JSON.stringify(withBad))).toBe(1);
    const favs = await listFavorites(db);
    expect(favs).toHaveLength(1);
    expect(favs[0].tags).toEqual(['Added later']);
  });

  test('a backup carries the settings, but not the install-only ones', async () => {
    await saveSetting(db, 'fontSize', 30);
    await saveSetting(db, 'theme', 'dark');
    await saveSetting(db, 'contentDbVersion', 2);
    const backup = await exportFavorites(db);
    expect(backup.version).toBe(3);
    expect(backup.settings).toEqual({ fontSize: 30, theme: 'dark' });

    const other = memoryDb();
    await migrateUserDb(other);
    await saveSetting(other, 'contentDbVersion', 1);
    await importFavorites(other, JSON.stringify({ ...backup, settings: { ...backup.settings, contentDbVersion: 9, 'bad key': 1 } }));
    const restored = await loadSettingsJson(other);
    expect(restored).toEqual({ fontSize: 30, theme: 'dark', contentDbVersion: 1 });
  });

  test('a version 2 backup without settings leaves the settings alone', async () => {
    await saveSetting(db, 'theme', 'dark');
    const backup = { ...(await exportFavorites(db)), version: 2, settings: undefined };
    await saveSetting(db, 'theme', 'light');
    await importFavorites(db, JSON.stringify(backup));
    expect((await loadSettingsJson(db)).theme).toBe('light');
  });

  test('rejects a file that is not a backup', async () => {
    await expect(importFavorites(db, 'not json')).rejects.toThrow('not a Gurbani Khoj');
    await expect(importFavorites(db, '{"app":"x"}')).rejects.toThrow('not a Gurbani Khoj');
  });

  test('records search and shabad history and purges it', async () => {
    await recordSearch(db, 'first-letters', 'rjq');
    await recordSearch(db, 'first-letters', 'rjq');
    await recordSearch(db, 'words', '  ');
    await recordShabadView(db, shabad);
    expect(await listSearchHistory(db)).toHaveLength(1);
    expect(await listShabadHistory(db)).toHaveLength(1);
    await purgeHistory(db);
    expect(await listSearchHistory(db)).toHaveLength(0);
    expect(await listShabadHistory(db)).toHaveLength(0);
  });

  test('settings round-trip and invalid values fall back to defaults', async () => {
    await saveSetting(db, 'gurmukhiSize', 30);
    await saveSetting(db, 'theme', 'neon');
    await saveSetting(db, 'sources', ['vaar', 'nope']);
    const settings = parseSettings(await loadSettingsJson(db));
    expect(settings.gurmukhiSize).toBe(30);
    expect(settings.theme).toBe(DEFAULT_SETTINGS.theme);
    expect(settings.sources).toEqual(['vaar']);
  });

  test('settings clamp font sizes and never allow an empty granth list', () => {
    const s = parseSettings({ gurmukhiSize: 500, sources: [] });
    expect(s.gurmukhiSize).toBe(48);
    expect(s.sources).toEqual(DEFAULT_SETTINGS.sources);
  });
});
