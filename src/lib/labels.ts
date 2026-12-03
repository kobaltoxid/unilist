export const degreeLabel: Record<string, string> = {
  bachelor: 'Бакалавър',
  master: 'Магистър',
  'master-after-secondary': 'Магистър след средно образование',
  'professional-bachelor': 'Професионален бакалавър',
  doctor: 'Доктор',
};

export const formLabel: Record<string, string> = {
  'full-time': 'редовно',
  'part-time': 'задочно',
  distance: 'дистанционно',
};

export const typeLabel: Record<string, string> = {
  public: 'Държавен',
  private: 'Частен',
};

export const completenessLabel: Record<string, string> = {
  complete: 'Пълна информация',
  partial: 'Частична информация',
  stub: 'Начална информация',
};

const dayShort = ['', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'нд'];

export function formatDays(days: number[]): string {
  const sorted = [...days].sort();
  const contiguous = sorted.every((d, i) => i === 0 || d === sorted[i - 1] + 1);
  if (contiguous && sorted.length > 1) return `${dayShort[sorted[0]]}–${dayShort[sorted.at(-1)!]}`;
  return sorted.map((d) => dayShort[d]).join(', ');
}

/** "02 965 3601" -> "+35929653601" for tel: links */
export function telHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, '');
  if (digits.startsWith('+')) return `tel:${digits}`;
  if (digits.startsWith('0')) return `tel:+359${digits.slice(1)}`;
  return `tel:${digits}`;
}
