import { initializeSiteSearch } from './site-search';
import { textFragment, universityProgramPath } from '../lib/program-link';
import { matchesSearchWord, normalizeSearchText as normalize, splitSearchWords as searchWords } from '../lib/text-match';

type Scope = 'programs' | 'universities' | 'all';
type UniversityRow = [string, string, string, string, string, string, string[], string];
type ProgramRow = [string, string, number, number, number, number];
type SearchIndex = {
  degrees: string[];
  universities: UniversityRow[];
  links: [string, 0 | 1][];
  faculties: [string, string][];
  programs: ProgramRow[];
};

type Labels = {
  language: 'bg' | 'en';
  universityPath: string;
  degrees: Record<string, string>;
  cities: Record<string, string>;
  types: Record<string, string>;
  programResults: string;
  universityResults: string;
  universityResultOne: string;
  noPrograms: string;
  noUniversities: string;
  startTyping: string;
  moreOffers: string;
  loadError: string;
  officialPage: string;
};

type Offer = { program: ProgramRow; university: UniversityRow };
type ProgramGroup = { name: string; score: number; offers: Offer[] };

const PAGE_SIZE = 30;
const OFFERS_SHOWN = 5;

export function initializeSearchPage(quickSearch: HTMLElement, fullSearch: HTMLElement): void {
  const labels: Labels = JSON.parse(quickSearch.dataset.labels!);
  const queryInput = quickSearch.querySelector<HTMLInputElement>('#search-query')!;
  const degreeSelect = quickSearch.querySelector<HTMLSelectElement>('#search-degree')!;
  const citySelect = quickSearch.querySelector<HTMLSelectElement>('#search-city')!;
  const summary = quickSearch.querySelector<HTMLElement>('#search-summary')!;
  const results = quickSearch.querySelector<HTMLOListElement>('#search-results')!;
  const moreButton = quickSearch.querySelector<HTMLButtonElement>('#search-more')!;
  const tabs = [...document.querySelectorAll<HTMLButtonElement>('.search-scopes [data-scope]')];

  const params = new URLSearchParams(location.search);
  let scope: Scope = (['programs', 'universities', 'all'] as const).find((value) => value === params.get('scope')) ?? 'programs';
  queryInput.value = params.get('q') ?? '';
  degreeSelect.value = params.get('degree') ?? '';
  citySelect.value = params.get('city') ?? '';

  let index: SearchIndex | undefined;
  let fullSearchStarted = false;
  let shown = PAGE_SIZE;
  const indexRequest = fetch('/search-index.json').then((response) => response.json() as Promise<SearchIndex>);

  const render = () => {
    saveState();
    if (scope === 'all') return;
    if (!index) { summary.textContent = ''; return; }
    if (scope === 'programs') renderPrograms(index);
    else renderUniversities(index);
  };

  function saveState() {
    const state = new URLSearchParams();
    if (queryInput.value.trim()) state.set('q', queryInput.value.trim());
    if (scope !== 'programs') state.set('scope', scope);
    if (scope === 'programs' && degreeSelect.value) state.set('degree', degreeSelect.value);
    if (scope !== 'all' && citySelect.value) state.set('city', citySelect.value);
    const search = state.toString();
    history.replaceState(null, '', search ? `?${search}` : location.pathname);
  }

  function renderPrograms({ degrees, universities, programs }: SearchIndex) {
    const words = searchWords(queryInput.value);
    const degreeIndex = degreeSelect.value ? degrees.indexOf(degreeSelect.value) : -1;
    if (words.length === 0 && degreeIndex < 0 && !citySelect.value) return showEmpty(labels.startTyping);

    const groups = new Map<string, ProgramGroup>();
    for (const program of programs) {
      const university = universities[program[3]];
      if (degreeIndex >= 0 && program[2] !== degreeIndex) continue;
      if (citySelect.value && university[5] !== citySelect.value && !university[6].includes(citySelect.value)) continue;
      const score = words.length === 0 ? 1 : Math.max(matchScore(program[0], words), matchScore(program[1], words));
      if (score === 0) continue;
      const name = labels.language === 'en' ? program[1] : program[0];
      const key = normalize(program[0]);
      const group = groups.get(key) ?? { name, score: 0, offers: [] };
      group.score = Math.max(group.score, score);
      group.offers.push({ program, university });
      groups.set(key, group);
    }
    const ordered = [...groups.values()].sort((first, second) =>
      second.score - first.score || second.offers.length - first.offers.length || first.name.localeCompare(second.name, labels.language));
    const offerCount = ordered.reduce((total, group) => total + group.offers.length, 0);
    if (ordered.length === 0) return showEmpty(labels.noPrograms);

    summary.textContent = fill(labels.programResults, { programs: ordered.length, offers: offerCount });
    results.replaceChildren(...ordered.slice(0, shown).map((group) => programGroupItem(group, words, degrees)));
    moreButton.hidden = ordered.length <= shown;
  }

  function programGroupItem(group: ProgramGroup, words: string[], degrees: string[]): HTMLLIElement {
    const item = element('li', 'result-group');
    const title = element('div', 'result-title');
    title.append(highlight(group.name, words), countBadge(group.offers.length));
    const offers = element('ul', 'result-offers');
    const sorted = [...group.offers].sort((first, second) => first.program[2] - second.program[2]
      || universityName(first.university).localeCompare(universityName(second.university), labels.language));
    sorted.forEach((offer, position) => {
      const row = offerItem(offer, degrees);
      row.hidden = position >= OFFERS_SHOWN;
      offers.append(row);
    });
    item.append(title, offers);
    if (sorted.length > OFFERS_SHOWN) {
      const more = element('button', 'more-offers');
      more.type = 'button';
      more.textContent = fill(labels.moreOffers, { count: sorted.length - OFFERS_SHOWN });
      more.addEventListener('click', () => { offers.querySelectorAll('li').forEach((row) => { row.hidden = false; }); more.remove(); });
      item.append(more);
    }
    return item;
  }

  function offerItem({ program, university }: Offer, degrees: string[]): HTMLLIElement {
    const row = element('li');
    const degree = degrees[program[2]];
    const link = element('a');
    link.href = universityProgramPath(`${labels.universityPath}${university[0]}/`, program[labels.language === 'en' ? 1 : 0], degree);
    link.textContent = university[3 + (labels.language === 'en' ? 1 : 0)] || universityName(university);
    link.title = universityName(university);
    const meta = element('span', 'meta');
    const faculty = program[5] >= 0 ? currentIndex().faculties[program[5]][labels.language === 'en' ? 1 : 0] : '';
    meta.textContent = [labels.degrees[degree], labels.cities[university[5]], faculty].filter(Boolean).join(' · ');
    row.append(link, ' ', meta);
    if (program[4] >= 0) {
      const [url, jumps] = currentIndex().links[program[4]];
      const official = element('a', 'official-link');
      official.href = jumps ? `${url}${textFragment(program[0], program[1])}` : url;
      official.rel = 'noopener';
      official.target = '_blank';
      official.textContent = `${labels.officialPage} ↗`;
      row.append(' ', official);
    }
    return row;
  }

  function renderUniversities({ universities }: SearchIndex) {
    const words = searchWords(queryInput.value);
    if (words.length === 0 && !citySelect.value) return showEmpty(labels.startTyping);
    const matches = universities
      .filter((university) => !citySelect.value || university[5] === citySelect.value || university[6].includes(citySelect.value))
      .map((university) => ({
        university,
        score: words.length === 0 ? 1 : Math.max(...[university[1], university[2], university[3], university[4], labels.cities[university[5]] ?? '']
          .map((text) => matchScore(text, words))),
      }))
      .filter(({ score }) => score > 0)
      .sort((first, second) => second.score - first.score || universityName(first.university).localeCompare(universityName(second.university), labels.language));
    if (matches.length === 0) return showEmpty(labels.noUniversities);
    summary.textContent = matches.length === 1 ? labels.universityResultOne : fill(labels.universityResults, { count: matches.length });
    results.replaceChildren(...matches.map(({ university }) => {
      const item = element('li', 'result-group');
      const link = element('a', 'result-title');
      link.href = `${labels.universityPath}${university[0]}/`;
      link.append(highlight(universityName(university), words));
      const meta = element('div', 'meta');
      meta.textContent = [labels.cities[university[5]], labels.types[university[7]]].filter(Boolean).join(' · ');
      item.append(link, meta);
      return item;
    }));
    moreButton.hidden = true;
  }

  function currentIndex(): SearchIndex {
    return index!;
  }

  function universityName(university: UniversityRow): string {
    return labels.language === 'en' ? university[2] : university[1];
  }

  function showEmpty(message: string) {
    summary.textContent = message;
    results.replaceChildren();
    moreButton.hidden = true;
  }

  function selectScope(next: Scope) {
    scope = next;
    shown = PAGE_SIZE;
    for (const tab of tabs) tab.setAttribute('aria-selected', String(tab.dataset.scope === scope));
    quickSearch.hidden = scope === 'all';
    fullSearch.hidden = scope !== 'all';
    degreeSelect.hidden = scope !== 'programs';
    queryInput.placeholder = (scope === 'universities' ? queryInput.dataset.placeholderUniversities : queryInput.dataset.placeholderPrograms) ?? '';
    if (scope === 'all' && !fullSearchStarted) {
      fullSearchStarted = true;
      const root = fullSearch.querySelector<HTMLElement>('#search')!;
      initializeSiteSearch(root, fullSearch.querySelector<HTMLElement>('#dev-note')!, JSON.parse(fullSearch.dataset.translations!), queryInput.value.trim());
    }
    render();
    if (scope !== 'all') queryInput.focus({ preventScroll: true });
  }

  tabs.forEach((tab) => tab.addEventListener('click', () => selectScope(tab.dataset.scope as Scope)));
  [queryInput, degreeSelect, citySelect].forEach((control) => control.addEventListener('input', () => { shown = PAGE_SIZE; render(); }));
  moreButton.addEventListener('click', () => { shown += PAGE_SIZE; render(); });

  indexRequest
    .then((loaded) => { index = loaded; render(); })
    .catch(() => { summary.textContent = labels.loadError; });
  selectScope(scope);
}

