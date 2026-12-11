/**
 * Opens the databases in the browser.
 *
 * Content: the read-only gurbani.db is served as fixed-size chunks (public/db/) and read on demand
 * with HTTP range requests through sql.js-httpvfs, so a search downloads only the pages it needs.
 * User data: a small sql.js database kept in memory and saved to localStorage after each change.
 */
import { createDbWorker } from 'sql.js-httpvfs';

import { parseSettings } from '../settings';
import { webAsset } from '../web-base';
import type { OpenedDatabases } from './open';
import type { BindValue, Db } from './types';
import { loadSettingsJson, migrateUserDb } from './user';

const USER_DB_KEY = 'gurbani-khoj:user-db';
const SAVE_DELAY_MS = 300;
/** Stop a runaway query from downloading the whole database. */
const MAX_BYTES_PER_QUERY = 40 * 1024 * 1024;

async function openContent(): Promise<Db> {
  const worker = await createDbWorker(
    [{ from: 'jsonconfig', configUrl: webAsset('db/config.json') }],
    webAsset('sqlite.worker.js'),
    webAsset('sql-wasm-httpvfs.wasm'),
    MAX_BYTES_PER_QUERY,
  );
  const readOnly = (): never => {
    throw new Error('The Gurbani database is read-only');
  };
  return {
    getAllAsync: async <T,>(sql: string, params: readonly BindValue[] = []) => (await worker.db.query(sql, [...params])) as T[],
    getFirstAsync: async <T,>(sql: string, params: readonly BindValue[] = []) => {
      const rows = (await worker.db.query(sql, [...params])) as T[];
      return rows[0] ?? null;
    },
    runAsync: async () => readOnly(),
  };
}

interface SqlJsStatement {
  bind(values: BindValue[]): boolean;
  step(): boolean;
  getAsObject(): Record<string, unknown>;
  free(): void;
}

interface SqlJsDatabase {
  prepare(sql: string): SqlJsStatement;
  run(sql: string, params?: BindValue[]): void;
  getRowsModified(): number;
  exec(sql: string): { values: unknown[][] }[];
  export(): Uint8Array;
}

interface SqlJsStatic {
  Database: new (data?: Uint8Array) => SqlJsDatabase;
}

declare global {
  interface Window {
    initSqlJs?: (config: { locateFile: (file: string) => string }) => Promise<SqlJsStatic>;
  }
}

/** sql.js is loaded as a plain script from public/ (its npm build expects Node's fs module). */
function loadSqlJs(): Promise<SqlJsStatic> {
  return new Promise((resolve, reject) => {
    const start = () => {
      if (typeof window.initSqlJs !== 'function') return reject(new Error('Could not load the database engine'));
      window.initSqlJs({ locateFile: (file) => webAsset(`sqljs/${file}`) }).then(resolve, reject);
    };
    if (typeof window.initSqlJs === 'function') return start();
    const script = document.createElement('script');
    script.src = webAsset('sqljs/sql-wasm.js');
    script.onload = start;
    script.onerror = () => reject(new Error('Could not load the database engine'));
    document.head.appendChild(script);
  });
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) binary += String.fromCharCode(...bytes.subarray(i, i + step));
  return btoa(binary);
}

function fromBase64(text: string): Uint8Array {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function readSavedUserDb(): Uint8Array | undefined {
  try {
    const saved = localStorage.getItem(USER_DB_KEY);
    return saved ? fromBase64(saved) : undefined;
  } catch {
    return undefined; // storage blocked or corrupt: start fresh
  }
}

async function openUser(): Promise<Db> {
  const SQL = await loadSqlJs();
  let database: SqlJsDatabase;
  try {
    database = new SQL.Database(readSavedUserDb());
  } catch {
    database = new SQL.Database();
  }

  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  const scheduleSave = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        localStorage.setItem(USER_DB_KEY, toBase64(database.export()));
      } catch {
        // storage full or blocked: changes stay for this visit only
      }
    }, SAVE_DELAY_MS);
  };

  const all = <T,>(sql: string, params: readonly BindValue[]): T[] => {
    const statement = database.prepare(sql);
    try {
      statement.bind([...params]);
      const rows: T[] = [];
      while (statement.step()) rows.push(statement.getAsObject() as T);
      return rows;
    } finally {
      statement.free();
    }
  };

  return {
    getAllAsync: async <T,>(sql: string, params: readonly BindValue[] = []) => all<T>(sql, params),
    getFirstAsync: async <T,>(sql: string, params: readonly BindValue[] = []) => all<T>(sql, params)[0] ?? null,
    runAsync: async (sql: string, params: readonly BindValue[] = []) => {
      database.run(sql, [...params]);
      const changes = database.getRowsModified();
      const lastId = Number(database.exec('SELECT last_insert_rowid()')[0]?.values[0]?.[0] ?? 0);
      scheduleSave();
      return { changes, lastInsertRowId: lastId };
    },
  };
}

export async function openDatabases(): Promise<OpenedDatabases> {
  const [content, user] = await Promise.all([openContent(), openUser()]);
  await migrateUserDb(user);
  const stored = await loadSettingsJson(user);
  return { content, user, settings: parseSettings(stored) };
}
