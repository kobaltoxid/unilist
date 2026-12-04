import { cityName } from '../i18n/labels';
import { matchesSearchQuery } from '../lib/text-match';

type SuggestionIndex = {
  universities: [slug: string, nameBg: string, nameEn: string, shortBg: string, shortEn: string, city: string][];
  programs: [nameBg: string, nameEn: string, degree: number, university: number][];
};

type SearchOption = { title: string; href: string; group?: string; detail?: string };

const matchName = (names: string[], query: string) => names.some((name) => matchesSearchQuery(name, query));

function findProgramGroups(programs: SuggestionIndex['programs'], query: string, english: boolean) {
  const groups = new Map<string, { title: string; universities: Set<number> }>();
  for (const [bg, en, , university] of programs) {
    if (!matchName([bg, en], query)) continue;
    const key = bg.toLowerCase();
    const group = groups.get(key);
    if (group) group.universities.add(university);
    else if (groups.size < 4) groups.set(key, { title: english ? en : bg, universities: new Set([university]) });
  }
  return groups.values();
}

function makeOptions(index: SuggestionIndex, form: HTMLFormElement, query: string): SearchOption[] {
  const { programs, universities, profiles, all, oneUniversity, manyUniversities } = form.dataset;
  const language = document.documentElement.lang === 'en' ? 'en' : 'bg';
  const english = language === 'en';
  const normalized = query.toLowerCase();
  const programHref = (title: string) => `${form.action}?q=${encodeURIComponent(title)}`;
  const matchingPrograms = findProgramGroups(index.programs, normalized, english);
  const matchingUniversities = index.universities
    .filter(([, bg, en, shortBg, shortEn]) => matchName([bg, en, shortBg, shortEn], normalized)).slice(0, 4);
  return [
    ...[...matchingPrograms].map(({ title, universities: matches }) => ({
      title,
      href: programHref(title),
      group: programs,
      detail: matches.size === 1 ? oneUniversity : manyUniversities?.replace('{count}', String(matches.size)),
    })),
    ...matchingUniversities.map(([slug, bg, en, shortBg, shortEn, city]) => ({
      title: english ? en : bg,
      href: `${profiles}${slug}/`,
      group: universities,
      detail: [english ? shortEn : shortBg, cityName(city, language)].filter(Boolean).join(' · '),
    })),
    { title: all?.replace('{query}', query) ?? query, href: programHref(query) },
  ];
}

function markMatchingText(element: HTMLElement, title: string, query: string): void {
  const start = title.toLowerCase().indexOf(query.toLowerCase());
  if (start < 0) {
    element.textContent = title;
    return;
  }
  const end = start + query.length;
  const mark = document.createElement('mark');
  mark.textContent = title.slice(start, end);
  element.append(title.slice(0, start), mark, title.slice(end));
}

function renderOptions(list: HTMLUListElement, options: SearchOption[], query: string, noMatch: string): HTMLLIElement[] {
  list.replaceChildren();
  if (options.length === 1) {
    const message = document.createElement('li');
    message.className = 'home-option-empty';
    message.setAttribute('role', 'presentation');
    message.textContent = noMatch;
    list.append(message);
  }
  return options.map((option, position) => {
    if (option.group && option.group !== options[position - 1]?.group) {
      const heading = document.createElement('li');
      heading.className = 'home-option-group';
      heading.setAttribute('role', 'presentation');
      heading.textContent = option.group;
      list.append(heading);
    }

    const item = document.createElement('li');
    item.id = `home-option-${position}`;
    item.setAttribute('role', 'option');
    item.setAttribute('aria-selected', 'false');
    if (!option.group) item.className = 'home-option-all';
    const title = document.createElement('span');
    if (option.group) markMatchingText(title, option.title, query);
    else title.textContent = option.title;
    item.append(title);
    if (option.detail) {
      const detail = document.createElement('span');
      detail.className = 'home-option-detail';
      detail.textContent = option.detail;
      item.append(detail);
    }
    item.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse') event.preventDefault();
    });
    item.addEventListener('click', () => location.assign(option.href));
    list.append(item);
    return item;
  });
}

export function initializeHomeSearch(form: HTMLFormElement): void {
  const input = form.querySelector<HTMLInputElement>('#home-query');
  const list = form.querySelector<HTMLUListElement>('#home-search-options');
  if (!input || !list) return;
  const combobox = input;
  const optionsList = list;
  combobox.setAttribute('role', 'combobox');
  combobox.setAttribute('aria-autocomplete', 'list');
  combobox.setAttribute('aria-controls', optionsList.id);
  combobox.setAttribute('aria-expanded', 'false');

  let request: Promise<SuggestionIndex> | undefined;
  let options: SearchOption[] = [];
  let optionElements: HTMLLIElement[] = [];
  let active = -1;
  let revision = 0;

  function closeOptions(): void {
    revision += 1;
    active = -1;
    optionsList.hidden = true;
    combobox.setAttribute('aria-expanded', 'false');
    combobox.removeAttribute('aria-activedescendant');
  }

  async function showOptions(): Promise<void> {
    closeOptions();
    const query = combobox.value.trim();
    if (query.length < 2) return;
    const currentRevision = revision;
    try {
      request ??= fetch('/search-index.json').then((response) => {
        if (!response.ok) throw new Error('Search index unavailable');
        return response.json();
      });
      const index = await request;
      if (currentRevision !== revision || document.activeElement !== combobox) return;
      options = makeOptions(index, form, query);
      optionElements = renderOptions(optionsList, options, query, form.dataset.noMatch ?? '');
      optionsList.hidden = false;
      combobox.setAttribute('aria-expanded', 'true');
    } catch {
      request = undefined;
    }
  }

  function moveSelection(step: number): void {
    active = active < 0 && step < 0 ? options.length - 1 : (active + step + options.length) % options.length;
    optionElements.forEach((element, index) => element.setAttribute('aria-selected', String(index === active)));
    const selected = optionElements[active];
    combobox.setAttribute('aria-activedescendant', selected.id);
    selected.scrollIntoView({ block: 'nearest' });
  }

  combobox.addEventListener('input', () => { void showOptions(); });
  combobox.addEventListener('blur', () => { window.setTimeout(closeOptions, 150); });
  form.addEventListener('submit', closeOptions);
  combobox.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !optionsList.hidden) {
      event.preventDefault();
      closeOptions();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (combobox.value.trim().length < 2) return;
      event.preventDefault();
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      if (optionsList.hidden) void showOptions().then(() => { if (!optionsList.hidden) moveSelection(direction); });
      else moveSelection(direction);
    } else if (event.key === 'Enter' && active >= 0 && !optionsList.hidden) {
      event.preventDefault();
      location.assign(options[active].href);
    }
  });
}
