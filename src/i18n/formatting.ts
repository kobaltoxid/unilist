import type { Language } from './language';

const weekdayNames: Record<Language, string[]> = {
  bg: ['', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'нд'],
  en: ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
};

export function formatWeekdays(days: number[], language: Language): string {
  const names = weekdayNames[language];
  const sortedDays = [...days].sort((first, second) => first - second);
  const areConsecutive = sortedDays.every((day, index) => index === 0 || day === sortedDays[index - 1] + 1);
  if (areConsecutive && sortedDays.length > 1) {
    return `${names[sortedDays[0]]}–${names[sortedDays.at(-1)!]}`;
  }
  return sortedDays.map((day) => names[day]).join(', ');
}

export function formatDate(date: Date, language: Language, compact = false): string {
  const locale = language === 'bg' ? 'bg-BG' : 'en-GB';
  return date.toLocaleDateString(locale, {
    day: 'numeric',
    month: compact ? 'short' : 'long',
    year: compact ? undefined : 'numeric',
    timeZone: 'UTC',
  });
}

export function formatPhoneLink(phone: string): string {
  const phoneNumber = phone.replace(/[^\d+]/g, '');
  return phoneNumber.startsWith('0') ? `tel:+359${phoneNumber.slice(1)}` : `tel:${phoneNumber}`;
}
