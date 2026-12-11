import Database from 'better-sqlite3';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { asciiToUnicode } from '../ascii-to-unicode';
import { unicodeToAscii } from '../unicode-to-ascii';

const DB_PATH = join(__dirname, '../../../../assets/db/gurbani.db');

describe('unicodeToAscii', () => {
  it('writes sihari before its consonant cluster', () => {
    expect(unicodeToAscii('ਸਤਿ ਨਾਮੁ')).toBe('siq nwmu');
    expect(unicodeToAscii('ਪ੍ਰਿਅ')).toBe('ipRA');
  });

  it('handles independent vowels, nukta letters, pairin and symbols', () => {
    expect(unicodeToAscii('ੴ ਇਕ ਓਅੰਕਾਰ ॥')).toBe('<> iek EAMkwr ]');
    expect(unicodeToAscii('ਖ਼ੁਦਾ')).toBe('^udw');
    expect(unicodeToAscii('ਸ੍ਵਾਮੀ')).toBe('sÍwmI');
  });

  const run = existsSync(DB_PATH) ? it : it.skip;
  run('round-trips every Gurbani line in the database', () => {
    const db = new Database(DB_PATH, { readonly: true });
    const rows = db.prepare('SELECT gurmukhi FROM lines').all() as { gurmukhi: string }[];
    db.close();
    const failures = rows
      .map((r) => r.gurmukhi.normalize('NFC'))
      // one source line types nukta after sihari (ਕਿ਼); the font has no way to write that order
      .filter((line) => !line.includes('\u0A3F\u0A3C'))
      .filter((line) => asciiToUnicode(unicodeToAscii(line)).normalize('NFC') !== line);
    expect({ count: failures.length, sample: failures.slice(0, 5) }).toEqual({ count: 0, sample: [] });
    expect(rows.length).toBeGreaterThan(100000);
  });
});
