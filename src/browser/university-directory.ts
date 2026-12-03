type UniversityDirectoryElements = {
  queryInput: HTMLInputElement;
  citySelect: HTMLSelectElement;
  typeSelect: HTMLSelectElement;
  sortSelect: HTMLSelectElement;
  list: HTMLElement;
  emptyState: HTMLElement;
};

type UniversityFilters = {
  searchTerm: string;
  city: string;
  universityType: string;
};

export function initializeUniversityDirectory(elements: UniversityDirectoryElements): void {
  const cards = [...elements.list.querySelectorAll<HTMLElement>('.card')];
  const applyFilters = () => applyUniversityFilters(elements, cards);
  const refreshDeadlines = () => {
    cards.forEach(updateCardDeadline);
    if (elements.sortSelect.value === 'deadline') applyFilters();
  };

  [elements.queryInput, elements.citySelect, elements.typeSelect, elements.sortSelect]
    .forEach((input) => input.addEventListener('input', applyFilters));
  document.addEventListener('deadlines-updated', refreshDeadlines);
  refreshDeadlines();
}

function applyUniversityFilters(elements: UniversityDirectoryElements, cards: HTMLElement[]): void {
  const filters = {
    searchTerm: elements.queryInput.value.trim().toLowerCase(),
    city: elements.citySelect.value,
    universityType: elements.typeSelect.value,
  };
  for (const card of cards) card.hidden = !matchesUniversityFilters(card, filters);

  elements.list.append(...[...cards].sort((first, second) =>
    compareUniversityCards(first, second, elements.sortSelect.value === 'deadline')));
  elements.emptyState.hidden = cards.some((card) => !card.hidden);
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
}

function compareDeadlineElements(first: HTMLElement, second: HTMLElement): number {
  return (first.dataset.next ?? '').localeCompare(second.dataset.next ?? '')
    || Number(first.classList.contains('estimated')) - Number(second.classList.contains('estimated'));
}
