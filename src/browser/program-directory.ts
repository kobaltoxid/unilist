type ProgramDirectoryElements = {
  queryInput: HTMLInputElement;
  degreeSelect: HTMLSelectElement;
  citySelect: HTMLSelectElement;
  rows: HTMLElement[];
  emptyState: HTMLElement;
};

type ProgramFilters = {
  searchTerm: string;
  degree: string;
  city: string;
};

export function initializeProgramDirectory(elements: ProgramDirectoryElements): void {
  const applyFilters = () => applyProgramFilters(elements);
  [elements.queryInput, elements.degreeSelect, elements.citySelect]
    .forEach((input) => input.addEventListener('input', applyFilters));
}

function applyProgramFilters(elements: ProgramDirectoryElements): void {
  const filters = {
    searchTerm: elements.queryInput.value.trim().toLowerCase(),
    degree: elements.degreeSelect.value,
    city: elements.citySelect.value,
  };
  for (const row of elements.rows) row.hidden = !matchesProgramFilters(row, filters);
  elements.emptyState.hidden = elements.rows.some((row) => !row.hidden);
}

function matchesProgramFilters(row: HTMLElement, filters: ProgramFilters): boolean {
  return (!filters.searchTerm || (row.dataset.text ?? '').includes(filters.searchTerm))
    && (!filters.degree || row.dataset.degree === filters.degree)
    && (!filters.city || row.dataset.city === filters.city);
}
