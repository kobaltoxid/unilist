// Bulgarian words change their ending with gender, number and form, as in „анимация“ and „анимационно“.
// Two words count as the same root when they differ only in their last few letters.
const MINIMUM_ROOT_LENGTH = 5;
const MAXIMUM_ENDING_LENGTH = 3;

export function normalizeSearchText(text: string): string {
  return text.toLowerCase().replace(/ё/g, 'е').replace(/[„“"«»()\[\].,:;!?/–—-]+/g, ' ').replace(/\s+/g, ' ').trim();
}

export function splitSearchWords(text: string): string[] {
  return normalizeSearchText(text).split(' ').filter(Boolean);
}

export function sharesWordRoot(first: string, second: string): boolean {
  const rootLength = Math.max(MINIMUM_ROOT_LENGTH, Math.min(first.length, second.length) - MAXIMUM_ENDING_LENGTH);
  return first.length >= rootLength && second.length >= rootLength && first.slice(0, rootLength) === second.slice(0, rootLength);
}

// The query word may appear anywhere in the text, or share a root with one of its words.
export function matchesSearchWord(normalizedText: string, textWords: string[], queryWord: string): boolean {
  return normalizedText.includes(queryWord) || textWords.some((textWord) => sharesWordRoot(textWord, queryWord));
}

export function matchesSearchQuery(text: string, query: string): boolean {
  const queryWords = splitSearchWords(query);
  if (queryWords.length === 0) return true;
  const normalizedText = normalizeSearchText(text);
  const textWords = normalizedText.split(' ');
  return queryWords.every((queryWord) => matchesSearchWord(normalizedText, textWords, queryWord));
}
