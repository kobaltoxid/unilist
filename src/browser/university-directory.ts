import { findLeadDeadlineElement } from './application-deadlines';
import { matchesSearchQuery } from '../lib/text-match';
import { quoteSearchTerm, renderFilterChips, type FilterChip } from './filter-chips';

type UniversityDirectoryElements = {
  queryInput: HTMLInputElement;
  citySelect: HTMLSelectElement;
  typeButtons: HTMLButtonElement[];
  sortSelect: HTMLSelectElement;
  list: HTMLElement;
  emptyState: HTMLElement;
  count: HTMLElement;
  activeCount: HTMLElement;
  chips: HTMLElement;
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
  restoreDirectoryFilters(elements);
  let visibleCount = Math.max(pageSize(), Number(history.state?.directoryLimit) || 0);

  const applyFilters = () => {
    applyUniversityFilters(elements, cards, visibleCount);
    saveDirectoryFilters(elements, visibleCount);
    renderFilterChips(elements.chips, describeActiveFilters(elements, resetPagination), queryInput);
  };
  const refreshDeadlines = () => {
    cards.forEach(updateCardDeadline);
    applyFilters();
  };
  const resetPagination = () => {
    visibleCount = pageSize();
    applyFilters();
  };
  const selectType = (type: string) => {
    typeButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.directoryType === type)));
  };

  [queryInput, citySelect, sortSelect].forEach((input) => input.addEventListener('input', resetPagination));
  typeButtons.forEach((button) => button.addEventListener('click', () => {
    selectType(button.dataset.directoryType ?? '');
    resetPagination();
  }));
  clearButton.addEventListener('click', () => {
    queryInput.value = citySelect.value = '';
    sortSelect.value = 'name';
    selectType('');
    resetPagination();
    citySelect.focus();
  });
  moreButton.addEventListener('click', () => {
    visibleCount += pageSize();
    applyFilters();
  });
  document.addEventListener('deadlines-updated', refreshDeadlines);
  phone.addEventListener('change', () => {
    options.open = !phone.matches;
    resetPagination();
  });
  options.open = !phone.matches;
  refreshDeadlines();
}

function restoreDirectoryFilters({ queryInput, citySelect, sortSelect, typeButtons }: UniversityDirectoryElements): void {
  const params = new URLSearchParams(location.search);
  queryInput.value = params.get('name') ?? '';
  citySelect.value = params.get('city') ?? '';
  if (citySelect.selectedIndex < 0) citySelect.value = '';
  sortSelect.value = params.get('sort') === 'deadline' ? 'deadline' : 'name';
  const type = typeButtons.some((button) => button.dataset.directoryType === params.get('type')) ? params.get('type') : '';
  typeButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.directoryType === type)));
}

function saveDirectoryFilters(elements: UniversityDirectoryElements, visibleCount: number): void {
  const params = new URLSearchParams(location.search);
  const filters = readUniversityFilters(elements);
  const values = { name: elements.queryInput.value.trim(), city: filters.city, type: filters.universityType, sort: elements.sortSelect.value === 'deadline' ? 'deadline' : '' };
  for (const [key, value] of Object.entries(values)) {
    if (value) params.set(key, value);
    else params.delete(key);
  }
  const search = params.size ? `?${params}` : '';
  history.replaceState({ ...history.state, directoryLimit: visibleCount }, '', location.pathname + search + location.hash);
}

function describeActiveFilters(elements: UniversityDirectoryElements, refresh: () => void): FilterChip[] {
  const { queryInput, citySelect, sortSelect, typeButtons } = elements;
  const pressedType = typeButtons.find((button) => button.getAttribute('aria-pressed') === 'true' && button.dataset.directoryType);
  const chips: FilterChip[] = [];
  if (queryInput.value.trim()) {
    chips.push({ label: quoteSearchTerm(queryInput.value.trim()), remove: () => { queryInput.value = ''; refresh(); } });
  }
  if (citySelect.value) {
    chips.push({ label: citySelect.selectedOptions[0].text, remove: () => { citySelect.value = ''; refresh(); } });
  }
  if (pressedType) {
    chips.push({
      label: pressedType.textContent?.trim() ?? '',
      remove: () => {
        typeButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.directoryType === '')));
        refresh();
      },
    });
  }
  if (sortSelect.value === 'deadline') {
    chips.push({ label: sortSelect.selectedOptions[0].text, remove: () => { sortSelect.value = 'name'; refresh(); } });
  }
  return chips;
}

function readUniversityFilters(elements: UniversityDirectoryElements): UniversityFilters {
  return {
    searchTerm: elements.queryInput.value.trim().toLowerCase(),
    city: elements.citySelect.value,
    universityType: elements.typeButtons.find((button) => button.getAttribute('aria-pressed') === 'true')?.dataset.directoryType ?? '',
  };
}

function applyUniversityFilters(elements: UniversityDirectoryElements, cards: HTMLElement[], visibleCount: number): void {
  const filters = readUniversityFilters(elements);
  const sortByDeadline = elements.sortSelect.value === 'deadline';
  const ordered = [...cards].sort((first, second) => compareUniversityCards(first, second, sortByDeadline));
  const matching = ordered.filter((card) => matchesUniversityFilters(card, filters));
  const displayed = new Set(matching.slice(0, visibleCount));
  cards.forEach((card) => { card.hidden = !displayed.has(card); });
  if (ordered.some((card, index) => elements.list.children[index] !== card)) {
    elements.list.append(...ordered);
  }

  const active = [filters.searchTerm, filters.city, filters.universityType, sortByDeadline].filter(Boolean).length;
  const activeInOptions = [filters.searchTerm, filters.universityType, sortByDeadline].filter(Boolean).length;
  elements.activeCount.hidden = activeInOptions === 0;
  elements.activeCount.textContent = String(activeInOptions);
  elements.emptyState.hidden = matching.length > 0;
  elements.moreButton.hidden = matching.length <= visibleCount;
  elements.clearButton.hidden = active === 0;
  const template = elements.count.dataset.template ?? '{count} / {total}';
  elements.count.textContent = template.replace('{count}', String(matching.length)).replace('{total}', String(cards.length));
}

function matchesUniversityFilters(card: HTMLElement, filters: UniversityFilters): boolean {
  const cities = (card.dataset.city ?? '').split(' ');
  return (!filters.searchTerm || matchesSearchQuery(card.dataset.name ?? '', filters.searchTerm))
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
  const lead = findLeadDeadlineElement(deadlines);

  for (const deadline of deadlines) {
    if (deadline.parentElement) deadline.parentElement.hidden = deadline !== lead;
  }
  if (lead?.dataset.next) card.dataset.next = lead.dataset.next;
  else delete card.dataset.next;
  const unconfirmed = card.querySelector<HTMLElement>('[data-unconfirmed]');
  if (unconfirmed) unconfirmed.hidden = !lead?.classList.contains('estimated');
  const empty = card.querySelector<HTMLElement>('[data-no-deadline]');
  if (empty) empty.hidden = Boolean(lead);
}
