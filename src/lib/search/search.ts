import type { SearchResult } from '../db/content';
import type { Db, SourceId } from '../db/types';
import { buildSearchQuery, type SearchRequest } from './query';

export { onePerShabad } from './results';

/** On phones the database is on the device, so results already carry their translations. */
export const RESULTS_NEED_DETAILS = false;

/** Runs a search. Throws an Error with a user-readable message for unusable input. */
export async function search(db: Db, req: SearchRequest): Promise<SearchResult[]> {
  const { sql, params } = buildSearchQuery(req);
  return db.getAllAsync<SearchResult>(sql, params);
}

/** Nothing to prepare on phones; the website downloads its search index (see search.web.ts). */
export function prefetchSearchIndex(_sources: readonly SourceId[]): void {}
