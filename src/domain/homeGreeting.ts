import { dayPart, type DayPart } from './homeSummary.ts';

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

/**
 * Kalimat sambutan = keterangan (a) + ajakan (b), supaya kombinasinya banyak.
 * Angkanya harus sama dengan isi `home.hello` di kamus.
 */
export const GREETING_PARTS: Record<GreetingState, { a: number; b: number }> = {
  noCourse: { a: 3, b: 3 },
  overdue: { a: 4, b: 4 },
  dueToday: { a: 3, b: 3 },
  pending: { a: 4, b: 4 },
  classesLeft: { a: 3, b: 3 },
  clear: { a: 4, b: 4 },
};

/** Lama satu kalimat bertahan sebelum diganti. */
export const GREETING_ROTATE_MS = 3 * 60_000;

export interface GreetingPick {
  a: number;
  b: number;
  /** Kapan kalimat ini dipilih. */
  at: number;
}

/** Pakai kalimat yang ada selama belum basi; setelah itu kedua potongannya diganti. */
export function pickGreeting(
  state: GreetingState,
  last: GreetingPick | undefined,
  now: number,
  random: () => number
): GreetingPick {
  if (last && now >= last.at && now - last.at < GREETING_ROTATE_MS) return last;
  const total = GREETING_PARTS[state];
  return { a: nextVariant(total.a, last?.a, random()), b: nextVariant(total.b, last?.b, random()), at: now };
}

export type SaluteKey = DayPart | 'late';

/** Sapaan di atas Beranda; lewat tengah malam sampai sebelum subuh punya sapaan sendiri. */
export function saluteKey(hour: number): SaluteKey {
  return hour < 4 ? 'late' : dayPart(hour);
}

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
