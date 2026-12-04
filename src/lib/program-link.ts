import type { University } from '../data/schema';

type Program = University['programs'][number];

/** A link to one program on its university page. The page opens the program's blocks, scrolls to it and highlights it. */
export function universityProgramPath(universityPath: string, programName: string, degree: string): string {
  return `${universityPath}?${new URLSearchParams({ program: programName, degree })}#programs`;
}

/** URLs that more than one program of the same university links to, such as a faculty's program list. */
export function findSharedProgramUrls(programs: Program[]): Set<string> {
  const counts = new Map<string, number>();
  for (const { url } of programs) if (url) counts.set(url, (counts.get(url) ?? 0) + 1);
  return new Set([...counts].filter(([, count]) => count > 1).map(([url]) => url));
}

/**
 * Adds a text fragment to a shared list page so the browser scrolls to the program and highlights it.
 * Browsers ignore a fragment that does not match, so the page then simply opens at the top.
 */
export function programHref(program: Program, sharedUrls: Set<string>): string | undefined {
  const { url } = program;
  if (!url || !sharedUrls.has(url) || !acceptsTextFragment(url)) return url;
  return `${url}${textFragment(program.name.bg, program.name.en)}`;
}

/** Whether a link to this URL can carry a text fragment. */
export function acceptsTextFragment(url: string): boolean {
  return !url.includes('#') && !/\.pdf($|\?)/i.test(url);
}

/** A text fragment that asks the browser to scroll to either name of the program. */
export function textFragment(...names: string[]): string {
  const searchable = [...new Set(names.map(searchableName).filter(Boolean))];
  return `#:~:${searchable.map((name) => `text=${encodeTextDirective(name)}`).join('&')}`;
}

// Parenthesised remarks and suffixes such as "– англоезично обучение" rarely appear verbatim on the source page.
function searchableName(name: string): string {
  return name.replace(/\s*\(.*?\)/g, '').split(/\s[–—-]\s/)[0].trim();
}

function encodeTextDirective(text: string): string {
  return encodeURIComponent(text).replace(/-/g, '%2D');
}
