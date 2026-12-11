/**
 * Where the website keeps the user's database (favorites, settings, history) on the device.
 *
 * Two independent copies, so losing one never loses the data:
 * - IndexedDB (main): holds the latest copy and the one before it, written in one transaction.
 * - localStorage (mirror): the same bytes, written synchronously, so a save made as the app closes
 *   always lands even if the IndexedDB write is cut short.
 * On load every copy is checked (it must be an SQLite file) and the first good one wins.
 * Each launch also asks the browser to keep this site's storage (navigator.storage.persist), which
 * iOS grants to apps added to the Home Screen.
 */
import type { StorageProtection } from './save-status';

const IDB_NAME = 'gurbani-khoj';
const IDB_STORE = 'user-db';
const MAIN_KEY = 'main';
const PREVIOUS_KEY = 'previous';
/** The key the website used before IndexedDB; still written as the mirror. */
export const MIRROR_KEY = 'gurbani-khoj:user-db';

const SQLITE_HEADER = 'SQLite format 3\u0000';

/** Is this an SQLite database file (and not an empty or cut-off one)? */
export function isSqliteFile(bytes: Uint8Array | undefined): bytes is Uint8Array {
  if (!bytes || bytes.length < 512) return false;
  for (let i = 0; i < SQLITE_HEADER.length; i += 1) if (bytes[i] !== SQLITE_HEADER.charCodeAt(i)) return false;
  return true;
}

export function toBase64(bytes: Uint8Array): string {
  let binary = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) binary += String.fromCharCode(...bytes.subarray(i, i + step));
  return btoa(binary);
}

export function fromBase64(text: string): Uint8Array {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function openIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB is not available'));
    const request = indexedDB.open(IDB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(IDB_STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open IndexedDB'));
  });
}

let idb: Promise<IDBDatabase> | null = null;
function database(): Promise<IDBDatabase> {
  idb ??= openIdb().catch((error: unknown) => {
    idb = null;
    throw error;
  });
  return idb;
}

async function readIdb(key: string): Promise<Uint8Array | undefined> {
  const db = await database();
  return new Promise((resolve, reject) => {
    const request = db.transaction(IDB_STORE, 'readonly').objectStore(IDB_STORE).get(key);
    request.onsuccess = () => resolve(request.result instanceof Uint8Array ? request.result : undefined);
    request.onerror = () => reject(request.error ?? new Error('Could not read IndexedDB'));
  });
}

async function writeIdb(bytes: Uint8Array): Promise<void> {
  const db = await database();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(IDB_STORE, 'readwrite');
    const store = transaction.objectStore(IDB_STORE);
    const current = store.get(MAIN_KEY);
    current.onsuccess = () => {
      // keep the copy being replaced, so a bad write can fall back one step
      if (isSqliteFile(current.result as Uint8Array | undefined)) store.put(current.result, PREVIOUS_KEY);
      store.put(bytes, MAIN_KEY);
    };
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error('Could not write IndexedDB'));
    transaction.onabort = () => reject(transaction.error ?? new Error('IndexedDB write was cut short'));
  });
}

function readMirror(): Uint8Array | undefined {
  try {
    const saved = localStorage.getItem(MIRROR_KEY);
    return saved ? fromBase64(saved) : undefined;
  } catch {
    return undefined;
  }
}

/** Writes the mirror; false when the browser refused (storage full or blocked). */
function writeMirror(bytes: Uint8Array): boolean {
  try {
    localStorage.setItem(MIRROR_KEY, toBase64(bytes));
    return true;
  } catch {
    // a mirror that could not be updated must not be mistaken for the newer copy later
    try {
      localStorage.removeItem(MIRROR_KEY);
    } catch {
      // storage blocked entirely
    }
    return false;
  }
}

/** The newest good copy of the user's database, or undefined on a first visit. */
export async function loadUserBytes(): Promise<Uint8Array | undefined> {
  const tryIdb = async (key: string) => {
    try {
      return await readIdb(key);
    } catch {
      return undefined;
    }
  };
  const main = await tryIdb(MAIN_KEY);
  const mirror = readMirror();
  // the mirror is written synchronously as the app closes, so it can be newer than IndexedDB
  if (isSqliteFile(main) && isSqliteFile(mirror)) return mirror.length !== main.length || !sameBytes(main, mirror) ? mirror : main;
  if (isSqliteFile(main)) return main;
  if (isSqliteFile(mirror)) return mirror;
  const previous = await tryIdb(PREVIOUS_KEY);
  return isSqliteFile(previous) ? previous : undefined;
}

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) return false;
  return true;
}

/** Saves both copies. Resolves to false only when neither copy could be written. */
export async function saveUserBytes(bytes: Uint8Array): Promise<boolean> {
  const mirrored = writeMirror(bytes);
  try {
    await writeIdb(bytes);
    return true;
  } catch {
    return mirrored;
  }
}

/** Saves at once as the page goes away: the mirror synchronously, IndexedDB as far as it gets. */
export function saveUserBytesNow(bytes: Uint8Array): void {
  writeMirror(bytes);
  writeIdb(bytes).catch(() => {
    // the mirror already holds this copy
  });
}

/** Asks the browser not to clear this site's storage; reports whether it agreed. */
export async function protectStorage(): Promise<StorageProtection> {
  try {
    if (!navigator.storage?.persist) return 'unknown';
    if (await navigator.storage.persisted()) return 'kept';
    return (await navigator.storage.persist()) ? 'kept' : 'may-be-cleared';
  } catch {
    return 'unknown';
  }
}
