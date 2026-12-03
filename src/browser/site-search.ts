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
): void {
  const PagefindUI = (window as PagefindWindow).PagefindUI;
  if (!PagefindUI) {
    developmentNote.hidden = false;
    return;
  }

  new PagefindUI({
    element: '#search',
    showSubResults: true,
    showImages: false,
    translations,
  });
  applyQueryParameter(root);
}

function applyQueryParameter(root: HTMLElement): void {
  const query = new URLSearchParams(location.search).get('q');
  const input = root.querySelector<HTMLInputElement>('input');
  if (query && input) {
    input.value = query;
    input.dispatchEvent(new Event('input'));
  }
}
