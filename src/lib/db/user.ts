/** The user's own data (favorites, tags, history, settings) in a separate writable database. */
import { ALL_SOURCES, type Db, type SourceId } from './types';

const MIGRATIONS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS favorites (
     id INTEGER PRIMARY KEY,
     source TEXT NOT NULL,
     shabad_id TEXT NOT NULL,
     line_id INTEGER NOT NULL,
     gurmukhi TEXT NOT NULL,
     note TEXT NOT NULL DEFAULT '',
     created_at TEXT NOT NULL,
     UNIQUE (source, shabad_id)
   );
   CREATE TABLE IF NOT EXISTS tags (
     id INTEGER PRIMARY KEY,
     name TEXT NOT NULL UNIQUE COLLATE NOCASE
   );
   CREATE TABLE IF NOT EXISTS favorite_tags (
     favorite_id INTEGER NOT NULL REFERENCES favorites(id) ON DELETE CASCADE,
     tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
     PRIMARY KEY (favorite_id, tag_id)
   );
   CREATE TABLE IF NOT EXISTS search_history (
     id INTEGER PRIMARY KEY,
     mode TEXT NOT NULL,
     text TEXT NOT NULL,
     searched_at TEXT NOT NULL,
     UNIQUE (mode, text)
   );
   CREATE TABLE IF NOT EXISTS shabad_history (
     source TEXT NOT NULL,
     shabad_id TEXT NOT NULL,
     line_id INTEGER NOT NULL,
     gurmukhi TEXT NOT NULL,
     viewed_at TEXT NOT NULL,
     PRIMARY KEY (source, shabad_id)
   );
   CREATE TABLE IF NOT EXISTS settings (
     key TEXT PRIMARY KEY,
     value TEXT NOT NULL
   );`,
];

const HISTORY_LIMIT = 200;

/** Splits a multi-statement migration so each statement runs through the shared Db surface. */
function statements(sql: string): string[] {
  return sql
    .split(/;\s*(?:\n|$)/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function migrateUserDb(db: Db): Promise<void> {
  await db.runAsync('PRAGMA foreign_keys = ON');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  for (let version = current; version < MIGRATIONS.length; version += 1) {
    for (const statement of statements(MIGRATIONS[version])) await db.runAsync(statement);
    await db.runAsync(`PRAGMA user_version = ${version + 1}`);
  }
}

function now(): string {
  return new Date().toISOString();
}

// ---------- Favorites ----------

export interface FavoriteInput {
  source: SourceId;
  shabadId: string;
  lineId: number;
  gurmukhi: string;
}

export interface Favorite {
  id: number;
  source: SourceId;
  shabad_id: string;
  line_id: number;
  gurmukhi: string;
  note: string;
  created_at: string;
  tags: string[];
}

export async function addFavorite(db: Db, fav: FavoriteInput): Promise<number> {
  await db.runAsync(
    `INSERT INTO favorites (source, shabad_id, line_id, gurmukhi, created_at) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (source, shabad_id) DO UPDATE SET line_id = excluded.line_id, gurmukhi = excluded.gurmukhi`,
    [fav.source, fav.shabadId, fav.lineId, fav.gurmukhi, now()],
  );
  const row = await db.getFirstAsync<{ id: number }>('SELECT id FROM favorites WHERE source = ? AND shabad_id = ?', [
    fav.source,
    fav.shabadId,
  ]);
  if (!row) throw new Error('Could not save favorite');
  return row.id;
}

export async function removeFavorite(db: Db, source: SourceId, shabadId: string): Promise<void> {
  await db.runAsync('DELETE FROM favorites WHERE source = ? AND shabad_id = ?', [source, shabadId]);
}

export async function isFavorite(db: Db, source: SourceId, shabadId: string): Promise<boolean> {
  const row = await db.getFirstAsync<{ id: number }>('SELECT id FROM favorites WHERE source = ? AND shabad_id = ?', [source, shabadId]);
  return row !== null;
}

export async function setFavoriteNote(db: Db, id: number, note: string): Promise<void> {
  await db.runAsync('UPDATE favorites SET note = ? WHERE id = ?', [note.trim(), id]);
}

export async function listFavorites(db: Db, tag?: string): Promise<Favorite[]> {
  const rows = await db.getAllAsync<Omit<Favorite, 'tags'> & { tag_list: string | null }>(
    `SELECT f.*, (SELECT group_concat(t.name, '\u001f') FROM favorite_tags ft JOIN tags t ON t.id = ft.tag_id
                  WHERE ft.favorite_id = f.id) AS tag_list
     FROM favorites f
     WHERE ? IS NULL OR EXISTS (SELECT 1 FROM favorite_tags ft JOIN tags t ON t.id = ft.tag_id
                                WHERE ft.favorite_id = f.id AND t.name = ?)
     ORDER BY f.created_at DESC`,
    [tag ?? null, tag ?? null],
  );
  return rows.map(({ tag_list, ...fav }) => ({ ...fav, tags: tag_list ? tag_list.split('\u001f').sort() : [] }));
}

/** Replaces a favorite's tags; empty names are ignored and unused tags are removed. */
export async function setFavoriteTags(db: Db, favoriteId: number, names: readonly string[]): Promise<void> {
  const clean = [...new Set(names.map((n) => n.trim()).filter(Boolean))];
  await db.runAsync('DELETE FROM favorite_tags WHERE favorite_id = ?', [favoriteId]);
  for (const name of clean) {
    await db.runAsync('INSERT INTO tags (name) VALUES (?) ON CONFLICT (name) DO NOTHING', [name]);
    await db.runAsync('INSERT OR IGNORE INTO favorite_tags (favorite_id, tag_id) SELECT ?, id FROM tags WHERE name = ?', [
      favoriteId,
      name,
    ]);
  }
  await db.runAsync('DELETE FROM tags WHERE id NOT IN (SELECT tag_id FROM favorite_tags)');
}

export function listTags(db: Db): Promise<{ name: string; count: number }[]> {
  return db.getAllAsync(
    'SELECT t.name, COUNT(ft.favorite_id) AS count FROM tags t JOIN favorite_tags ft ON ft.tag_id = t.id GROUP BY t.id ORDER BY t.name',
  );
}

/** Portable backup of favorites, to export and import later. */
export interface FavoritesBackup {
  app: 'gurbani-khoj';
  version: 1;
  favorites: Omit<Favorite, 'id'>[];
}

export async function exportFavorites(db: Db): Promise<FavoritesBackup> {
  const favorites = await listFavorites(db);
  return { app: 'gurbani-khoj', version: 1, favorites: favorites.map(({ id: _id, ...rest }) => rest) };
}

function isBackup(value: unknown): value is FavoritesBackup {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Partial<FavoritesBackup>;
  return v.app === 'gurbani-khoj' && v.version === 1 && Array.isArray(v.favorites);
}

/** Imports a backup made by exportFavorites. Returns how many favorites were imported. */
export async function importFavorites(db: Db, json: string): Promise<number> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error('This file is not a Gurbani Khoj favorites backup');
  }
  if (!isBackup(parsed)) throw new Error('This file is not a Gurbani Khoj favorites backup');
  let imported = 0;
  for (const fav of parsed.favorites) {
    if (!ALL_SOURCES.includes(fav.source) || typeof fav.shabad_id !== 'string' || typeof fav.gurmukhi !== 'string') continue;
    const id = await addFavorite(db, {
      source: fav.source,
      shabadId: fav.shabad_id,
      lineId: Number(fav.line_id) || 0,
      gurmukhi: fav.gurmukhi,
    });
    if (typeof fav.note === 'string' && fav.note) await setFavoriteNote(db, id, fav.note);
    if (Array.isArray(fav.tags)) {
      // merge with tags the favorite already has, so an older backup never removes tags
      const existing = await db.getAllAsync<{ name: string }>(
        'SELECT t.name FROM favorite_tags ft JOIN tags t ON t.id = ft.tag_id WHERE ft.favorite_id = ?',
        [id],
      );
      const imported = fav.tags.filter((t): t is string => typeof t === 'string');
      await setFavoriteTags(db, id, [...existing.map((t) => t.name), ...imported]);
    }
    imported += 1;
  }
  return imported;
}

// ---------- History ----------

export async function recordSearch(db: Db, mode: string, text: string): Promise<void> {
  const trimmed = text.trim();
  if (!trimmed) return;
  await db.runAsync(
    `INSERT INTO search_history (mode, text, searched_at) VALUES (?, ?, ?)
     ON CONFLICT (mode, text) DO UPDATE SET searched_at = excluded.searched_at`,
    [mode, trimmed, now()],
  );
  await db.runAsync(
    `DELETE FROM search_history WHERE id NOT IN (SELECT id FROM search_history ORDER BY searched_at DESC LIMIT ${HISTORY_LIMIT})`,
  );
}

export function listSearchHistory(db: Db): Promise<{ id: number; mode: string; text: string; searched_at: string }[]> {
  return db.getAllAsync('SELECT id, mode, text, searched_at FROM search_history ORDER BY searched_at DESC');
}

export async function recordShabadView(db: Db, fav: FavoriteInput): Promise<void> {
  await db.runAsync(
    `INSERT INTO shabad_history (source, shabad_id, line_id, gurmukhi, viewed_at) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (source, shabad_id) DO UPDATE SET line_id = excluded.line_id, gurmukhi = excluded.gurmukhi, viewed_at = excluded.viewed_at`,
    [fav.source, fav.shabadId, fav.lineId, fav.gurmukhi, now()],
  );
  await db.runAsync(
    `DELETE FROM shabad_history WHERE rowid NOT IN (SELECT rowid FROM shabad_history ORDER BY viewed_at DESC LIMIT ${HISTORY_LIMIT})`,
  );
}

export function listShabadHistory(
  db: Db,
): Promise<{ source: SourceId; shabad_id: string; line_id: number; gurmukhi: string; viewed_at: string }[]> {
  return db.getAllAsync('SELECT source, shabad_id, line_id, gurmukhi, viewed_at FROM shabad_history ORDER BY viewed_at DESC');
}

/** Clears both histories. Callers must confirm with the user first. */
export async function purgeHistory(db: Db): Promise<void> {
  await db.runAsync('DELETE FROM search_history');
  await db.runAsync('DELETE FROM shabad_history');
}

// ---------- Settings (stored as JSON values) ----------

export async function loadSettingsJson(db: Db): Promise<Record<string, unknown>> {
  const rows = await db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM settings');
  const out: Record<string, unknown> = {};
  for (const row of rows) {
    try {
      out[row.key] = JSON.parse(row.value);
    } catch {
      // ignore a corrupt value; the default will be used
    }
  }
  return out;
}

export async function saveSetting(db: Db, key: string, value: unknown): Promise<void> {
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value',
    [key, JSON.stringify(value)],
  );
}
