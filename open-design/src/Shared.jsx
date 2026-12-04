import { createFormatters, daysBetween, todayISO } from './model.js';

const iconShapes = {
  unis: (
    <>
      <path d="M3 10l9-5 9 5-9 5-9-5z" />
      <path d="M7 12.5V17c3 2 7 2 10 0v-4.5" />
    </>
  ),
  programs: <path d="M4 5h16M4 12h16M4 19h10" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6" />
      <path d="M20 20l-4.5-4.5" />
    </>
  ),
  cal: (
    <>
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M8 3v4M16 3v4M4 10h16" />
    </>
  ),
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a1 1 0 01-1 1A16 16 0 014 5a1 1 0 011-1z" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  refresh: (
    <>
      <path d="M20 11a8 8 0 00-14.5-4.5L4 8M4 4v4h4" />
      <path d="M4 13a8 8 0 0014.5 4.5L20 16M20 20v-4h-4" />
    </>
  ),
  share: (
    <>
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="6" r="2.5" />
      <circle cx="18" cy="18" r="2.5" />
      <path d="M8.2 10.8l7.6-3.6M8.2 13.2l7.6 3.6" />
    </>
  ),
};

export function Icon({ name }) {
  return (
    <svg
      className="od-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {iconShapes[name]}
    </svg>
  );
}

export function FilterCount({ count }) {
  return (
    <span className="count" hidden={!count}>
      {count}
    </span>
  );
}

function urgencyMessage(days) {
  if (days <= 0) return 'closesToday';
  if (days === 1) return 'closesTomorrow';
  return 'closesIn';
}

export function DeadlineBadge({ deadline, language }) {
  const { t, fmtDate } = createFormatters(language);
  const days = daysBetween(todayISO, deadline.date);
  if (deadline.estimated) {
    return <span className="badge badge-est">{t('estimate', { date: fmtDate(deadline.base) })}</span>;
  }
  if (days <= 21) {
    return <span className="badge badge-urgent">{t(urgencyMessage(days), { n: days })}</span>;
  }
  return <span className="badge badge-ok">{t('official')}</span>;
}
