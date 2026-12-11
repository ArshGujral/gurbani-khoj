/**
 * Opens the bundled content database and the user's database, loads settings, and makes them
 * available to every screen.
 */
import { importDatabaseFromAssetAsync, openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { fromExpo } from '@/lib/db/expo-adapter';
import type { Db } from '@/lib/db/types';
import { loadSettingsJson, migrateUserDb, saveSetting } from '@/lib/db/user';
import { DEFAULT_SETTINGS, parseSettings, type Settings } from '@/lib/settings';

/** Bump whenever assets/db/gurbani.db is rebuilt so installed apps refresh their copy. */
const CONTENT_DB_VERSION = 1;
const CONTENT_DB_NAME = 'gurbani.db';
const USER_DB_NAME = 'user.db';
const CONTENT_VERSION_KEY = 'contentDbVersion';

interface AppData {
  content: Db;
  user: Db;
  settings: Settings;
  updateSettings: (patch: Partial<Settings>) => void;
}

const AppDataContext = createContext<AppData | null>(null);

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; content: Db; user: Db; settings: Settings };

async function openContent(userDb: Db, stored: Record<string, unknown>): Promise<SQLiteDatabase> {
  const needsRefresh = stored[CONTENT_VERSION_KEY] !== CONTENT_DB_VERSION;
  await importDatabaseFromAssetAsync(CONTENT_DB_NAME, {
    assetId: require('../../assets/db/gurbani.db'),
    forceOverwrite: needsRefresh,
  });
  const database = await openDatabaseAsync(CONTENT_DB_NAME, { useNewConnection: true });
  if (needsRefresh) await saveSetting(userDb, CONTENT_VERSION_KEY, CONTENT_DB_VERSION);
  return database;
}

async function openAll(): Promise<{ content: Db; user: Db; settings: Settings }> {
  const user = fromExpo(await openDatabaseAsync(USER_DB_NAME));
  await migrateUserDb(user);
  const stored = await loadSettingsJson(user);
  const content = fromExpo(await openContent(user, stored));
  return { content, user, settings: parseSettings(stored) };
}

/** One shared open, so a second mount (React StrictMode in development) never copies the database twice. */
let openPromise: Promise<{ content: Db; user: Db; settings: Settings }> | null = null;

function openOnce(): Promise<{ content: Db; user: Db; settings: Settings }> {
  openPromise ??= openAll().catch((error: unknown) => {
    openPromise = null;
    throw error;
  });
  return openPromise;
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : 'Unknown error';
}

export function AppDataProvider({ children, fallback }: { children: ReactNode; fallback: (error?: string) => ReactNode }) {
  const [state, setState] = useState<LoadState>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    openOnce()
      .then((ready) => !cancelled && setState({ status: 'ready', ...ready }))
      .catch((error: unknown) => !cancelled && setState({ status: 'error', message: describeError(error) }));
    return () => {
      cancelled = true;
    };
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setState((prev) => {
      if (prev.status !== 'ready') return prev;
      const next = parseSettings({ ...prev.settings, ...patch });
      for (const [key, value] of Object.entries(patch)) {
        saveSetting(prev.user, key, next[key as keyof Settings] ?? value).catch(() => {
          // a failed write only loses this preference change; the in-memory value still applies
        });
      }
      return { ...prev, settings: next };
    });
  }, []);

  const value = useMemo<AppData | null>(
    () => (state.status === 'ready' ? { content: state.content, user: state.user, settings: state.settings, updateSettings } : null),
    [state, updateSettings],
  );

  if (state.status === 'error') return <>{fallback(state.message)}</>;
  if (!value) return <>{fallback()}</>;
  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppData {
  const data = useContext(AppDataContext);
  if (!data) throw new Error('useAppData must be used inside AppDataProvider');
  return data;
}

/** Settings when inside the provider, otherwise null (e.g. on the loading screen). */
export function useOptionalSettings(): Settings | null {
  return useContext(AppDataContext)?.settings ?? null;
}

export function useSettings(): [Settings, (patch: Partial<Settings>) => void] {
  const { settings, updateSettings } = useAppData();
  return [settings, updateSettings];
}

export { DEFAULT_SETTINGS };
