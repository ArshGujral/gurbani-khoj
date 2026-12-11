import { fromBase64, isSqliteFile, toBase64 } from '../web-user-store';

function sqliteBytes(size = 4096, marker = 0): Uint8Array {
  const bytes = new Uint8Array(size);
  bytes.set(Array.from('SQLite format 3\u0000', (c) => c.charCodeAt(0)));
  bytes[size - 1] = marker;
  return bytes;
}

describe('web user store', () => {
  test('accepts only whole SQLite files', () => {
    expect(isSqliteFile(sqliteBytes())).toBe(true);
    expect(isSqliteFile(undefined)).toBe(false);
    expect(isSqliteFile(new Uint8Array(0))).toBe(false);
    expect(isSqliteFile(sqliteBytes().subarray(0, 100))).toBe(false);
    const wrong = sqliteBytes();
    wrong[0] = 0;
    expect(isSqliteFile(wrong)).toBe(false);
  });

  test('base64 round-trips large databases exactly', () => {
    const bytes = sqliteBytes(200_000, 7);
    for (let i = 16; i < bytes.length; i += 1) bytes[i] = (i * 31) & 0xff;
    expect(fromBase64(toBase64(bytes))).toEqual(bytes);
  });
});
