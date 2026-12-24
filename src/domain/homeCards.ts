import { localDateStr } from './time.ts';
import { addDays } from './homeSummary.ts';
import type { Task } from './types.ts';

export type HomeCardId = 'class' | 'exam' | 'overdue' | 'tomorrow' | 'progress' | 'week' | 'semester';

export const MAX_HOME_CARDS = 3;
export const EXAM_WINDOW_DAYS = 7;
export const TOMORROW_FROM_HOUR = 18;
/** Kartu kelas ditahan (tidak berganti sendiri) kalau kelas mulai dalam sekian menit. */
export const HOLD_CLASS_MINUTES = 60;

export interface HomeCardFacts {
  hasClass: boolean;
  examSoon: boolean;
  overdue: boolean;
  /** Sudah malam dan besok ada jadwal. */
  showTomorrow: boolean;
  weekTasks: number;
  /** Jadwal ditambah tenggat tugas sepanjang minggu ini. */
  weekItems: number;
  hasSemester: boolean;
}

/** Kartu Beranda yang paling relevan, paling banyak tiga. Progres semester hanya pengisi tempat kosong. */
export function pickHomeCards(f: HomeCardFacts): HomeCardId[] {
  const rules: [HomeCardId, boolean][] = [
    ['class', f.hasClass],
    ['exam', f.examSoon],
    ['overdue', f.overdue],
    ['tomorrow', f.showTomorrow],
    ['progress', f.weekTasks > 0],
    ['week', f.weekItems >= 2],
    ['semester', f.hasSemester],
  ];
  return rules.filter(([, show]) => show).map(([id]) => id).slice(0, MAX_HOME_CARDS);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** Posisi minggu dalam semester, atau `null` kalau tanggalnya tidak lengkap atau hari ini di luarnya. */
export function semesterProgress(start: string | undefined, end: string | undefined, today: string) {
  if (!start || !end || today < start || today > end) return null;
  const total = Math.ceil((daysBetween(start, end) + 1) / 7);
  const week = Math.floor(daysBetween(start, today) / 7) + 1;
  return { week, total, ratio: week / total };
}

function weekIndex(monday: string, date: string): number | null {
  const index = daysBetween(monday, date);
  return index >= 0 && index < 7 ? index : null;
}

/** Banyaknya jadwal dan tenggat tugas per hari, Senin sampai Minggu. */
export function weekLoad(occurrences: { date: string }[], tasks: Pick<Task, 'dueAt'>[], monday: string): number[] {
  const load = Array.from({ length: 7 }, () => 0);
  for (const date of [...occurrences.map((o) => o.date), ...tasks.map((t) => localDateStr(t.dueAt))]) {
    const index = weekIndex(monday, date);
    if (index !== null) load[index]! += 1;
  }
  return load;
}

/** Tugas yang tenggatnya minggu ini: berapa yang sudah selesai dari berapa. */
export function weekTaskProgress(tasks: Task[], monday: string, now: number) {
  const sunday = addDays(monday, 6);
  const due = tasks.filter((t) => {
    const date = localDateStr(t.dueAt);
    return !t.deletedAt && date >= monday && date <= sunday;
  });
  const done = due.filter((t) => t.status === 'DONE').length;
  const overdue = due.filter((t) => t.status !== 'DONE' && t.dueAt < now).length;
  return { done, total: due.length, overdue };
}
