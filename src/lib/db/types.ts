/** Minimal async database surface shared by expo-sqlite (app) and better-sqlite3 (tests). */
export type BindValue = string | number | null;

export interface Db {
  getAllAsync<T>(sql: string, params?: readonly BindValue[]): Promise<T[]>;
  getFirstAsync<T>(sql: string, params?: readonly BindValue[]): Promise<T | null>;
  runAsync(sql: string, params?: readonly BindValue[]): Promise<{ changes: number; lastInsertRowId: number }>;
}

export type SourceId = 'sggs' | 'dasamgranth' | 'vaar' | 'kabitbhaigurdasji' | 'prosebhainandlalji' | 'amritkirtan';

export const ALL_SOURCES: readonly SourceId[] = [
  'sggs',
  'dasamgranth',
  'vaar',
  'kabitbhaigurdasji',
  'prosebhainandlalji',
  'amritkirtan',
];
