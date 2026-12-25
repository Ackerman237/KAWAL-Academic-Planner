import { addDays } from './homeSummary.ts';
import type { Stage } from './profile.ts';
import type { Course, Event, Semester, Task } from './types.ts';

/** Urutan di layar pilihan: dari yang paling cepat terbuka. */
export const FRAME_IDS = [
  'plain', 'sprout', 'cat', 'owl', 'ember', 'stars',
  'rabbit', 'dawn', 'pencil', 'diligent', 'summit',
  'rocket', 'plane', 'headphone', 'gear', 'toga',
] as const;
export type FrameId = (typeof FRAME_IDS)[number];

export const RING_IDS = ['yellow', 'white', 'black', 'green', 'none'] as const;
export type RingId = (typeof RING_IDS)[number];

export interface FrameStats {
  /** Hari berturut-turut aplikasi dibuka, sampai hari ini. */
  streak: number;
  /** Jumlah hari aplikasi pernah dibuka, tidak harus berurutan. */
  days: number;
  /** Semester yang sudah berakhir dan ada mata kuliahnya. */
  semesters: number;
  /** Tugas yang selesai sebelum tenggat. */
  onTime: number;
  /** Tugas yang selesai paling lambat dua hari sebelum tenggat. */
  early: number;
  /** Tugas yang diselesaikan pagi-pagi. */
  morning: number;
  /** Ujian yang tanggalnya sudah lewat. */
  exams: number;
  /** Semua tugas yang selesai. */
  done: number;
  /** 1 bila pengguna menyatakan sudah lulus. */
  graduated: number;
}

export interface FrameRule {
  stat: keyof FrameStats | null;
  goal: number;
  /** Hanya untuk jenjang ini. */
  stage?: Stage;
}

export const FRAME_RULES: Record<FrameId, FrameRule> = {
  plain: { stat: null, goal: 0 },
  sprout: { stat: 'streak', goal: 3 },
  cat: { stat: 'streak', goal: 7 },
  owl: { stat: 'streak', goal: 14 },
  ember: { stat: 'days', goal: 30 },
  stars: { stat: 'days', goal: 100 },
  rabbit: { stat: 'early', goal: 5 },
  dawn: { stat: 'morning', goal: 5 },
  pencil: { stat: 'exams', goal: 3 },
  diligent: { stat: 'onTime', goal: 20 },
  summit: { stat: 'semesters', goal: 1 },
  rocket: { stat: 'done', goal: 10, stage: 'sd' },
  plane: { stat: 'done', goal: 10, stage: 'smp' },
  headphone: { stat: 'done', goal: 10, stage: 'sma' },
  gear: { stat: 'done', goal: 10, stage: 'smk' },
  toga: { stat: 'graduated', goal: 1, stage: 'college' },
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

const EARLY_MS = 2 * 86_400_000;
/** Fajar dimulai pukul 4, supaya begadang tidak dihitung bangun pagi. */
const MORNING_HOURS = { from: 4, until: 8 };

export function countTasks(tasks: Task[]): Pick<FrameStats, 'onTime' | 'early' | 'morning' | 'done'> {
  const count = { onTime: 0, early: 0, morning: 0, done: 0 };
  for (const task of tasks) {
    if (task.deletedAt || task.status !== 'DONE') continue;
    count.done++;
    if (task.completedAt === undefined) continue;
    if (task.completedAt <= task.dueAt) count.onTime++;
    if (task.completedAt <= task.dueAt - EARLY_MS) count.early++;
    const hour = new Date(task.completedAt).getHours();
    if (hour >= MORNING_HOURS.from && hour < MORNING_HOURS.until) count.morning++;
  }
  return count;
}

export function countPassedExams(events: Event[], today: string): number {
  return events.filter((e) => !e.deletedAt && e.kind === 'EXAM' && e.date !== undefined && e.date < today).length;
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
  /** Jumlah hari dibuka; tidak ada di cadangan lama. */
  days?: number;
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
    days: Math.max(local.days ?? 0, Number.isInteger(s.days) ? s.days! : 0, streak?.count ?? 0),
  };
}

/** Berapa dari target yang sudah dicapai (tidak melebihi target). */
export function frameProgress(id: FrameId, stats: FrameStats): number {
  const { stat, goal } = FRAME_RULES[id];
  return stat === null ? 0 : Math.min(stats[stat], goal);
}

const forStage = (id: FrameId, stage: Stage) => (FRAME_RULES[id].stage ?? stage) === stage;

export function earnedFrames(stats: FrameStats, stage: Stage): FrameId[] {
  return FRAME_IDS.filter((id) => forStage(id, stage) && frameProgress(id, stats) >= FRAME_RULES[id].goal);
}

/**
 * Yang tampil di layar pilihan: bingkai khas jenjang sendiri tepat sesudah Polos. Bingkai jenjang lain
 * disembunyikan karena tidak mungkin diraih, kecuali yang sudah terbuka.
 */
export function visibleFrames(stage: Stage, unlocked: readonly FrameId[]): FrameId[] {
  const own = FRAME_IDS.filter((id) => FRAME_RULES[id].stage === stage);
  const rest = FRAME_IDS.filter((id) => !own.includes(id) && (FRAME_RULES[id].stage === undefined || unlocked.includes(id)));
  return [...rest.slice(0, 1), ...own, ...rest.slice(1)];
}
