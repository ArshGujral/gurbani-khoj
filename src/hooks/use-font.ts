/** Loads the classic Gurbani fonts on first use, so only the fonts the reader picked are downloaded. */
import * as Font from 'expo-font';
import { useEffect, useSyncExternalStore } from 'react';

import { FONT_FILES } from '@/constants/fonts';

const listeners = new Set<() => void>();
const pending = new Set<string>();
const failed = new Set<string>();

function notify(): void {
  for (const listener of listeners) listener();
}

/** Starts loading a font family; resolves when it is ready (or has failed). */
export async function ensureFont(family: string | null): Promise<void> {
  if (!family || Font.isLoaded(family) || pending.has(family) || failed.has(family)) return;
  const file = FONT_FILES[family];
  if (file === undefined) return;
  pending.add(family);
  try {
    await Font.loadAsync({ [family]: file });
  } catch {
    failed.add(family);
  } finally {
    pending.delete(family);
    notify();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * The family to draw with once it has loaded, or null while it is loading (callers then fall back
 * to Unicode text in Noto Sans).
 */
export function useLoadedFont(family: string | null): string | null {
  const isReady = useSyncExternalStore(
    subscribe,
    () => (family ? Font.isLoaded(family) : false),
    () => false,
  );
  useEffect(() => {
    void ensureFont(family);
  }, [family]);
  return isReady ? family : null;
}
