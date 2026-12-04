import { createAdmissionsCalendar } from '../lib/admissions-calendar';

function collectUpcomingEvents(section: HTMLElement) {
  const university = section.dataset.calendarUniversity ?? '';
  const slug = section.dataset.calendarSlug ?? '';
  return Array.from(section.querySelectorAll<HTMLElement>('[data-calendar-label]')).flatMap((entry, index) => {
    const deadline = entry.querySelector<HTMLElement>('[data-next]');
    const date = deadline?.dataset.next;
    if (!deadline || !date) return [];
    const estimated = deadline.classList.contains('estimated');
    const scope = entry.dataset.calendarLabel;
    const note = entry.dataset.calendarNote;
    const source = entry.dataset.calendarSource;
    return [{
      id: `${slug}-${date}-${index + 1}`,
      date,
      time: estimated ? undefined : deadline.dataset.time,
      estimated,
      summary: [university, scope, estimated ? deadline.dataset.estimate : undefined].filter(Boolean).join(' · '),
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
  const estimatesOption = section.querySelector<HTMLElement>('[data-calendar-estimates-option]');
  const estimatesCheckbox = estimatesOption?.querySelector<HTMLInputElement>('input');
  if (!button) return;
  const selectedEvents = () => collectUpcomingEvents(section)
    .filter((event) => !event.estimated || estimatesCheckbox?.checked);
  const refresh = () => {
    const events = collectUpcomingEvents(section);
    button.hidden = events.length === 0;
    if (estimatesOption) estimatesOption.hidden = !events.some((event) => event.estimated);
    button.disabled = selectedEvents().length === 0;
  };
  refresh();
  document.addEventListener('deadlines-updated', refresh);
  estimatesCheckbox?.addEventListener('change', refresh);
  button.addEventListener('click', () => {
    const events = selectedEvents();
    if (events.length) downloadCalendar(createAdmissionsCalendar(events), section.dataset.calendarSlug ?? 'unilist');
  });
}
