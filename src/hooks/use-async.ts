import { useCallback, useEffect, useRef, useState } from 'react';

export interface AsyncState<T> {
  data: T | undefined;
  error: string | undefined;
  isLoading: boolean;
  reload: () => void;
}

/**
 * Runs `load` whenever `key` changes (or on reload) and ignores results from stale runs.
 * `key` must capture every input that `load` depends on.
 */
export function useAsync<T>(key: string | null, load: () => Promise<T>, options: { keepPrevious?: boolean } = {}): AsyncState<T> {
  const loadRef = useRef(load);
  const [version, setVersion] = useState(0);
  // Each result remembers the run it came from, so a stale result never counts as current.
  const [result, setResult] = useState<{ run: string; data?: T; error?: string } | null>(null);
  const run = key === null ? null : `${version}\u0000${key}`;

  useEffect(() => {
    loadRef.current = load;
  });

  useEffect(() => {
    if (run === null) return;
    let isCurrent = true;
    loadRef.current().then(
      (data) => isCurrent && setResult({ run, data }),
      (error: unknown) => isCurrent && setResult({ run, error: error instanceof Error ? error.message : 'Something went wrong' }),
    );
    return () => {
      isCurrent = false;
    };
  }, [run]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const isCurrentResult = result !== null && result.run === run;
  return {
    // previous data stays visible while loading only when asked (e.g. results while typing)
    data: run === null ? undefined : isCurrentResult || options.keepPrevious ? result?.data : undefined,
    error: isCurrentResult ? result.error : undefined,
    isLoading: run !== null && !isCurrentResult,
    reload,
  };
}

/** A value that only updates after it has stopped changing for `delayMs`. */
export function useDebounced<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(id);
  }, [value, delayMs]);
  return debounced;
}
