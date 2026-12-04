import { createAdmissionsCalendar } from '../lib/admissions-calendar';

function collectUpcomingEvents(section: HTMLElement) {
  const university = section.dataset.calendarUniversity ?? '';
  const slug = section.dataset.calendarSlug ?? '';
  return Array.from(section.querySelectorAll<HTMLElement>('[data-calendar-label]')).flatMap((entry, index) => {
    const deadline = entry.querySelector<HTMLElement>('[data-next]');
    const date = deadline?.dataset.next;
    if (!deadline || !date) return [];
    const scope = entry.dataset.calendarLabel;
    const estimate = deadline.classList.contains('estimated') ? deadline.dataset.estimate : undefined;
    const note = entry.dataset.calendarNote;
    const source = entry.dataset.calendarSource;
    return [{
      id: `${slug}-${date}-${index + 1}`,
      date,
      summary: [university, scope, estimate].filter(Boolean).join(' · '),
      description: [note, source].filter(Boolean).join('\n'),
    }];
  });
}

function downloadCalendar(content: string, slug: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${slug}-deadlines.ics`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function initializeAdmissionsCalendar(section: HTMLElement): void {
  const button = section.querySelector<HTMLButtonElement>('[data-calendar-download]');
  if (!button) return;
  const refresh = () => { button.hidden = collectUpcomingEvents(section).length === 0; };
  refresh();
  document.addEventListener('deadlines-updated', refresh);
  button.addEventListener('click', () => {
    const events = collectUpcomingEvents(section);
    if (events.length) downloadCalendar(createAdmissionsCalendar(events), section.dataset.calendarSlug ?? 'unilist');
  });
}
