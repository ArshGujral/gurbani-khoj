import type { SQLiteDatabase } from 'expo-sqlite';
import type { BindValue, Db } from './types';

/** Exposes an expo-sqlite database through the shared Db interface. */
export function fromExpo(database: SQLiteDatabase): Db {
  return {
    getAllAsync: <T,>(sql: string, params: readonly BindValue[] = []) => database.getAllAsync<T>(sql, [...params]),
    getFirstAsync: <T,>(sql: string, params: readonly BindValue[] = []) => database.getFirstAsync<T>(sql, [...params]),
    runAsync: async (sql: string, params: readonly BindValue[] = []) => {
      const result = await database.runAsync(sql, [...params]);
      return { changes: result.changes, lastInsertRowId: result.lastInsertRowId };
    },
  };
}
