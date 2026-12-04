import { formatDate } from '../i18n/formatting';
import { currentDateInSofia, resolveApplicationDeadline, selectLeadDeadline } from '../lib/deadline';
import { deadlineStatus } from '../lib/deadline-presentation';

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
  const { deadline: publishedDate, project, template, timeTemplate, lang, compact, statusLabels } = element.dataset;
  const dateElement = element.querySelector('time');
  const noteElement = element.querySelector<HTMLElement>('.deadline-note');
  if (!publishedDate || !template || !dateElement || !noteElement || !statusLabels) return;

  const deadline = resolveApplicationDeadline(publishedDate, currentDate, project === 'true');
  const formattedDay = formatDate(new Date(`${deadline.date}T00:00:00Z`), lang === 'en' ? 'en' : 'bg', compact !== undefined);
  const formattedDate = timeTemplate && !deadline.estimated ? timeTemplate.replace('{date}', formattedDay) : formattedDay;
  dateElement.dateTime = deadline.date;
  dateElement.textContent = template.replace('{date}', formattedDate);
  element.classList.toggle('estimated', deadline.estimated);
  element.classList.toggle('past', deadline.past);
  if (deadline.past) delete element.dataset.next;
  else element.dataset.next = deadline.date;

  const status = deadlineStatus(deadline, currentDate, JSON.parse(statusLabels));
  noteElement.textContent = status.label;
  noteElement.dataset.tone = status.tone;
}

export function findLeadDeadlineElement(deadlineElements: HTMLElement[]): HTMLElement | undefined {
  const candidates = deadlineElements.flatMap((element) => element.dataset.next
    ? [{ element, next: { date: element.dataset.next, estimated: element.classList.contains('estimated'), past: false } }]
    : []);
  return selectLeadDeadline(candidates)?.element;
}
