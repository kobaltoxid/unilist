import { matchesSearchQuery } from '../lib/text-match';

export function initializeUniversityPrograms(section: HTMLElement, filterInput: HTMLInputElement | null, emptyState: HTMLElement): void {
  const blocks = [...section.querySelectorAll<HTMLDetailsElement>('details')];
  const programs = [...section.querySelectorAll<HTMLElement>('.program-list li')];

  openLinkedDegree(blocks);
  showLinkedProgram(programs);
  window.addEventListener('hashchange', () => openLinkedDegree(blocks));

  filterInput?.addEventListener('input', () => {
    const searchTerm = filterInput.value.trim();
    for (const program of programs) program.hidden = Boolean(searchTerm) && !matchesSearchQuery(program.dataset.text ?? '', searchTerm);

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

// Search results link here with ?program=<name>&degree=<degree>, so the matching program is unfolded and marked.
function showLinkedProgram(programs: HTMLElement[]): void {
  const params = new URLSearchParams(location.search);
  const name = params.get('program')?.trim().toLowerCase();
  if (!name) return;
  const degree = params.get('degree');
  const linked = programs.filter((program) => (program.dataset.names ?? '').split('|').includes(name)
    && (!degree || program.dataset.degree === degree));
  if (linked.length === 0) return;
  for (const program of linked) {
    program.classList.add('linked-program');
    for (let block = program.closest('details'); block; block = block.parentElement?.closest('details') ?? null) block.open = true;
  }
  // The browser jumps to #programs once the page has loaded, so this scroll has to run after that jump.
  const scrollToProgram = () => requestAnimationFrame(() => linked[0].scrollIntoView({ block: 'center' }));
  if (document.readyState === 'complete') scrollToProgram();
  else window.addEventListener('load', scrollToProgram, { once: true });
}
