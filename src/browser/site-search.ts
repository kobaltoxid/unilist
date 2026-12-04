type SearchTranslations = Record<string, string>;

type PagefindWindow = Window & {
  PagefindUI?: new (options: {
    element: string;
    showSubResults: boolean;
    showImages: boolean;
    translations: SearchTranslations;
  }) => unknown;
};

export function initializeSiteSearch(
  root: HTMLElement,
  developmentNote: HTMLElement,
  translations: SearchTranslations,
  initialQuery = '',
): void {
  const PagefindUI = (window as PagefindWindow).PagefindUI;
  if (!PagefindUI) {
    developmentNote.hidden = false;
    return;
  }

  new PagefindUI({
    element: `#${root.id}`,
    showSubResults: true,
    showImages: false,
    translations,
  });
  const input = root.querySelector<HTMLInputElement>('input');
  if (initialQuery && input) {
    input.value = initialQuery;
    input.dispatchEvent(new Event('input'));
  }
}
