import { parseIcs, parseRadioChannels } from '../parse-assets';

describe('parseRadioChannels', () => {
  const xml = `<channels>
  <channel name="Darbar Sahib &amp; Live" uid="3">
    <description><![CDATA[Live kirtan]]></description>
    <url stream="audio" bitrate="160kbps" order="1">https://live.example.org:8443/stream</url>
    <!--<url stream="audio" bitrate="64kbps" order="2">![CDATA[http://10.0.0.1/old]]</url>-->
  </channel>
  <!--<channel name="Gone" uid="9"><url bitrate="1">http://gone.example</url></channel>-->
  <channel name="Broken" uid="4"><url bitrate="1">not a url</url></channel>
</channels>`;

  test('reads channels, decodes text and skips commented or invalid streams', () => {
    expect(parseRadioChannels(xml)).toEqual([
      {
        uid: 3,
        name: 'Darbar Sahib & Live',
        description: 'Live kirtan',
        streams: [{ url: 'https://live.example.org:8443/stream', bitrate: '160kbps' }],
      },
    ]);
  });

  test('a yearly rule on a weekday is not treated as a fixed date', () => {
    const ics = ['BEGIN:VEVENT', 'DTSTART;VALUE=DATE:20241027', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'SUMMARY:Bandi Chhor', 'END:VEVENT'].join('\n');
    expect(parseIcs(ics)[0].yearly).toBe(0);
  });
});

describe('parseIcs', () => {
  test('reads calendar name and yearly events', () => {
    const ics = [
      'BEGIN:VCALENDAR',
      'X-WR-CALNAME:Test Jantri',
      'BEGIN:VEVENT',
      'DTSTART;VALUE=DATE:20240105',
      'RRULE:FREQ=YEARLY',
      'SUMMARY:Prakash Purab',
      'DESCRIPTION:A long',
      '  description',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    expect(parseIcs(ics)).toEqual([
      { calendar: 'Test Jantri', date: '2024-01-05', yearly: 1, summary: 'Prakash Purab', description: 'A long description' },
    ]);
  });

  test('a yearly rule on a weekday is not treated as a fixed date', () => {
    const ics = ['BEGIN:VEVENT', 'DTSTART;VALUE=DATE:20241027', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'SUMMARY:Bandi Chhor', 'END:VEVENT'].join('\n');
    expect(parseIcs(ics)[0].yearly).toBe(0);
  });
});
