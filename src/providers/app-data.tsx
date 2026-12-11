/**
 * Opens the bundled content database and the user's database, loads settings, and makes them
 * available to every screen.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { openDatabases } from '@/lib/db/open';
import type { Db } from '@/lib/db/types';
import { loadSettingsJson, saveSetting } from '@/lib/db/user';
import { DEFAULT_SETTINGS, DESIGN_VERSION, linkLanguage, parseSettings, type Settings } from '@/lib/settings';

interface AppData {
  content: Db;
  user: Db;
  settings: Settings;
  updateSettings: (patch: Partial<Settings>) => void;
  /** Reads the settings again from the user's database (after a backup is restored). */
  reloadSettings: () => Promise<void>;
}

const AppDataContext = createContext<AppData | null>(null);

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; content: Db; user: Db; settings: Settings };

/** One shared open, so a second mount (React StrictMode in development) never copies the database twice. */
let openPromise: Promise<{ content: Db; user: Db; settings: Settings }> | null = null;

function openOnce(): Promise<{ content: Db; user: Db; settings: Settings }> {
  openPromise ??= openDatabases().catch((error: unknown) => {
    openPromise = null;
    throw error;
  });
  return openPromise;
}

/** Moves the user to the Frosted theme once, when the frosted glass look first arrives. */
function adoptNewDesign(user: Db, settings: Settings): Settings {
  if (settings.designVersion >= DESIGN_VERSION) return settings;
  const patch = { theme: 'frosted', designVersion: DESIGN_VERSION } as const;
  for (const [key, value] of Object.entries(patch)) {
    saveSetting(user, key, value).catch(() => {
      // not saved: the switch simply happens again next time
    });
  }
  return { ...settings, ...patch };
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : 'Unknown error';
}

export function AppDataProvider({ children, fallback }: { children: ReactNode; fallback: (error?: string) => ReactNode }) {
  const [state, setState] = useState<LoadState>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    openOnce()
      .then((ready) => !cancelled && setState({ status: 'ready', ...ready, settings: adoptNewDesign(ready.user, ready.settings) }))
      .catch((error: unknown) => !cancelled && setState({ status: 'error', message: describeError(error) }));
    return () => {
      cancelled = true;
    };
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setState((prev) => {
      if (prev.status !== 'ready') return prev;
      // the language choice carries the keyboard, Gurbani script and translations with it
      const linked = linkLanguage(prev.settings, patch);
      const next = parseSettings({ ...prev.settings, ...linked });
      for (const [key, value] of Object.entries(linked)) {
        saveSetting(prev.user, key, next[key as keyof Settings] ?? value).catch(() => {
          // a failed write only loses this preference change; the in-memory value still applies
        });
      }
      return { ...prev, settings: next };
    });
  }, []);

  const reloadSettings = useCallback(async () => {
    if (state.status !== 'ready') return;
    const settings = parseSettings(await loadSettingsJson(state.user));
    setState((prev) => (prev.status === 'ready' ? { ...prev, settings } : prev));
  }, [state]);

  const value = useMemo<AppData | null>(
    () =>
      state.status === 'ready'
        ? { content: state.content, user: state.user, settings: state.settings, updateSettings, reloadSettings }
        : null,
    [state, updateSettings, reloadSettings],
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
