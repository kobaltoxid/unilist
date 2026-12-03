export function initializeUniversityPrograms(section: HTMLElement, filterInput: HTMLInputElement | null, emptyState: HTMLElement): void {
  const blocks = [...section.querySelectorAll<HTMLDetailsElement>('details')];
  const programs = [...section.querySelectorAll<HTMLElement>('.program-list li')];

  openLinkedDegree(blocks);
  window.addEventListener('hashchange', () => openLinkedDegree(blocks));

  filterInput?.addEventListener('input', () => {
    const searchTerm = filterInput.value.trim().toLowerCase();
    for (const program of programs) program.hidden = Boolean(searchTerm) && !(program.dataset.text ?? '').includes(searchTerm);

    // A block is shown when it still contains a match, and it opens while a search is active.
    // Clearing the search restores the folding the page started with.
    for (const block of blocks) {
      const hasMatch = [...block.querySelectorAll<HTMLElement>('.program-list li')].some((program) => !program.hidden);
      block.hidden = !hasMatch;
      block.open = searchTerm ? hasMatch : block.dataset.initiallyOpen !== undefined;
    }
    emptyState.hidden = programs.some((program) => !program.hidden);
  });
}

// Links such as /universities/<slug>/#master point at a folded degree block, so it is opened first.
function openLinkedDegree(blocks: HTMLDetailsElement[]): void {
  const target = blocks.find((block) => block.id && `#${block.id}` === location.hash);
  if (!target) return;
  target.open = true;
  target.scrollIntoView();
}
