import type { Course, Event, EventException, EventKind, Semester } from './types.ts';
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

export interface CourseEventHistoryItem {
  id: string;
  kind: EventKind;
  title: string;
  date: string;
  startMin: number;
  endMin: number;
  room?: string;
  status: 'COMPLETED' | 'CANCELLED' | 'MOVED';
  note?: string;
}

export interface PartitionedCourseEvents {
  routineSchedules: Event[];
  upcomingExams: Event[];
  historyItems: CourseEventHistoryItem[];
}

function isPastOneTimeEvent(ev: Event, todayStr: string, nowMin: number): boolean {
  if (!ev.date) return false;
  if (ev.date < todayStr) return true;
  return ev.date === todayStr && ev.endMin <= nowMin;
}

/**
 * Memisahkan event milik suatu mata kuliah menjadi:
 * 1) jadwal rutin aktif (kuliah & praktikum),
 * 2) ujian/evaluasi mendatang,
 * 3) riwayat ujian lewat, praktikum tunggal lewat, serta sesi dibatalkan/digeser.
 */
export function partitionCourseEvents(
  events: Event[],
  exceptions: EventException[] = [],
  now: number = Date.now()
): PartitionedCourseEvents {
  const todayStr = localTodayStr(now);
  const nowDate = new Date(now);
  const nowMin = nowDate.getHours() * 60 + nowDate.getMinutes();

  const routineSchedules: Event[] = [];
  const upcomingExams: Event[] = [];
  const historyItems: CourseEventHistoryItem[] = [];
  const eventById = new Map<string, Event>();

  for (const ev of events) {
    if (ev.deletedAt) continue;
    eventById.set(ev.id, ev);

    if (ev.kind === 'EXAM') {
      if (ev.repeat === 'NONE' && isPastOneTimeEvent(ev, todayStr, nowMin)) {
        historyItems.push({
          id: ev.id,
          kind: ev.kind,
          title: ev.title,
          date: ev.date!,
          startMin: ev.startMin,
          endMin: ev.endMin,
          room: ev.room,
          status: 'COMPLETED',
        });
      } else {
        upcomingExams.push(ev);
      }
      continue;
    }

    if (ev.repeat === 'NONE' && isPastOneTimeEvent(ev, todayStr, nowMin)) {
      historyItems.push({
        id: ev.id,
        kind: ev.kind,
        title: ev.title,
        date: ev.date!,
        startMin: ev.startMin,
        endMin: ev.endMin,
        room: ev.room,
        status: 'COMPLETED',
      });
    } else {
      routineSchedules.push(ev);
    }
  }

  for (const exc of exceptions) {
    const ev = eventById.get(exc.eventId);
    if (!ev) continue;
    historyItems.push({
      id: exc.id,
      kind: ev.kind,
      title: ev.title,
      date: exc.date,
      startMin: exc.newStartMin ?? ev.startMin,
      endMin: exc.newEndMin ?? ev.endMin,
      room: exc.newRoom ?? ev.room,
      status: exc.type,
      note: exc.note,
    });
  }

  routineSchedules.sort(
    (a, b) =>
      (a.weekday ?? 8) - (b.weekday ?? 8) ||
      (a.date ?? '').localeCompare(b.date ?? '') ||
      a.startMin - b.startMin
  );
  upcomingExams.sort(
    (a, b) =>
      (a.date ?? '9999-99-99').localeCompare(b.date ?? '9999-99-99') ||
      a.startMin - b.startMin
  );
  historyItems.sort(
    (a, b) => b.date.localeCompare(a.date) || b.startMin - a.startMin
  );

  return { routineSchedules, upcomingExams, historyItems };
}
