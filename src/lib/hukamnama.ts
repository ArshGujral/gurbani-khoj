/** Today's Hukamnama from Sri Darbar Sahib, as published by BaniDB (api.banidb.com). */

const HUKAMNAMA_URL = 'https://api.banidb.com/v2/hukamnamas/today';
const TIMEOUT_MS = 15_000;

export interface HukamnamaShabad {
  ang: number;
  /** Unicode Gurmukhi verses, in order. */
  verses: string[];
  /** English translation per verse, where BaniDB has one. */
  english: (string | null)[];
}

export interface Hukamnama {
  date: string;
  shabads: HukamnamaShabad[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function englishOf(translation: unknown): string | null {
  if (!isRecord(translation) || !isRecord(translation.en)) return null;
  const en = translation.en;
  for (const key of ['bdb', 'ms', 'ssk']) {
    if (typeof en[key] === 'string' && en[key]) return en[key] as string;
  }
  return null;
}

/** BaniDB gives { date, month, year } with a numeric month; shown as "11 December 2026". */
function formatDate(gregorian: unknown): string {
  if (!isRecord(gregorian)) return '';
  const [d, m, y] = [Number(gregorian.date), Number(gregorian.month), Number(gregorian.year)];
  if (Number.isInteger(d) && Number.isInteger(m) && Number.isInteger(y)) {
    return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  }
  return [gregorian.date, gregorian.month, gregorian.year].filter((x) => typeof x === 'number' || typeof x === 'string').join(' ');
}

/** Reads BaniDB's answer defensively: anything unexpected is dropped rather than trusted. */
export function parseHukamnama(body: unknown): Hukamnama {
  if (!isRecord(body) || !Array.isArray(body.shabads)) throw new Error('The Hukamnama service sent an unexpected answer');
  const date = formatDate(isRecord(body.date) ? body.date.gregorian : undefined);
  const shabads: HukamnamaShabad[] = [];
  for (const s of body.shabads) {
    if (!isRecord(s) || !isRecord(s.shabadInfo) || !Array.isArray(s.verses)) continue;
    const ang = Number(s.shabadInfo.pageNo);
    const verses = s.verses.filter(isRecord);
    const text = verses.map((v) => (isRecord(v.verse) && typeof v.verse.unicode === 'string' ? v.verse.unicode : ''));
    if (!Number.isInteger(ang) || text.every((t) => !t)) continue;
    shabads.push({ ang, verses: text, english: verses.map((v) => englishOf(v.translation)) });
  }
  if (shabads.length === 0) throw new Error('No Hukamnama has been published yet today');
  return { date, shabads };
}

export async function fetchHukamnama(): Promise<Hukamnama> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(HUKAMNAMA_URL, { signal: controller.signal });
    if (!response.ok) throw new Error(`The Hukamnama service answered ${response.status}`);
    return parseHukamnama(await response.json());
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw new Error('The Hukamnama service took too long. Check your internet connection.');
    if (error instanceof TypeError) throw new Error('Could not reach the Hukamnama service. Check your internet connection.');
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
