import { renderFilterChips, type FilterChip } from './filter-chips';
import { matchesSearchQuery } from '../lib/text-match';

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
  chips: HTMLElement;
  universityMatches: HTMLElement;
  programHeading: HTMLElement;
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
  let pageLimit = Math.max(PAGE_SIZE, Number(history.state?.programLimit) || 0);

  const filterPrograms = () => {
    applyProgramFilters(elements, pageLimit);
    renderFilterChips(elements.chips, describeActiveFilters(elements, resetPagination), queryInput);
  };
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

function describeActiveFilters(elements: ProgramDirectoryElements, refresh: () => void): FilterChip[] {
  const { degreeSelect, citySelect, languageCheckbox } = elements;
  const chips: FilterChip[] = [];
  if (degreeSelect.value) {
    chips.push({ label: degreeSelect.selectedOptions[0].text, remove: () => { degreeSelect.value = ''; refresh(); } });
  }
  if (citySelect.value) {
    chips.push({ label: citySelect.selectedOptions[0].text, remove: () => { citySelect.value = ''; refresh(); } });
  }
  if (languageCheckbox.checked) {
    const label = languageCheckbox.closest('label')?.textContent?.trim() ?? '';
    chips.push({ label, remove: () => { languageCheckbox.checked = false; refresh(); } });
  }
  return chips;
}

function saveProgramFilters(elements: ProgramDirectoryElements, pageLimit: number): void {
  const params = new URLSearchParams();
  if (elements.queryInput.value.trim()) params.set('q', elements.queryInput.value.trim());
  if (elements.degreeSelect.value) params.set('degree', elements.degreeSelect.value);
  if (elements.citySelect.value) params.set('city', elements.citySelect.value);
  if (elements.languageCheckbox.checked) params.set('language', 'en');
  const search = params.size ? `?${params}` : '';
  history.replaceState({ ...history.state, programLimit: pageLimit }, '', location.pathname + search + location.hash);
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

function scoreNames(names: string[], query: string): number {
  if (!query) return 0;
  if (names.includes(query)) return 4;
  if (names.some((name) => name.startsWith(query))) return 3;
  if (names.some((name) => name.includes(query))) return 2;
  return Number(names.some((name) => matchesSearchQuery(name, query)));
}

function scoreProgramName(group: HTMLElement, query: string): number {
  return scoreNames([group.dataset.nameBg ?? '', group.dataset.nameEn ?? ''].map((name) => name.toLowerCase()), query);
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

function showMatchingUniversities({ universityMatches }: ProgramDirectoryElements, filters: ProgramFilters): number {
  const list = universityMatches.querySelector<HTMLElement>('.university-match-list')!;
  const items = [...list.querySelectorAll<HTMLElement>(':scope > li')];
  const matched = filters.searchTerm
    ? items.flatMap((item) => {
      const score = scoreNames((item.dataset.names ?? '').split('|'), filters.searchTerm);
      return score > 0 && matchesUniversityOffer(item, filters) ? [{ item, score }] : [];
    }).sort((first, second) => second.score - first.score)
    : [];
  const limit = Number(universityMatches.dataset.limit) || matched.length;
  const displayed = matched.slice(0, limit).map(({ item }) => item);
  items.forEach((item) => { item.hidden = true; });
  list.prepend(...displayed);
  displayed.forEach((item) => { item.hidden = false; });

  universityMatches.hidden = matched.length === 0;
  universityMatches.querySelector('#university-match-count')!.textContent = String(matched.length);
  const allLink = universityMatches.querySelector<HTMLAnchorElement>('#university-match-all')!;
  allLink.hidden = matched.length <= limit;
  if (!allLink.hidden) {
    const params = new URLSearchParams({ name: filters.searchTerm });
    if (filters.city) params.set('city', filters.city);
    allLink.href = `${universityMatches.dataset.directory}?${params}#directory`;
    allLink.textContent = (universityMatches.dataset.allTemplate ?? '{count}').replace('{count}', String(matched.length));
  }
  return matched.length;
}

function applyProgramFilters(elements: ProgramDirectoryElements, pageLimit: number): void {
  const filters = {
    searchTerm: elements.queryInput.value.trim().toLowerCase(),
    degree: elements.degreeSelect.value,
    city: elements.citySelect.value,
    english: elements.languageCheckbox.checked,
  };
  saveProgramFilters(elements, pageLimit);
  const universities = showMatchingUniversities(elements, filters);
  const matching = showMatchingGroups(elements, filters, pageLimit);
  elements.programHeading.hidden = universities === 0;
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

function matchesUniversityOffer(item: HTMLElement, filters: ProgramFilters): boolean {
  return (!filters.degree || (item.dataset.degrees ?? '').split(',').includes(filters.degree))
    && (!filters.city || (item.dataset.cities ?? '').split(',').includes(filters.city))
    && (!filters.english || (item.dataset.languages ?? '').split(',').includes('en'));
}

function matchesProgramOffer(offer: HTMLElement, filters: ProgramFilters): boolean {
  return (!filters.searchTerm || matchesSearchQuery(offer.dataset.text ?? '', filters.searchTerm))
    && (!filters.degree || offer.dataset.degree === filters.degree)
    && (!filters.city || (offer.dataset.cities ?? '').split(',').includes(filters.city))
    && (!filters.english || offer.dataset.language === 'en');
}
