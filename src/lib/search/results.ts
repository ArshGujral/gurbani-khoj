import type { SearchResult } from '../db/content';

/** Keeps only the first matching line of each shabad, preserving order. */
export function onePerShabad(results: readonly SearchResult[]): SearchResult[] {
  const seen = new Set<string>();
  return results.filter((r) => {
    const key = `${r.source}:${r.shabad_id}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
