export interface AdmissionCalendarEvent {
  id: string;
  date: string;
  summary: string;
  description: string;
}

const calendarStamp = (date: Date) => date.toISOString().replace(/[-:]|\.\d+/g, '');
const calendarDay = (date: string) => date.replaceAll('-', '');

function escapeCalendarText(text: string): string {
  return text.replaceAll('\\', '\\\\').replace(/\r?\n/g, '\\n').replace(/[;,]/g, '\\$&');
}

function foldCalendarLine(line: string): string {
  const encoder = new TextEncoder();
  const segments: string[] = [];
  let segment = '';
  let size = 0;
  for (const character of line) {
    const characterSize = encoder.encode(character).length;
    if (size + characterSize > 75) {
      segments.push(segment);
      segment = ' ';
      size = 1;
    }
    segment += character;
    size += characterSize;
  }
  segments.push(segment);
  return segments.join('\r\n');
}

function calendarEventLines(event: AdmissionCalendarEvent, stamp: string): string[] {
  return [
    'BEGIN:VEVENT',
    `UID:${event.id}@unilist.bg`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${calendarDay(event.date)}`,
    `SUMMARY:${escapeCalendarText(event.summary)}`,
    `DESCRIPTION:${escapeCalendarText(event.description)}`,
    'END:VEVENT',
  ];
}

export function createAdmissionsCalendar(events: AdmissionCalendarEvent[], now = new Date()): string {
  const stamp = calendarStamp(now);
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//unilist.bg//Admissions deadlines//EN',
    ...events.flatMap((event) => calendarEventLines(event, stamp)),
    'END:VCALENDAR',
    '',
  ].map(foldCalendarLine).join('\r\n');
}
