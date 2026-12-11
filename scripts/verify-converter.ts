/**
 * Dev check: converts every SGGS line of the Gurbani Searcher export with asciiToUnicode and
 * compares it with the Unicode text of the same ang/line in the ShabadOS database.
 * Usage: npx tsx scripts/verify-converter.ts <sggs.jsonl> <shabados master.sqlite>
 */
import Database from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import { asciiToUnicode } from '../src/lib/gurmukhi/ascii-to-unicode';
import { normalizeForCompare } from '../src/lib/gurmukhi/normalize';

const [jsonlPath, sqlitePath] = process.argv.slice(2);
if (!jsonlPath || !sqlitePath) {
  console.error('usage: verify-converter <sggs.jsonl> <master.sqlite>');
  process.exit(1);
}

const db = new Database(sqlitePath, { readonly: true });
const reference = new Map<string, Set<string>>();
const rows = db
  .prepare("select data, additional from asset_lines where asset_id = 'SSA2' and type = 'primary'")
  .all() as { data: string; additional: string }[];
for (const row of rows) {
  const meta = JSON.parse(row.additional) as { page: number; line?: number };
  const key = `${meta.page}:${meta.line ?? 0}`;
  const set = reference.get(key) ?? new Set<string>();
  set.add(normalizeForCompare(row.data).replace(/[॥੦-੯\s]/g, ''));
  reference.set(key, set);
}

let total = 0;
let matched = 0;
const misses: string[] = [];
for (const line of readFileSync(jsonlPath, 'utf8').split('\n')) {
  if (!line.trim()) continue;
  const doc = JSON.parse(line) as Record<string, string>;
  if (!doc.fieldDesGurmukhi) continue;
  total += 1;
  const loose = (s: string) => normalizeForCompare(s).replace(/[॥੦-੯\s]/g, '');
  const converted = loose(asciiToUnicode(doc.fieldDesGurmukhi));
  const candidates = reference.get(`${doc.fieldPage}:${doc.fieldLineNumber}`);
  if (candidates?.has(converted)) matched += 1;
  else if (misses.length < 25) {
    misses.push(`${doc.fieldPage}:${doc.fieldLineNumber}\n  ours: ${converted}\n  ref : ${[...(candidates ?? [])].join(' | ')}`);
  }
}
console.log(`matched ${matched}/${total} (${((matched / total) * 100).toFixed(2)}%)`);
console.log(misses.join('\n'));
