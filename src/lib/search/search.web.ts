/**
 * Website search: first-letter and word searches run in memory over a compact index downloaded once
 * per granth (public/search-index/ — not public/search, which is the Search screen's address), so typing gives results at once instead of reading the database over
 * the network. Ang search uses the database (an indexed lookup). Translations are filled in afterwards
 * by the search screen (see RESULTS_NEED_DETAILS).
 */
import type { SearchResult } from '../db/content';
import type { Db, SourceId } from '../db/types';
import { webAsset } from '../web-base';
import { parseSourceIndex, searchIndexes, type SourceIndex } from './memory-index';
import { buildSearchQuery, type SearchRequest } from './query';

export { onePerShabad } from './results';

export const RESULTS_NEED_DETAILS = true;

interface IndexManifest {
  order: SourceId[];
  files: Partial<Record<SourceId, string>>;
}

let manifestPromise: Promise<IndexManifest> | null = null;
const indexPromises = new Map<SourceId, Promise<SourceIndex>>();

async function fetchText(path: string): Promise<string> {
  const response = await fetch(webAsset(path));
  if (!response.ok) throw new Error(`Could not download the search index (${response.status})`);
  return response.text();
}

function loadManifest(): Promise<IndexManifest> {
  manifestPromise ??= fetchText('search-index/index.json').then(
    (text) => JSON.parse(text) as IndexManifest,
    (error: unknown) => {
      manifestPromise = null;
      throw error;
    },
  );
  return manifestPromise;
}

function loadIndex(source: SourceId): Promise<SourceIndex> {
  let promise = indexPromises.get(source);
  if (!promise) {
    promise = loadManifest().then(async (manifest) => {
      const file = manifest.files[source];
      if (!file) throw new Error(`No search index for ${source}`);
      return parseSourceIndex(source, await fetchText(`search-index/${file}`));
    });
    promise.catch(() => indexPromises.delete(source));
    indexPromises.set(source, promise);
  }
  return promise;
}

/** Starts downloading the indexes of the chosen granths, so the first search is quick. */
export function prefetchSearchIndex(sources: readonly SourceId[]): void {
  for (const source of sources) loadIndex(source).catch(() => undefined);
}

export async function search(db: Db, req: SearchRequest): Promise<SearchResult[]> {
  if (req.mode === 'ang') {
    const { sql, params } = buildSearchQuery(req);
    return db.getAllAsync<SearchResult>(sql, params);
  }
  if (req.sources.length === 0) throw new Error('Choose at least one granth to search');
  const manifest = await loadManifest();
  const ordered = manifest.order.filter((s) => req.sources.includes(s));
  const indexes = await Promise.all(ordered.map(loadIndex));
  return searchIndexes(indexes, req);
}
