import { parseHukamnama } from '../hukamnama';

describe('parseHukamnama', () => {
  test('reads the ang, verses and English of a BaniDB answer', () => {
    const body = {
      date: { gregorian: { date: 11, month: 12, year: 2026 } },
      shabads: [
        {
          shabadInfo: { pageNo: 683 },
          verses: [
            { verse: { unicode: 'ਧਨਾਸਰੀ ਮਹਲਾ ੫ ॥' }, translation: { en: { bdb: 'Dhanaasaree, Fifth Mehl:' } } },
            { verse: { unicode: 'ਜਤਨ ਕਰੈ ਮਾਨੁਖ ਡਹਕਾਵੈ' }, translation: {} },
          ],
        },
      ],
    };
    const result = parseHukamnama(body);
    expect(result.date).toContain('2026');
    expect(result.date).toMatch(/Dec/);
    expect(result.shabads[0]).toEqual({
      ang: 683,
      verses: ['ਧਨਾਸਰੀ ਮਹਲਾ ੫ ॥', 'ਜਤਨ ਕਰੈ ਮਾਨੁਖ ਡਹਕਾਵੈ'],
      english: ['Dhanaasaree, Fifth Mehl:', null],
    });
  });

  test('rejects an answer without shabads', () => {
    expect(() => parseHukamnama({ shabads: [] })).toThrow('No Hukamnama');
    expect(() => parseHukamnama('nonsense')).toThrow('unexpected');
  });
});
