type ProgramDirectoryElements = {
  queryInput: HTMLInputElement;
  degreeSelect: HTMLSelectElement;
  citySelect: HTMLSelectElement;
  languageCheckbox: HTMLInputElement;
  groups: HTMLElement[];
  results: HTMLElement;
  summary: HTMLElement;
  clearButton: HTMLButtonElement;
  emptyState: HTMLElement;
  moreButton: HTMLButtonElement;
  filterMore: HTMLDetailsElement;
  activeCount: HTMLElement;
};

type ProgramFilters = {
  searchTerm: string;
  degree: string;
  city: string;
  english: boolean;
};

const PAGE_SIZE = 20;

export function initializeProgramDirectory(elements: ProgramDirectoryElements): void {
  const { queryInput, degreeSelect, citySelect, languageCheckbox, clearButton, moreButton } = elements;
  const params = new URLSearchParams(location.search);
  queryInput.value = params.get('q') ?? '';
  degreeSelect.value = params.get('degree') ?? '';
  citySelect.value = params.get('city') ?? '';
  languageCheckbox.checked = params.get('language') === 'en';
  const phoneMedia = matchMedia('(max-width: 640px)');
  const syncFilterDisclosure = () => { elements.filterMore.open = !phoneMedia.matches; };
  syncFilterDisclosure();
  phoneMedia.addEventListener('change', syncFilterDisclosure);
  let pageLimit = PAGE_SIZE;

  const filterPrograms = () => applyProgramFilters(elements, pageLimit);
  const resetPagination = () => {
    pageLimit = PAGE_SIZE;
    filterPrograms();
  };
  [queryInput, degreeSelect, citySelect, languageCheckbox]
    .forEach((input) => input.addEventListener('input', resetPagination));
  moreButton.addEventListener('click', () => {
    pageLimit += PAGE_SIZE;
    filterPrograms();
  });
  clearButton.addEventListener('click', () => {
    queryInput.value = degreeSelect.value = citySelect.value = '';
    languageCheckbox.checked = false;
    resetPagination();
    queryInput.focus();
  });
  filterPrograms();
}

function saveProgramFilters(elements: ProgramDirectoryElements): void {
  const params = new URLSearchParams();
  if (elements.queryInput.value.trim()) params.set('q', elements.queryInput.value.trim());
  if (elements.degreeSelect.value) params.set('degree', elements.degreeSelect.value);
  if (elements.citySelect.value) params.set('city', elements.citySelect.value);
  if (elements.languageCheckbox.checked) params.set('language', 'en');
  const search = params.size ? `?${params}` : '';
  if (location.search !== search) history.replaceState(null, '', location.pathname + search + location.hash);
}

function countMatchingOffers(group: HTMLElement, filters: ProgramFilters): number {
  const offers = [...group.querySelectorAll<HTMLElement>('.result-offers > li')];
  let matching = 0;
  for (const offer of offers) {
    const matches = matchesProgramOffer(offer, filters);
    offer.hidden = !matches;
    if (matches) matching += 1;
  }
  const count = group.querySelector('.count');
  if (count) count.textContent = String(matching);
  return matching;
}

function scoreProgramName(group: HTMLElement, query: string): number {
  if (!query) return 0;
  const names = [group.dataset.nameBg ?? '', group.dataset.nameEn ?? ''].map((name) => name.toLowerCase());
  if (names.includes(query)) return 3;
  if (names.some((name) => name.startsWith(query))) return 2;
  return Number(names.some((name) => name.includes(query)));
}

function showMatchingGroups(elements: ProgramDirectoryElements, filters: ProgramFilters, limit: number) {
  let offers = 0;
  const matched = elements.groups.flatMap((group) => {
    const count = countMatchingOffers(group, filters);
    group.hidden = true;
    if (!count) return [];
    offers += count;
    return [{ group, score: scoreProgramName(group, filters.searchTerm) }];
  });
  matched.sort((first, second) => second.score - first.score);
  const displayed = matched.slice(0, limit).map(({ group }) => group);
  if (displayed.some((group, index) => elements.results.children[index] !== group)) {
    elements.results.prepend(...displayed);
  }
  displayed.forEach((group) => { group.hidden = false; });
  return { groups: matched.length, offers };
}

function applyProgramFilters(elements: ProgramDirectoryElements, pageLimit: number): void {
  const filters = {
    searchTerm: elements.queryInput.value.trim().toLowerCase(),
    degree: elements.degreeSelect.value,
    city: elements.citySelect.value,
    english: elements.languageCheckbox.checked,
  };
  saveProgramFilters(elements);
  const matching = showMatchingGroups(elements, filters, pageLimit);
  elements.emptyState.hidden = matching.groups > 0;
  elements.clearButton.hidden = !(filters.searchTerm || filters.degree || filters.city || filters.english);
  const activeFilters = [filters.degree, filters.city, filters.english ? 'english' : ''].filter(Boolean).length;
  elements.activeCount.hidden = activeFilters === 0;
  elements.activeCount.textContent = String(activeFilters);
  elements.moreButton.hidden = matching.groups <= pageLimit;
  elements.summary.textContent = (elements.summary.dataset.template ?? '{programs} · {offers}')
    .replace('{programs}', String(matching.groups))
    .replace('{offers}', String(matching.offers));
}

function matchesProgramOffer(offer: HTMLElement, filters: ProgramFilters): boolean {
  return (!filters.searchTerm || (offer.dataset.text ?? '').includes(filters.searchTerm))
    && (!filters.degree || offer.dataset.degree === filters.degree)
    && (!filters.city || (offer.dataset.cities ?? '').split(',').includes(filters.city))
    && (!filters.english || offer.dataset.language === 'en');
}
