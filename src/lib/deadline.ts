import type { AdmissionTrack, University } from '../data/schema';

export const admissionLevels = ['bachelor', 'master', 'doctor'] as const;

export interface ApplicationDeadline {
  date: string;
  estimated: boolean;
  past: boolean;
}

export function currentDateInSofia(at = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Sofia',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(at);
}

export function daysUntilDeadline(date: string, currentDate: string): number {
  return Math.round((Date.parse(date) - Date.parse(currentDate)) / 86_400_000);
}

export function resolveApplicationDeadline(
  publishedDate: string,
  currentDate: string,
  allowProjection = true,
): ApplicationDeadline {
  if (!allowProjection || publishedDate >= currentDate) {
    return { date: publishedDate, estimated: false, past: publishedDate < currentDate };
  }

  return { date: projectDeadlineDate(publishedDate, currentDate), estimated: true, past: false };
}

// Prefers the nearest confirmed date and falls back to the nearest projection only when no confirmed date is open.
export function selectLeadDeadline<T extends { next: ApplicationDeadline }>(deadlines: T[]): T | undefined {
  const upcoming = deadlines.filter(({ next }) => !next.past)
    .sort((first, second) => first.next.date.localeCompare(second.next.date));
  return upcoming.find(({ next }) => !next.estimated) ?? upcoming[0];
}

function projectDeadlineDate(publishedDate: string, currentDate: string): string {
  const [, month, day] = publishedDate.split('-').map(Number);
  const currentYear = Number(currentDate.slice(0, 4));
  const deadlineThisYear = formatValidDate(currentYear, month, day);
  return deadlineThisYear >= currentDate ? deadlineThisYear : formatValidDate(currentYear + 1, month, day);
}

function formatValidDate(year: number, month: number, day: number): string {
  const lastDayOfMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const validDay = Math.min(day, lastDayOfMonth);
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(validDay).padStart(2, '0')}`;
}

export function getAdmissionTrackDeadlines(track: AdmissionTrack) {
  const additionalDeadlines = (track.additionalDeadlines ?? []).map((deadline) => ({
    ...deadline,
    project: deadline.project ?? false,
  }));
  if (!track.deadline) return additionalDeadlines;
  return [{ ...track.deadline, project: track.deadline.project ?? true }, ...additionalDeadlines];
}

export function getMainAdmissionDeadlines(admission: University['admission']) {
  return admissionLevels.flatMap((level) => {
    const deadline = admission?.[level]?.deadline;
    return deadline ? [{ level, ...deadline, project: deadline.project ?? true }] : [];
  });
}
