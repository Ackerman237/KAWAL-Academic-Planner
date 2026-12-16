import type { Course, Event, Semester } from './types.ts';
import { localTodayStr } from './time.ts';
import i18n from '../i18n/index.ts';
import { MINUTES_PER_DAY, MINUTES_PER_SKS } from './constants.ts';

/**
 * Logika murni pembuatan jadwal mingguan dari form Tambah Mata Kuliah.
 * Dipisah dari repository agar bisa diuji tanpa SQLite.
 */

export interface CourseScheduleInput {
  /** ISO weekday: 1 = Senin, ..., 7 = Minggu. */
  weekday: number;
  /** Menit dalam hari (0 - 1439). */
  startMin: number;
  /** Menit selesai opsional jika dikustomisasi secara manual. */
  endMin?: number;
}

/**
 * Jam selesai = jam mulai + (SKS × 50 menit).
 * Melempar error alih-alih memotong diam-diam jika melewati 24:00.
 */
export function resolveCourseEndMin(startMin: number, credits: number): number {
  if (!Number.isInteger(startMin) || startMin < 0 || startMin >= MINUTES_PER_DAY) {
    throw new Error(i18n.t('validation.startInvalid'));
  }
  if (!Number.isInteger(credits) || credits < 1) {
    throw new Error(i18n.t('validation.sksInvalid'));
  }

  const endMin = startMin + credits * MINUTES_PER_SKS;
  if (endMin > MINUTES_PER_DAY) {
    throw new Error(i18n.t('validation.endPast24Early'));
  }
  return endMin;
}

/**
 * Membangun Event mingguan lengkap dari course + jadwal.
 * `validFrom` wajib ada — tanpa itu expandOccurrences mengabaikan event.
 */
export function buildWeeklyCourseEvent(params: {
  course: Course;
  schedule: CourseScheduleInput;
  semester: Pick<Semester, 'startDate' | 'endDate'>;
  now?: number;
}): Event {
  const { course, schedule, semester } = params;
  const now = params.now ?? Date.now();

  if (!Number.isInteger(schedule.weekday) || schedule.weekday < 1 || schedule.weekday > 7) {
    throw new Error(i18n.t('validation.weekdayInvalid'));
  }

  const endMin = schedule.endMin ?? resolveCourseEndMin(schedule.startMin, course.credits);
  if (endMin <= schedule.startMin) {
    throw new Error(i18n.t('validation.endAfterStartTime'));
  }
  if (endMin > MINUTES_PER_DAY) {
    throw new Error(i18n.t('validation.endPast24'));
  }
  const today = localTodayStr(now);
  const validFrom =
    semester.startDate && semester.startDate > today ? semester.startDate : today;
  const validUntil = semester.endDate;

  if (validUntil && validUntil < validFrom) {
    throw new Error(i18n.t('validation.semesterEnded'));
  }

  return {
    id: `ev-${now}`,
    semesterId: course.semesterId,
    courseId: course.id,
    kind: 'LECTURE',
    title: course.name,
    room: course.className,
    repeat: 'WEEKLY',
    weekday: schedule.weekday,
    intervalWeeks: 1,
    validFrom,
    validUntil,
    startMin: schedule.startMin,
    endMin,
    createdAt: now,
    updatedAt: now,
  };
}
