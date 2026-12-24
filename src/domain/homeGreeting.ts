/** Keadaan Beranda yang menentukan kalimat sambutan. Urutannya = prioritas. */
export type GreetingState = 'noCourse' | 'overdue' | 'dueToday' | 'pending' | 'classesLeft' | 'clear';

export interface GreetingCounts {
  hasCourses: boolean;
  overdue: number;
  dueToday: number;
  /** Semua tugas yang belum selesai. */
  pending: number;
  classesLeft: number;
}

/** Banyaknya kalimat bergantian per keadaan; harus sama dengan isi `home.hello` di kamus. */
export const GREETING_VARIANTS: Record<GreetingState, number> = {
  noCourse: 2,
  overdue: 3,
  dueToday: 2,
  pending: 3,
  classesLeft: 2,
  clear: 3,
};

export function greetingState(c: GreetingCounts): GreetingState {
  if (!c.hasCourses) return 'noCourse';
  if (c.overdue > 0) return 'overdue';
  if (c.dueToday > 0) return 'dueToday';
  if (c.pending > 0) return 'pending';
  if (c.classesLeft > 0) return 'classesLeft';
  return 'clear';
}

/** Angka yang disebut kalimat untuk keadaan itu. */
export function greetingCount(state: GreetingState, c: GreetingCounts): number {
  if (state === 'overdue') return c.overdue;
  if (state === 'dueToday') return c.dueToday;
  if (state === 'pending') return c.pending;
  if (state === 'classesLeft') return c.classesLeft;
  return 0;
}

/** Pilih nomor kalimat secara acak, tanpa mengulang yang terakhir dipakai. */
export function nextVariant(total: number, last: number | undefined, random: number): number {
  if (total <= 1) return 0;
  const repeatable = last === undefined || !Number.isInteger(last) || last < 0 || last >= total;
  const index = Math.floor(random * (repeatable ? total : total - 1));
  return !repeatable && index >= last ? index + 1 : index;
}

export interface TextPart {
  text: string;
  highlight: boolean;
}

/** Bagian di antara *bintang* diberi warna sorot. */
export function splitHighlight(sentence: string): TextPart[] {
  return sentence
    .split('*')
    .map((text, i) => ({ text, highlight: i % 2 === 1 }))
    .filter((part) => part.text !== '');
}
