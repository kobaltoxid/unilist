type SuggestionIndex = {
  universities: [slug: string, nameBg: string, nameEn: string, shortBg: string, shortEn: string][];
  programs: [nameBg: string, nameEn: string][];
};

type SearchOption = { title: string; href: string; group?: string };

const matchName = (names: string[], query: string) => names.some((name) => name.toLowerCase().includes(query));

function makeOptions(index: SuggestionIndex, form: HTMLFormElement, query: string): SearchOption[] {
  const { programs, universities, profiles, all } = form.dataset;
  const english = document.documentElement.lang === 'en';
  const normalized = query.toLowerCase();
  const programHref = (title: string) => `${form.action}?q=${encodeURIComponent(title)}`;
  const matchingPrograms = new Set<string>();
  for (const [bg, en] of index.programs) {
    if (matchName([bg, en], normalized)) matchingPrograms.add(english ? en : bg);
    if (matchingPrograms.size === 4) break;
  }
  const matchingUniversities = index.universities
    .filter(([, ...names]) => matchName(names.slice(0, 4), normalized)).slice(0, 4);
  return [
    ...[...matchingPrograms].map((title) => ({ title, href: programHref(title), group: programs })),
    ...matchingUniversities.map(([slug, bg, en]) => ({
      title: english ? en : bg, href: `${profiles}${slug}/`, group: universities,
    })),
    { title: all?.replace('{query}', query) ?? query, href: programHref(query) },
  ];
}

function renderOptions(list: HTMLUListElement, options: SearchOption[]): HTMLLIElement[] {
  list.replaceChildren();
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
    item.textContent = option.title;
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
      optionElements = renderOptions(optionsList, options);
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
