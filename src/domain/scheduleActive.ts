import { isoWeekday } from './time.ts';
import { addDays } from './homeSummary.ts';
import type { Event } from './types.ts';

/** Jadwal mingguan yang ditandai selesai sebelum semester berakhir. */
export function isScheduleDone(event: Event, semesterEnd: string | undefined, today: string): boolean {
  return event.repeat === 'WEEKLY' && !!event.validUntil && event.validUntil <= today && event.validUntil !== semesterEnd;
}

/**
 * Selesai: pertemuan yang sudah lewat tetap tersimpan, yang belum berlangsung hilang.
 * Berjalan lagi: berlaku sampai akhir semester.
 */
export function setScheduleDone(
  event: Event,
  done: boolean,
  semesterEnd: string | undefined,
  now: { today: string; minutes: number; time: number }
): Event {
  const heldToday = isoWeekday(now.today) === event.weekday && now.minutes >= event.endMin;
  const validUntil = done ? (heldToday ? now.today : addDays(now.today, -1)) : semesterEnd;
  return { ...event, validUntil, updatedAt: now.time };
}
