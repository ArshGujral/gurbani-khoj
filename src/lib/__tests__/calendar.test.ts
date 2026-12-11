import type { CalendarEvent } from '../db/content';
import { addDays, groupByDay, isoDate, occurrenceDate } from '../calendar';

function event(date: string, yearly: number, summary: string): CalendarEvent {
  return { id: 0, calendar: 'Test', date, yearly, summary, description: '' };
}

describe('calendar helpers', () => {
  test('isoDate and addDays work across month ends', () => {
    expect(isoDate(addDays(new Date(2026, 0, 31), 1))).toBe('2026-02-01');
  });

  test('yearly events move to this year, or next year once passed', () => {
    expect(occurrenceDate(event('2014-12-25', 1, 'x'), '2026-12-11')).toBe('2026-12-25');
    expect(occurrenceDate(event('2014-01-05', 1, 'x'), '2026-12-11')).toBe('2027-01-05');
    expect(occurrenceDate(event('2015-01-05', 0, 'x'), '2026-12-11')).toBe('2015-01-05');
  });

  test('29 February falls on 28 February in other years', () => {
    expect(occurrenceDate(event('2016-02-29', 1, 'x'), '2026-01-01')).toBe('2026-02-28');
    expect(occurrenceDate(event('2016-02-29', 1, 'x'), '2028-01-01')).toBe('2028-02-29');
  });

  test('groups by day, sorted, dropping the same event from several calendars', () => {
    const groups = groupByDay(
      [event('2014-12-27', 1, 'Shaheedi Purab'), event('2014-12-25', 1, 'Prakash Purab'), event('2016-12-25', 1, 'Prakash Purab')],
      '2026-12-11',
    );
    expect(groups.map((g) => [g.date, g.events.length])).toEqual([
      ['2026-12-25', 1],
      ['2026-12-27', 1],
    ]);
  });
});
