/** Parsers for the non-scripture assets: iCalendar jantri files and the radio channel list. */

export interface CalendarEvent {
  calendar: string;
  date: string; // YYYY-MM-DD
  yearly: 0 | 1;
  summary: string;
  description: string;
}

/** RFC 5545 line unfolding: a line starting with a space continues the previous one. */
function unfold(ics: string): string[] {
  return ics.replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
}

function unescapeIcs(value: string): string {
  return value.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1').trim();
}

function propertyValue(line: string): { name: string; value: string } | null {
  const colon = line.indexOf(':');
  if (colon < 0) return null;
  const name = line.slice(0, colon).split(';')[0].toUpperCase();
  return { name, value: line.slice(colon + 1) };
}

export function parseIcs(ics: string): CalendarEvent[] {
  const lines = unfold(ics);
  const calendar = lines.find((l) => l.startsWith('X-WR-CALNAME:'))?.slice('X-WR-CALNAME:'.length).trim() ?? 'Calendar';
  const events: CalendarEvent[] = [];
  let current: Record<string, string> | null = null;
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') {
      current = {};
      continue;
    }
    if (line === 'END:VEVENT' && current) {
      const date = /^(\d{4})(\d{2})(\d{2})/.exec(current.DTSTART ?? '');
      if (date && current.SUMMARY) {
        events.push({
          calendar,
          date: `${date[1]}-${date[2]}-${date[3]}`,
          // a rule like BYDAY=-1SU moves each year, so only its dated occurrence is kept
          yearly: /FREQ=YEARLY/.test(current.RRULE ?? '') && !/BYDAY=/.test(current.RRULE ?? '') ? 1 : 0,
          summary: unescapeIcs(current.SUMMARY),
          description: unescapeIcs(current.DESCRIPTION ?? ''),
        });
      }
      current = null;
      continue;
    }
    if (!current) continue;
    const prop = propertyValue(line);
    if (prop && current[prop.name] === undefined) current[prop.name] = prop.value;
  }
  return events;
}

export interface RadioChannel {
  uid: number;
  name: string;
  description: string;
  streams: { url: string; bitrate: string }[];
}

function decodeXml(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .trim();
}

const CHANNEL = /<channel\s+name="([^"]*)"\s+uid="(\d+)"\s*>([\s\S]*?)<\/channel>/g;
const DESCRIPTION = /<description>([\s\S]*?)<\/description>/;
const URL = /<url\b([^>]*)>([\s\S]*?)<\/url>/g;
const BITRATE = /bitrate="([^"]*)"/;
const XML_COMMENT = /<!--[\s\S]*?-->/g;
const HTTP_URL = /^https?:\/\/\S+$/;

/** Parses the bundled channels.xml (a small, trusted, regular file). */
export function parseRadioChannels(xml: string): RadioChannel[] {
  const live = xml.replace(XML_COMMENT, '');
  return [...live.matchAll(CHANNEL)]
    .map((m) => ({
      uid: Number(m[2]),
      name: decodeXml(m[1]),
      description: decodeXml(DESCRIPTION.exec(m[3])?.[1] ?? ''),
      streams: [...m[3].matchAll(URL)]
        .map((u) => ({ url: decodeXml(u[2]), bitrate: BITRATE.exec(u[1])?.[1] ?? '' }))
        .filter((stream) => HTTP_URL.test(stream.url)),
    }))
    .filter((channel) => channel.streams.length > 0);
}