// 0 means no match. Exact names rank first, then names that start with the query, then names whose words start with each
// query word, then names that contain the words, and last names that match only through a shared word root.
function matchScore(text: string, words: string[]): number {
  if (!text) return 0;
  const name = normalize(text);
  const nameWords = name.split(' ');
  if (!words.every((word) => matchesSearchWord(name, nameWords, word))) return 0;
  const query = words.join(' ');
  if (name === query) return 100;
  if (name.startsWith(query)) return 80;
  if (words.every((word) => nameWords.some((nameWord) => nameWord.startsWith(word)))) return 60;
  return words.every((word) => name.includes(word)) ? 40 : 20;
}

function highlight(text: string, words: string[]): DocumentFragment {
  const fragment = document.createDocumentFragment();
  const lower = text.toLowerCase().replace(/ё/g, 'е');
  const marks: [number, number][] = [];
  for (const word of words) {
    let at = lower.indexOf(word);
    while (at >= 0) { marks.push([at, at + word.length]); at = lower.indexOf(word, at + word.length); }
  }
  marks.sort((first, second) => first[0] - second[0]);
  let cursor = 0;
  for (const [start, end] of marks) {
    if (start < cursor) continue;
    fragment.append(text.slice(cursor, start));
    const mark = document.createElement('mark');
    mark.textContent = text.slice(start, end);
    fragment.append(mark);
    cursor = end;
  }
  fragment.append(text.slice(cursor));
  return fragment;
}

function countBadge(count: number): HTMLElement {
  const badge = element('span', 'count');
  badge.textContent = String(count);
  return badge;
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string): HTMLElementTagNameMap[K] {
  const created = document.createElement(tag);
  if (className) created.className = className;
  return created;
}

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? ''));
}
