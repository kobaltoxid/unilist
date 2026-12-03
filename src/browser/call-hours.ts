interface SofiaTime {
  weekday: number;
  minutesSinceMidnight: number;
}

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function getCurrentTimeInSofia(): SofiaTime {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Sofia', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(new Date());
  const getTimePart = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? '';
  return {
    weekday: weekdays.indexOf(getTimePart('weekday')) + 1,
    minutesSinceMidnight: Number(getTimePart('hour')) * 60 + Number(getTimePart('minute')),
  };
}

function toMinutesSinceMidnight(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

function isCallWindowOpen(element: HTMLElement, now: SofiaTime) {
  const days = (element.dataset.days ?? '').split(',').map(Number);
  return days.includes(now.weekday)
    && now.minutesSinceMidnight >= toMinutesSinceMidnight(element.dataset.from ?? '00:00')
    && now.minutesSinceMidnight < toMinutesSinceMidnight(element.dataset.to ?? '00:00');
}

function updateCallWindow(element: HTMLElement, currentTime: SofiaTime): void {
  const isOpen = isCallWindowOpen(element, currentTime);
  element.classList.toggle('open', isOpen);
  element.classList.toggle('closed', !isOpen);
  const status = element.querySelector('.status');
  if (status) status.textContent = (isOpen ? element.dataset.openText : element.dataset.closedText) ?? '';
}

function updateCallHours(): void {
  const currentTime = getCurrentTimeInSofia();
  document.querySelectorAll<HTMLElement>('[data-call-hours]').forEach((element) => updateCallWindow(element, currentTime));
}

export function initializeCallHours(): void {
  updateCallHours();
  window.setInterval(updateCallHours, 60_000);
}
