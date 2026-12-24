import { addDays } from './homeSummary.ts';
import type { Course, Semester, Task } from './types.ts';

export const FRAME_IDS = ['plain', 'sprout', 'cat', 'owl', 'toga', 'diligent'] as const;
export type FrameId = (typeof FRAME_IDS)[number];

export const RING_IDS = ['yellow', 'white', 'black', 'green', 'none'] as const;
export type RingId = (typeof RING_IDS)[number];

export interface FrameStats {
  /** Hari berturut-turut aplikasi dibuka, sampai hari ini. */
  streak: number;
  /** Semester yang sudah berakhir dan ada mata kuliahnya. */
  semesters: number;
  /** Tugas yang selesai sebelum tenggat. */
  onTime: number;
}

export interface FrameRule {
  stat: keyof FrameStats | null;
  goal: number;
}

export const FRAME_RULES: Record<FrameId, FrameRule> = {
  plain: { stat: null, goal: 0 },
  sprout: { stat: 'streak', goal: 3 },
  cat: { stat: 'streak', goal: 7 },
  owl: { stat: 'streak', goal: 14 },
  toga: { stat: 'semesters', goal: 1 },
  diligent: { stat: 'onTime', goal: 20 },
};

export interface OpenStreak {
  day: string;
  count: number;
}

/** Catat aplikasi dibuka: hari yang sama tidak menambah, hari terlewat mulai lagi dari 1. */
export function nextStreak(last: OpenStreak | undefined, today: string): OpenStreak {
  if (last?.day === today) return last;
  return { day: today, count: last && addDays(last.day, 1) === today ? last.count + 1 : 1 };
}

export function countOnTime(tasks: Task[]): number {
  return tasks.filter(
    (t) => !t.deletedAt && t.status === 'DONE' && t.completedAt !== undefined && t.completedAt <= t.dueAt
  ).length;
}

export function countFinishedSemesters(semesters: Semester[], courses: Course[], today: string): number {
  return semesters.filter(
    (s) => s.endDate !== undefined && s.endDate < today && courses.some((c) => c.semesterId === s.id)
  ).length;
}

/** Yang ikut cadangan data: pilihan tampilan, bingkai yang sudah terbuka, dan hitungan harian. */
export interface FrameRewards {
  frame: FrameId;
  ring: RingId;
  unlocked: FrameId[];
  streak?: OpenStreak;
}

/** Gabungkan dua hitungan harian; kalau tanggalnya bersambung (kemarin lalu hari ini), diteruskan. */
export function mergeStreak(a: OpenStreak | undefined, b: OpenStreak | undefined): OpenStreak | undefined {
  if (!a || !b) return a ?? b;
  const [early, late] = a.day <= b.day ? [a, b] : [b, a];
  if (early.day === late.day) return { day: late.day, count: Math.max(early.count, late.count) };
  if (addDays(early.day, 1) === late.day) return { day: late.day, count: Math.max(late.count, early.count + 1) };
  return late;
}

/**
 * Pulihkan dari cadangan tanpa menghilangkan yang sudah diraih di HP ini.
 * Isi berkas tidak dipercaya: nilai yang tidak dikenal diabaikan.
 */
export function mergeRewards(local: FrameRewards, saved: unknown): FrameRewards {
  if (!saved || typeof saved !== 'object') return local;
  const s = saved as Partial<FrameRewards>;
  const unlocked = FRAME_IDS.filter(
    (id) => local.unlocked.includes(id) || (Array.isArray(s.unlocked) && s.unlocked.includes(id))
  );
  const streak =
    s.streak && /^\d{4}-\d{2}-\d{2}$/.test(String(s.streak.day)) && Number.isInteger(s.streak.count) && s.streak.count > 0
      ? s.streak
      : undefined;
  return {
    frame: s.frame !== undefined && unlocked.includes(s.frame) ? s.frame : local.frame,
    ring: s.ring !== undefined && RING_IDS.includes(s.ring) ? s.ring : local.ring,
    unlocked,
    streak: mergeStreak(local.streak, streak),
  };
}

/** Berapa dari target yang sudah dicapai (tidak melebihi target). */
export function frameProgress(id: FrameId, stats: FrameStats): number {
  const { stat, goal } = FRAME_RULES[id];
  return stat === null ? 0 : Math.min(stats[stat], goal);
}

export function earnedFrames(stats: FrameStats): FrameId[] {
  return FRAME_IDS.filter((id) => frameProgress(id, stats) >= FRAME_RULES[id].goal);
}
