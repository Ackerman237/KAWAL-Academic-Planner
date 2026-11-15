import type { Course, Event } from './types.ts';

export interface CopySemesterParams {
  sourceCourses: Course[];
  sourceEvents: Event[];
  targetSemesterId: string;
  targetStartDate: string;
  targetEndDate: string;
  now?: number;
}

export interface ClonedSemesterData {
  courses: Course[];
  events: Event[];
  courseIdMap: Record<string, string>;
}

/**
 * Salin Semester (Master Plan §1.12 & §11 M4):
 * Menyalin template mata kuliah dan jadwal mingguan dari semester sebelumnya
 * ke semester baru tanpa menyalin tugas lampau atau jadwal ujian sekali-pakai.
 */
export function copySemesterPlan(params: CopySemesterParams): ClonedSemesterData {
  const {
    sourceCourses,
    sourceEvents,
    targetSemesterId,
    targetStartDate,
    targetEndDate,
    now = Date.now(),
  } = params;

  // Suffix unik per eksekusi copy: mencegah INSERT OR REPLACE menimpa hasil
  // copy sebelumnya ke semester target yang sama (silent data loss).
  const runSuffix = now.toString(36);

  const courseIdMap: Record<string, string> = {};
  const clonedCourses: Course[] = [];

  // 1. Kloning Mata Kuliah
  for (const src of sourceCourses) {
    if (src.deletedAt) continue;

    const base = src.code
      ? src.code.toLowerCase().replace(/[^a-z0-9]/g, '')
      : src.id.replace(/^c-/, '');
    const newCourseId = `c-${targetSemesterId}-${base}-${runSuffix}${clonedCourses.length}`;
    courseIdMap[src.id] = newCourseId;

    clonedCourses.push({
      ...src,
      id: newCourseId,
      semesterId: targetSemesterId,
      createdAt: now,
      updatedAt: now,
      deletedAt: undefined,
    });
  }

  // 2. Kloning Jadwal Berulang Mingguan (Template Kelas)
  const clonedEvents: Event[] = [];
  for (const ev of sourceEvents) {
    if (ev.deletedAt) continue;
    // Hanya salin template jadwal mingguan rutin (abaikan ujian atau jadwal sekali-pakai)
    if (ev.repeat !== 'WEEKLY') continue;

    const mappedCourseId = ev.courseId ? courseIdMap[ev.courseId] : undefined;
    const newEventId = `ev-${targetSemesterId}-${ev.id.replace(/^ev-/, '')}-${runSuffix}`;

    clonedEvents.push({
      ...ev,
      id: newEventId,
      semesterId: targetSemesterId,
      courseId: mappedCourseId,
      validFrom: targetStartDate,
      validUntil: targetEndDate,
      createdAt: now,
      updatedAt: now,
      deletedAt: undefined,
    });
  }

  return {
    courses: clonedCourses,
    events: clonedEvents,
    courseIdMap,
  };
}
