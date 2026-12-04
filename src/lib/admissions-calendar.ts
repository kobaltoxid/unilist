export interface AdmissionCalendarEvent {
  id: string;
  date: string;
  time?: string;
  summary: string;
  description: string;
}

const calendarStamp = (date: Date) => date.toISOString().replace(/[-:]|\.\d+/g, '');
const calendarDay = (date: string) => date.replaceAll('-', '');

export function convertSofiaTimeToUtc(date: string, time: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const wallClockAsUtc = Date.UTC(year, month - 1, day, hour, minute);
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Sofia', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).formatToParts(new Date(wallClockAsUtc));
  const part = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((candidate) => candidate.type === type)?.value);
  const sofiaOffset = Date.UTC(part('year'), part('month') - 1, part('day'), part('hour'), part('minute')) - wallClockAsUtc;
  return new Date(wallClockAsUtc - sofiaOffset);
}

function calendarStart(event: AdmissionCalendarEvent): string {
  if (!event.time) return `DTSTART;VALUE=DATE:${calendarDay(event.date)}`;
  return `DTSTART:${calendarStamp(convertSofiaTimeToUtc(event.date, event.time))}`;
}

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
    calendarStart(event),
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
