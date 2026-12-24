import type { Event, Semester } from './types.ts';
import { localDateStr } from './time.ts';

const DAY_MS = 86_400_000;
const LAST_MIN = 23 * 60 + 59;

export const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;
export const EXAM_MINUTES = 120;

export interface ScheduleDraft {
  courseId?: string;
  weekday: number;
  startMin: number;
  endMin: number;
  room: string;
  interval: number;
}

export type ExamKind = 'EXAM' | 'PRACTICUM';
export type ExamRepeat = 'WEEKLY_1' | 'WEEKLY_2' | 'ONCE';

export interface ExamDraft {
  kind: ExamKind;
  title: string;
  courseId?: string;
  /** Hanya dipakai praktikum; ujian selalu sekali. */
  repeat: ExamRepeat;
  weekday: number;
  date: string;
  startMin: number;
  endMin: number;
  room: string;
}

export function newScheduleDraft(courseId?: string): ScheduleDraft {
  return { courseId, weekday: 1, startMin: 8 * 60, endMin: 9 * 60 + 40, room: '', interval: 1 };
}

export function scheduleToDraft(event: Event): ScheduleDraft {
  return {
    courseId: event.courseId,
    weekday: event.weekday ?? 1,
    startMin: event.startMin,
    endMin: event.endMin,
    room: event.room ?? '',
    interval: event.intervalWeeks,
  };
}

export function newExamDraft(now: number, title: string): ExamDraft {
  return {
    kind: 'EXAM',
    title,
    repeat: 'WEEKLY_1',
    weekday: 1,
    date: localDateStr(now + 7 * DAY_MS),
    startMin: 8 * 60,
    endMin: 10 * 60,
    room: '',
  };
}

export function examToDraft(event: Event, now: number): ExamDraft {
  const weekly = event.repeat === 'WEEKLY';
  return {
    kind: event.kind === 'PRACTICUM' ? 'PRACTICUM' : 'EXAM',
    title: event.title,
    courseId: event.courseId,
    repeat: !weekly ? 'ONCE' : event.intervalWeeks === 2 ? 'WEEKLY_2' : 'WEEKLY_1',
    weekday: event.weekday ?? 1,
    date: event.date ?? localDateStr(now + 7 * DAY_MS),
    startMin: event.startMin,
    endMin: event.endMin,
    room: event.room ?? '',
  };
}

export function isRecurringExam(draft: ExamDraft): boolean {
  return draft.kind === 'PRACTICUM' && draft.repeat !== 'ONCE';
}

/** Jam selesai ikut bergeser supaya durasinya tetap; durationMin dipakai kalau rentangnya belum sah. */
export function moveStart(
  draft: { startMin: number; endMin: number },
  startMin: number,
  durationMin: number
): { startMin: number; endMin: number } {
  const length = draft.endMin > draft.startMin ? draft.endMin - draft.startMin : durationMin;
  const endMin = Math.min(LAST_MIN, startMin + length);
  return { startMin, endMin };
}

/** Rentang berlaku jadwal mingguan; jadwal lama mempertahankan rentangnya. */
export function weeklyValidity(
  semester: Pick<Semester, 'startDate' | 'endDate'> | undefined,
  today: string,
  previous?: Event
): { validFrom: string; validUntil?: string } {
  const start = semester?.startDate && semester.startDate > today ? semester.startDate : today;
  return {
    validFrom: previous?.validFrom ?? start,
    validUntil: previous?.repeat === 'WEEKLY' ? previous.validUntil : semester?.endDate,
  };
}

/** Kolom pengulangan untuk ujian atau praktikum. */
export function examTiming(
  draft: ExamDraft,
  validity: { validFrom: string; validUntil?: string }
): Pick<Event, 'repeat' | 'weekday' | 'intervalWeeks' | 'validFrom' | 'validUntil' | 'date'> {
  const weekly = isRecurringExam(draft);
  return {
    repeat: weekly ? 'WEEKLY' : 'NONE',
    weekday: weekly ? draft.weekday : undefined,
    intervalWeeks: weekly && draft.repeat === 'WEEKLY_2' ? 2 : 1,
    validFrom: weekly ? validity.validFrom : undefined,
    validUntil: weekly ? validity.validUntil : undefined,
    date: weekly ? undefined : draft.date,
  };
}
