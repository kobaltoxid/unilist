import { daysUntilDeadline, type ApplicationDeadline } from './deadline';

interface DeadlineLabels {
  official: string;
  estimate: string;
  past: string;
  closesToday: string;
  closesTomorrow: string;
  closesIn: string;
}

export function deadlineStatus(deadline: ApplicationDeadline, today: string, labels: DeadlineLabels) {
  if (deadline.estimated) return { label: labels.estimate, tone: 'estimated' };
  if (deadline.past) return { label: labels.past, tone: 'past' };

  const days = daysUntilDeadline(deadline.date, today);
  if (days > 21) return { label: labels.official, tone: 'official' };
  if (days === 0) return { label: labels.closesToday, tone: 'urgent' };
  if (days === 1) return { label: labels.closesTomorrow, tone: 'urgent' };
  return { label: labels.closesIn.replace('{count}', String(days)), tone: 'urgent' };
}
