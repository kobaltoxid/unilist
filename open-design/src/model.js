import { messages } from './messages.js';
import { CITIES } from './sampleCatalog.js';

export { CITIES, PROGRAMS, SU, TOTAL_PROGRAMS, UNI, UNIS } from './sampleCatalog.js';

export const LEVEL_KEY = { b: 'bachelor', m: 'master', d: 'doctor', m2: 'masterSummer' };
export const todayISO = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Sofia' }).format(new Date());

const millisecondsPerDay = 86_400_000;

export function daysBetween(start, end) {
  return Math.round((Date.parse(end) - Date.parse(start)) / millisecondsPerDay);
}

function resolveDeadline(base) {
  if (base >= todayISO) return { date: base, base, estimated: false };
  const [baseYear, month, day] = base.split('-').map(Number);
  let date = base;
  for (let year = baseYear + 1; date < todayISO; year += 1) {
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    date = new Date(Date.UTC(year, month - 1, Math.min(day, lastDay))).toISOString().slice(0, 10);
  }
  return { date, base, estimated: true };
}

export function deadlinesOf(university) {
  return Object.entries(university.dl)
    .map(([lvl, date]) => ({ lvl, ...resolveDeadline(date) }))
    .sort(
      (left, right) =>
        left.date.localeCompare(right.date) || Number(left.estimated) - Number(right.estimated),
    );
}

export function nearest(university) {
  return deadlinesOf(university)[0];
}

function makeFormatters(language) {
  const languageIndex = language === 'bg' ? 0 : 1;
  const locale = language === 'bg' ? 'bg-BG' : 'en-GB';
  const dateFormatter = (options) => new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' });
  const longDate = dateFormatter({ day: 'numeric', month: 'long', year: 'numeric' });
  const shortDate = dateFormatter({ day: 'numeric', month: 'short' });
  const shortMonth = dateFormatter({ month: 'short' });
  const currency = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  });

  return {
    t: (key, variables = {}) =>
      messages[key][languageIndex].replace(/\{(\w+)\}/g, (_, name) => variables[name] ?? ''),
    loc: (text) => text[language],
    cityName: (city) => CITIES[city][languageIndex],
    fmtDate: (date) => longDate.format(new Date(date)),
    fmtShort: (date) => shortDate.format(new Date(date)),
    dayOf: (date) => String(Number(date.slice(8, 10))),
    monthOf: (date) => shortMonth.format(new Date(date)).replace('.', ''),
    money: (amount) => currency.format(amount),
    locale,
  };
}

const formatters = {
  bg: makeFormatters('bg'),
  en: makeFormatters('en'),
};

export function createFormatters(language) {
  return formatters[language];
}
