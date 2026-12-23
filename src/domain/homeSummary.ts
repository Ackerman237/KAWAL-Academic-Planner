import { expandOccurrences } from './occurrences.ts';
import type { Event, EventException, Occurrence } from './types.ts';

const DAY_MS = 86_400_000;
export const NEXT_CLASS_LOOKAHEAD_DAYS = 14;

export function addDays(dateStr: string, days: number): string {
  return new Date(Date.parse(`${dateStr}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

export interface NextClass {
  /** `ongoing`/`upcoming`: ada `current`. `done`: semua jadwal hari ini selesai. `none`: hari ini kosong. */
  state: 'ongoing' | 'upcoming' | 'done' | 'none';
  current?: Occurrence;
  /** Jadwal sesudah `current`, atau yang terdekat di hari lain. */
  after?: Occurrence;
}

export function findNextClass(
  events: Event[],
  exceptions: EventException[],
  todayStr: string,
  nowMinutes: number,
): NextClass {
  const all = expandOccurrences(events, exceptions, todayStr, addDays(todayStr, NEXT_CLASS_LOOKAHEAD_DAYS))
    .sort((a, b) => a.date.localeCompare(b.date) || a.startMin - b.startMin);
  const remaining = all.filter((o) => o.date > todayStr || o.endMin > nowMinutes);
  const first = remaining[0];

  if (first && first.date === todayStr) {
    return {
      state: first.startMin <= nowMinutes ? 'ongoing' : 'upcoming',
      current: first,
      after: remaining[1],
    };
  }
  return { state: all.some((o) => o.date === todayStr) ? 'done' : 'none', after: first };
}

export interface Span {
  unit: 'days' | 'hours' | 'minutes';
  days: number;
  hours: number;
  minutes: number;
}

/** Pecah selisih waktu untuk teks "2 hari lagi", "1 jam 20 menit lagi". */
export function splitSpan(ms: number): Span {
  const total = Math.max(0, Math.floor(Math.abs(ms) / 60_000));
  const days = Math.floor(total / 1440);
  const hours = Math.floor((total % 1440) / 60);
  const minutes = total % 60;
  return { unit: days > 0 ? 'days' : hours > 0 ? 'hours' : 'minutes', days, hours, minutes };
}

export type DayPart = 'morning' | 'noon' | 'afternoon' | 'night';

export function dayPart(hour: number): DayPart {
  if (hour >= 4 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 15) return 'noon';
  if (hour >= 15 && hour < 18) return 'afternoon';
  return 'night';
}
