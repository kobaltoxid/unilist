import type { Text } from '../data/schema';

export type Language = 'bg' | 'en';

export function localizeText(text: Text | undefined, language: Language): string {
  return text?.[language] ?? '';
}

export function localePath(language: Language, path: string): string {
  return language === 'en' ? `/en${path}` : path;
}

export function alternatePath(pathname: string): { lang: Language; href: string } {
  if (pathname === '/en' || pathname.startsWith('/en/')) {
    return { lang: 'bg', href: pathname.slice(3) || '/' };
  }
  return { lang: 'en', href: localePath('en', pathname) };
}
