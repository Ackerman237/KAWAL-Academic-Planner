import type { Course, Event, Semester } from './types.ts';
import { buildWeeklyCourseEvent } from './courseSchedule.ts';
import { MINUTES_PER_SKS } from './constants.ts';
import { sanitizeLecturerName, toAcademicTitleCase } from './sanitizer.ts';

export const CREDIT_OPTIONS = [1, 2, 3, 4, 5, 6] as const;
const LAST_MIN = 23 * 60 + 59;

export interface CourseDraft {
  name: string;
  code: string;
  credits: number;
  lecturer: string;
  className: string;
  addSchedule: boolean;
  /** 1 = Senin. Dua hari atau lebih menghasilkan jadwal per hari. */
  days: number[];
  startMin: number;
  /** `null` berarti ikut SKS. */
  customEndMin: number | null;
}

export function newCourseDraft(course?: Course): CourseDraft {
  return {
    name: course?.name ?? '',
    code: course?.code ?? '',
    credits: course?.credits ?? 3,
    lecturer: course?.lecturer ?? '',
    className: course?.className ?? '',
    // Mata kuliah baru langsung menawarkan jadwal; di "Ubah" sakelar berarti menambah, jadi mati.
    addSchedule: !course,
    // Hari sengaja kosong supaya tidak ada kelas yang tersimpan tanpa dipilih.
    days: [],
    startMin: 8 * 60,
    customEndMin: null,
  };
}

export function courseEndMin(draft: Pick<CourseDraft, 'startMin' | 'credits' | 'customEndMin'>): number {
  return draft.customEndMin ?? Math.min(LAST_MIN, draft.startMin + draft.credits * MINUTES_PER_SKS);
}

export function toggleDay(days: number[], day: number): number[] {
  return days.includes(day) ? days.filter((d) => d !== day) : [...days, day].sort((a, b) => a - b);
}

/** Kolom mata kuliah dari isian form, sudah dirapikan. */
export function courseFields(
  draft: CourseDraft
): Pick<Course, 'name' | 'code' | 'lecturer' | 'className' | 'credits'> {
  return {
    name: toAcademicTitleCase(draft.name),
    code: draft.code.trim().toUpperCase() || undefined,
    lecturer: draft.lecturer.trim() ? sanitizeLecturerName(draft.lecturer) : undefined,
    className: draft.className.trim() ? toAcademicTitleCase(draft.className) : undefined,
    credits: draft.credits,
  };
}

/** Jadwal mingguan untuk tiap hari yang dipilih; kosong kalau sakelarnya mati. */
export function buildCourseSchedules(
  course: Course,
  draft: CourseDraft,
  semester: Pick<Semester, 'startDate' | 'endDate'>,
  now: number
): Event[] {
  if (!draft.addSchedule) return [];
  return draft.days.map((weekday) => ({
    ...buildWeeklyCourseEvent({
      course,
      schedule: { weekday, startMin: draft.startMin, endMin: courseEndMin(draft) },
      semester,
      now,
    }),
    id: `ev-${now}-${weekday}`,
  }));
}
