export type FilterChip = { label: string; remove: () => void };

export function quoteSearchTerm(term: string): string {
  return document.documentElement.lang === 'en' ? `“${term}”` : `„${term}“`;
}

export function renderFilterChips(container: HTMLElement, chips: FilterChip[], focusAfterLast: HTMLElement): void {
  const removeTemplate = container.dataset.removeLabel ?? '{filter}';
  const buttons = chips.map(({ label, remove }) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'filter-chip';
    button.setAttribute('aria-label', removeTemplate.replace('{filter}', label));
    const mark = document.createElement('span');
    mark.setAttribute('aria-hidden', 'true');
    mark.textContent = '×';
    button.append(label, mark);
    button.addEventListener('click', () => {
      remove();
      // The chips are rebuilt by remove(), so focus moves to whatever now sits in the removed chip's place.
      const remaining = container.querySelectorAll<HTMLButtonElement>('.filter-chip');
      (remaining[Math.min(buttons.indexOf(button), remaining.length - 1)] ?? focusAfterLast).focus();
    });
    return button;
  });
  container.replaceChildren(...buttons);
  container.hidden = chips.length === 0;
}
