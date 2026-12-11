import type { SearchResult } from '../db/content';
import type { Db } from '../db/types';
import { buildSearchQuery, type SearchRequest } from './query';

/** Runs a search. Throws an Error with a user-readable message for unusable input. */
export async function search(db: Db, req: SearchRequest): Promise<SearchResult[]> {
  const { sql, params } = buildSearchQuery(req);
  return db.getAllAsync<SearchResult>(sql, params);
}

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
