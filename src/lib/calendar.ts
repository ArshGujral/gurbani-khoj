import type { CalendarEvent } from './db/content';

/** ISO date (YYYY-MM-DD) in local time. */
export function isoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** Month-day in a given year; 29 February falls on 28 February in other years. */
function onDayOfYear(year: number, monthDay: string): string {
  return `${year}-${monthDay === '02-29' && !isLeapYear(year) ? '02-28' : monthDay}`;
}

/** The date a (possibly yearly) event falls on within the year of `around`, or the next year if needed. */
export function occurrenceDate(event: Pick<CalendarEvent, 'date' | 'yearly'>, fromIso: string): string {
  if (!event.yearly) return event.date;
  const year = Number(fromIso.slice(0, 4));
  const sameYear = onDayOfYear(year, event.date.slice(5));
  return sameYear >= fromIso ? sameYear : onDayOfYear(year + 1, event.date.slice(5));
}

export interface DayGroup {
  date: string;
  events: CalendarEvent[];
}

/** Groups events by the day they occur on, sorted by date, without duplicate summaries per day. */
export function groupByDay(events: readonly CalendarEvent[], fromIso: string): DayGroup[] {
  const byDay = new Map<string, CalendarEvent[]>();
  for (const event of events) {
    const day = occurrenceDate(event, fromIso);
    const list = byDay.get(day) ?? [];
    if (!list.some((e) => e.summary === event.summary)) byDay.set(day, [...list, event]);
  }
  return [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, list]) => ({ date, events: list }));
}
