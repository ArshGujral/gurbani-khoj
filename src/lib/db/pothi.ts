/** Compiled banis (pothi): the reader's own collections of shabads, kept in order. */
import type { Db, SourceId } from './types';

export interface PothiBani {
  id: number;
  name: string;
  created_at: string;
  count: number;
}

export interface PothiEntry {
  id: number;
  bani_id: number;
  position: number;
  source: SourceId;
  shabad_id: string;
  line_id: number;
  gurmukhi: string;
}

export function listPothiBanis(db: Db): Promise<PothiBani[]> {
  return db.getAllAsync<PothiBani>(
    `SELECT b.id, b.name, b.created_at, (SELECT COUNT(*) FROM pothi_entries e WHERE e.bani_id = b.id) AS count
     FROM pothi_banis b ORDER BY b.name COLLATE NOCASE`,
  );
}

export function getPothiBani(db: Db, id: number): Promise<{ id: number; name: string } | null> {
  return db.getFirstAsync('SELECT id, name FROM pothi_banis WHERE id = ?', [id]);
}

export async function createPothiBani(db: Db, name: string): Promise<number> {
  const title = name.trim();
  if (!title) throw new Error('Give the bani a name');
  await db.runAsync('INSERT INTO pothi_banis (name, created_at) VALUES (?, ?)', [title, new Date().toISOString()]);
  const row = await db.getFirstAsync<{ id: number }>('SELECT MAX(id) AS id FROM pothi_banis');
  if (!row) throw new Error('Could not create the bani');
  return row.id;
}

export async function renamePothiBani(db: Db, id: number, name: string): Promise<void> {
  const title = name.trim();
  if (!title) throw new Error('Give the bani a name');
  await db.runAsync('UPDATE pothi_banis SET name = ? WHERE id = ?', [title, id]);
}

export async function deletePothiBani(db: Db, id: number): Promise<void> {
  await db.runAsync('DELETE FROM pothi_entries WHERE bani_id = ?', [id]);
  await db.runAsync('DELETE FROM pothi_banis WHERE id = ?', [id]);
}

export function listPothiEntries(db: Db, baniId: number): Promise<PothiEntry[]> {
  return db.getAllAsync<PothiEntry>('SELECT * FROM pothi_entries WHERE bani_id = ? ORDER BY position, id', [baniId]);
}

export async function addToPothi(
  db: Db,
  baniId: number,
  entry: { source: SourceId; shabadId: string; lineId: number; gurmukhi: string },
): Promise<void> {
  const row = await db.getFirstAsync<{ next: number }>('SELECT COALESCE(MAX(position), 0) + 1 AS next FROM pothi_entries WHERE bani_id = ?', [baniId]);
  await db.runAsync(
    'INSERT INTO pothi_entries (bani_id, position, source, shabad_id, line_id, gurmukhi) VALUES (?, ?, ?, ?, ?, ?)',
    [baniId, row?.next ?? 1, entry.source, entry.shabadId, entry.lineId, entry.gurmukhi],
  );
}

export async function removePothiEntry(db: Db, entryId: number): Promise<void> {
  await db.runAsync('DELETE FROM pothi_entries WHERE id = ?', [entryId]);
}

/** Swaps an entry with its neighbour above (-1) or below (+1). */
export async function movePothiEntry(db: Db, baniId: number, entryId: number, direction: -1 | 1): Promise<void> {
  const entries = await listPothiEntries(db, baniId);
  const index = entries.findIndex((e) => e.id === entryId);
  const other = entries[index + direction];
  if (index < 0 || !other) return;
  const order = entries.map((e) => e.id);
  [order[index], order[index + direction]] = [order[index + direction], order[index]];
  for (const [position, id] of order.entries()) {
    await db.runAsync('UPDATE pothi_entries SET position = ? WHERE id = ?', [position + 1, id]);
  }
}
