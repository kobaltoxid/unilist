import { formatDate } from '../i18n/formatting';
import { currentDateInSofia, resolveApplicationDeadline } from '../lib/deadline';

export function initializeApplicationDeadlines(): void {
  updateApplicationDeadlines();
  window.setInterval(updateApplicationDeadlines, 60_000);
}

function updateApplicationDeadlines(): void {
  const currentDate = currentDateInSofia();
  document.querySelectorAll<HTMLElement>('[data-deadline]').forEach((element) => {
    updateDeadlineElement(element, currentDate);
  });
  document.dispatchEvent(new Event('deadlines-updated'));
}

function updateDeadlineElement(element: HTMLElement, currentDate: string): void {
  const { deadline: publishedDate, project, template, lang } = element.dataset;
  const dateElement = element.querySelector('time');
  const noteElement = element.querySelector('.deadline-note');
  if (!publishedDate || !template || !dateElement || !noteElement) return;

  const deadline = resolveApplicationDeadline(publishedDate, currentDate, project === 'true');
  const formattedDate = formatDate(new Date(`${deadline.date}T00:00:00Z`), lang === 'en' ? 'en' : 'bg');
  dateElement.dateTime = deadline.date;
  dateElement.textContent = template.replace('{date}', formattedDate);
  element.classList.toggle('estimated', deadline.estimated);
  element.classList.toggle('past', deadline.past);
  if (deadline.past) delete element.dataset.next;
  else element.dataset.next = deadline.date;

  const statusKey = deadline.estimated ? 'estimate' : deadline.past ? 'past' : 'official';
  noteElement.textContent = `(${element.dataset[statusKey] ?? ''})`;
}
