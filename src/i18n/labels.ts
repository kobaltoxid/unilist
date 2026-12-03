import { cities, type CityKey } from '../data/cities';
import type { Text } from '../data/schema';
import type { Language } from './language';

export const degreeLabel: Record<string, Text> = {
  bachelor: { bg: 'Бакалавър', en: 'Bachelor' },
  'professional-bachelor': { bg: 'Професионален бакалавър', en: 'Professional bachelor' },
  master: { bg: 'Магистър', en: 'Master' },
  'master-after-secondary': { bg: 'Магистър след средно образование', en: 'Integrated master (after secondary school)' },
  doctor: { bg: 'Доктор', en: 'Doctorate (PhD)' },
};

export const degreeLevelLabel: Record<'bachelor' | 'master' | 'doctor', Text> = {
  bachelor: { bg: 'Бакалавър', en: 'Bachelor' },
  master: { bg: 'Магистър', en: 'Master' },
  doctor: { bg: 'Докторантура', en: 'Doctorate (PhD)' },
};

export const formLabel: Record<string, Text> = {
  'full-time': { bg: 'редовно', en: 'full-time' },
  'part-time': { bg: 'задочно', en: 'part-time' },
  distance: { bg: 'дистанционно', en: 'distance' },
};

export const typeLabel: Record<string, Text> = {
  public: { bg: 'Държавен', en: 'Public' },
  private: { bg: 'Частен', en: 'Private' },
};

export const completenessLabel: Record<string, Text> = {
  complete: { bg: 'Пълна информация', en: 'Complete' },
  partial: { bg: 'Частична информация', en: 'Partial information' },
  stub: { bg: 'Начална информация', en: 'Basic information' },
};

const languageNames: Record<string, Text> = {
  bg: { bg: 'български', en: 'Bulgarian' },
  en: { bg: 'английски', en: 'English' },
  de: { bg: 'немски', en: 'German' },
  fr: { bg: 'френски', en: 'French' },
  ru: { bg: 'руски', en: 'Russian' },
  es: { bg: 'испански', en: 'Spanish' },
  it: { bg: 'италиански', en: 'Italian' },
  tr: { bg: 'турски', en: 'Turkish' },
  el: { bg: 'гръцки', en: 'Greek' },
};

export function languageName(code: string, language: Language): string {
  return languageNames[code]?.[language] ?? code;
}

export function cityName(key: string, language: Language): string {
  return cities[key as CityKey]?.[language] ?? key;
}
