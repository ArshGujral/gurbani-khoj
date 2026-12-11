import Database from 'better-sqlite3';

import { addToPothi, createPothiBani, deletePothiBani, listPothiBanis, listPothiEntries, movePothiEntry, removePothiEntry } from '../pothi';
import { createSehajPaath, getSehajPaath, LAST_SGGS_ANG, listSehajPaaths, setSehajPaathAng } from '../sehaj-paath';
import type { BindValue, Db } from '../types';
import { exportFavorites, importFavorites, migrateUserDb } from '../user';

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

const shabadA = { source: 'sggs' as const, shabadId: '1-1', lineId: 1, gurmukhi: 'ੴ ਸਤਿ ਨਾਮੁ' };
const shabadB = { source: 'sggs' as const, shabadId: '2-2', lineId: 2, gurmukhi: 'ਸੋ ਦਰੁ ਰਾਗੁ ਆਸਾ' };
const shabadC = { source: 'vaar' as const, shabadId: '3-3', lineId: 3, gurmukhi: 'ਸਤਿਗੁਰ ਨਾਨਕ ਪ੍ਰਗਟਿਆ' };

describe('compiled banis (pothi)', () => {
  let db: Db;
  beforeEach(async () => {
    db = memoryDb();
    await migrateUserDb(db);
  });

  test('creates a bani, adds shabads in order and reorders them', async () => {
    const id = await createPothiBani(db, ' Kirtan  ');
    await addToPothi(db, id, shabadA);
    await addToPothi(db, id, shabadB);
    await addToPothi(db, id, shabadC);
    await movePothiEntry(db, id, (await listPothiEntries(db, id))[2].id, -1);
    expect((await listPothiEntries(db, id)).map((e) => e.shabad_id)).toEqual(['1-1', '3-3', '2-2']);
    expect(await listPothiBanis(db)).toEqual([expect.objectContaining({ name: 'Kirtan', count: 3 })]);
  });

  test('moving past either end changes nothing; removing and deleting work', async () => {
    const id = await createPothiBani(db, 'Study');
    await addToPothi(db, id, shabadA);
    await addToPothi(db, id, shabadB);
    const [first] = await listPothiEntries(db, id);
    await movePothiEntry(db, id, first.id, -1);
    expect((await listPothiEntries(db, id))[0].id).toBe(first.id);
    await removePothiEntry(db, first.id);
    expect(await listPothiEntries(db, id)).toHaveLength(1);
    await deletePothiBani(db, id);
    expect(await listPothiBanis(db)).toEqual([]);
  });

  test('refuses a bani with no name', async () => {
    await expect(createPothiBani(db, '   ')).rejects.toThrow('name');
  });
});

describe('sehaj paath', () => {
  let db: Db;
  beforeEach(async () => {
    db = memoryDb();
    await migrateUserDb(db);
  });

  test('starts at ang 1, moves, clamps and completes at the last ang', async () => {
    const id = await createSehajPaath(db, 'Family paath');
    expect((await getSehajPaath(db, id))?.current_ang).toBe(1);
    await setSehajPaathAng(db, id, 0);
    expect((await getSehajPaath(db, id))?.current_ang).toBe(1);
    await setSehajPaathAng(db, id, 250);
    expect(await listSehajPaaths(db, 'in-progress')).toHaveLength(1);
    await setSehajPaathAng(db, id, LAST_SGGS_ANG + 10);
    const done = await getSehajPaath(db, id);
    expect(done?.current_ang).toBe(LAST_SGGS_ANG);
    expect(done?.completed_at).not.toBeNull();
    expect(await listSehajPaaths(db, 'completed')).toHaveLength(1);
    expect(await listSehajPaaths(db, 'in-progress')).toHaveLength(0);
  });

  test('a paath without a name gets a dated one', async () => {
    const id = await createSehajPaath(db, '');
    expect((await getSehajPaath(db, id))?.name).toMatch(/^Sehaj Paath /);
  });
});

describe('backup with compiled banis and sehaj paaths', () => {
  test('round-trips into a fresh database without duplicating on a second import', async () => {
    const source = memoryDb();
    await migrateUserDb(source);
    const bani = await createPothiBani(source, 'Asa di Vaar');
    await addToPothi(source, bani, shabadA);
    const paath = await createSehajPaath(source, 'Paath');
    await setSehajPaathAng(source, paath, 100);
    const json = JSON.stringify(await exportFavorites(source));

    const target = memoryDb();
    await migrateUserDb(target);
    await importFavorites(target, json);
    await importFavorites(target, json);
    const banis = await listPothiBanis(target);
    expect(banis).toEqual([expect.objectContaining({ name: 'Asa di Vaar', count: 1 })]);
    const paaths = await listSehajPaaths(target);
    expect(paaths).toHaveLength(1);
    expect(paaths[0].current_ang).toBe(100);
  });
});
