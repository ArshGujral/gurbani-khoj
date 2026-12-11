/** Sehaj Paath: reading Sri Guru Granth Sahib Ji ang by ang over days, remembering where you are. */
import type { Db } from './types';

export const LAST_SGGS_ANG = 1430;

export interface SehajPaath {
  id: number;
  name: string;
  current_ang: number;
  started_at: string;
  updated_at: string;
  completed_at: string | null;
}

export type SehajPaathFilter = 'all' | 'in-progress' | 'completed';

const FILTERS: Readonly<Record<SehajPaathFilter, string>> = {
  all: '',
  'in-progress': 'WHERE completed_at IS NULL',
  completed: 'WHERE completed_at IS NOT NULL',
};

export function listSehajPaaths(db: Db, filter: SehajPaathFilter = 'all'): Promise<SehajPaath[]> {
  return db.getAllAsync<SehajPaath>(`SELECT * FROM sehaj_paaths ${FILTERS[filter]} ORDER BY updated_at DESC`);
}

export function getSehajPaath(db: Db, id: number): Promise<SehajPaath | null> {
  return db.getFirstAsync<SehajPaath>('SELECT * FROM sehaj_paaths WHERE id = ?', [id]);
}

export async function createSehajPaath(db: Db, name: string): Promise<number> {
  const now = new Date().toISOString();
  const title = name.trim() || `Sehaj Paath ${new Date().toLocaleDateString()}`;
  await db.runAsync('INSERT INTO sehaj_paaths (name, current_ang, started_at, updated_at) VALUES (?, 1, ?, ?)', [title, now, now]);
  const row = await db.getFirstAsync<{ id: number }>('SELECT MAX(id) AS id FROM sehaj_paaths');
  if (!row) throw new Error('Could not start the Sehaj Paath');
  return row.id;
}

/** Moves the paath to an ang; reaching the last ang marks it complete. */
export async function setSehajPaathAng(db: Db, id: number, ang: number): Promise<void> {
  const clamped = Math.max(1, Math.min(LAST_SGGS_ANG, Math.floor(ang)));
  const now = new Date().toISOString();
  await db.runAsync(
    `UPDATE sehaj_paaths SET current_ang = ?, updated_at = ?,
       completed_at = CASE WHEN ? >= ${LAST_SGGS_ANG} THEN COALESCE(completed_at, ?) ELSE NULL END
     WHERE id = ?`,
    [clamped, now, clamped, now, id],
  );
}

export async function deleteSehajPaath(db: Db, id: number): Promise<void> {
  await db.runAsync('DELETE FROM sehaj_paaths WHERE id = ?', [id]);
}
