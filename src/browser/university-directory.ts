type UniversityDirectoryElements = {
  queryInput: HTMLInputElement;
  citySelect: HTMLSelectElement;
  typeButtons: HTMLButtonElement[];
  sortSelect: HTMLSelectElement;
  list: HTMLElement;
  emptyState: HTMLElement;
  count: HTMLElement;
  activeCount: HTMLElement;
  options: HTMLDetailsElement;
  clearButton: HTMLButtonElement;
  moreButton: HTMLButtonElement;
};

type UniversityFilters = {
  searchTerm: string;
  city: string;
  universityType: string;
};

export function initializeUniversityDirectory(elements: UniversityDirectoryElements): void {
  const { queryInput, citySelect, sortSelect, typeButtons, options, clearButton, moreButton } = elements;
  const cards = [...elements.list.querySelectorAll<HTMLElement>('.card')];
  const phone = window.matchMedia('(max-width: 640px)');
  const pageSize = () => phone.matches ? 10 : 24;
  let visibleCount = pageSize();

  const applyFilters = () => applyUniversityFilters(elements, cards, visibleCount);
  const refreshDeadlines = () => {
    cards.forEach(updateCardDeadline);
    applyFilters();
  };
  const resetPagination = () => {
    visibleCount = pageSize();
    applyFilters();
  };
  const updateLayout = () => {
    options.open = !phone.matches;
    resetPagination();
  };

  [queryInput, citySelect, sortSelect].forEach((input) => input.addEventListener('input', resetPagination));
  typeButtons.forEach((button) => button.addEventListener('click', () => {
    typeButtons.forEach((candidate) => candidate.setAttribute('aria-pressed', String(candidate === button)));
    resetPagination();
  }));
  clearButton.addEventListener('click', () => {
    queryInput.value = citySelect.value = '';
    sortSelect.value = 'name';
    typeButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.directoryType === '')));
    resetPagination();
    if (options.open) queryInput.focus();
    else options.querySelector('summary')?.focus();
  });
  moreButton.addEventListener('click', () => {
    visibleCount += pageSize();
    applyFilters();
  });
  document.addEventListener('deadlines-updated', refreshDeadlines);
  phone.addEventListener('change', updateLayout);
  updateLayout();
  refreshDeadlines();
}

function applyUniversityFilters(elements: UniversityDirectoryElements, cards: HTMLElement[], visibleCount: number): void {
  const filters = {
    searchTerm: elements.queryInput.value.trim().toLowerCase(),
    city: elements.citySelect.value,
    universityType: elements.typeButtons.find((button) => button.getAttribute('aria-pressed') === 'true')?.dataset.directoryType ?? '',
  };
  const sortByDeadline = elements.sortSelect.value === 'deadline';
  const ordered = [...cards].sort((first, second) => compareUniversityCards(first, second, sortByDeadline));
  const matching = ordered.filter((card) => matchesUniversityFilters(card, filters));
  const displayed = new Set(matching.slice(0, visibleCount));
  cards.forEach((card) => { card.hidden = !displayed.has(card); });
  if (ordered.some((card, index) => elements.list.children[index] !== card)) {
    elements.list.append(...ordered);
  }

  const active = [filters.searchTerm, filters.city, filters.universityType, sortByDeadline].filter(Boolean).length;
  elements.activeCount.hidden = active === 0;
  elements.activeCount.textContent = String(active);
  elements.emptyState.hidden = matching.length > 0;
  elements.moreButton.hidden = matching.length <= visibleCount;
  elements.clearButton.hidden = active === 0;
  const template = elements.count.dataset.template ?? '{count} / {total}';
  elements.count.textContent = template.replace('{count}', String(matching.length)).replace('{total}', String(cards.length));
}

function matchesUniversityFilters(card: HTMLElement, filters: UniversityFilters): boolean {
  const cities = (card.dataset.city ?? '').split(' ');
  return (!filters.searchTerm || (card.dataset.name ?? '').includes(filters.searchTerm))
    && (!filters.city || cities.includes(filters.city))
    && (!filters.universityType || card.dataset.type === filters.universityType);
}

function compareUniversityCards(first: HTMLElement, second: HTMLElement, sortByDeadline: boolean): number {
  const nameOrder = Number(first.dataset.index) - Number(second.dataset.index);
  if (!sortByDeadline) return nameOrder;
  return (first.dataset.next ?? '9999').localeCompare(second.dataset.next ?? '9999') || nameOrder;
}

function updateCardDeadline(card: HTMLElement): void {
  const deadlines = [...card.querySelectorAll<HTMLElement>('[data-deadline]')];
  const nearest = deadlines.filter((deadline) => deadline.dataset.next).sort(compareDeadlineElements)[0];

  for (const deadline of deadlines) {
    if (deadline.parentElement) deadline.parentElement.hidden = deadline !== nearest;
  }
  if (nearest?.dataset.next) card.dataset.next = nearest.dataset.next;
  else delete card.dataset.next;
  const empty = card.querySelector<HTMLElement>('[data-no-deadline]');
  if (empty) empty.hidden = Boolean(nearest);
}

function compareDeadlineElements(first: HTMLElement, second: HTMLElement): number {
  return (first.dataset.next ?? '').localeCompare(second.dataset.next ?? '')
    || Number(first.classList.contains('estimated')) - Number(second.classList.contains('estimated'));
}
