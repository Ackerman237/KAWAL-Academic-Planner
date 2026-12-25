import {
  FRAME_IDS,
  countFairTasks,
  countFilledMeetings,
  countFinishedSemesters,
  countPassedExams,
  countTasks,
  earnedFrames,
  mergeRewards,
  parseRing,
  type FrameId,
  type FrameRewards,
  type FrameStats,
  type RingId,
} from '../../domain/avatarFrame.ts';
import { addDays } from '../../domain/homeSummary.ts';
import { appStorage } from '../storage/appStorage.ts';
import { getEventsFromDb } from './calendarRepo.ts';
import { getCoursesFromDb } from './coursesRepo.ts';
import { getFlame, getFlameView, getLegacyStreak, restoreFlame } from './flameRepo.ts';
import { getMeetingFilesFromDb, getMeetingsFromDb } from './meetingsRepo.ts';
import { getMission } from './missionRepo.ts';
import { getProfile } from './profileRepo.ts';
import { getSemestersFromDb } from './semestersRepo.ts';
import { getTasksFromDb } from './tasksRepo.ts';

const FRAME_KEY = 'avatarFrame';
const RING_KEY = 'avatarRing';
const UNLOCKED_KEY = 'avatarFramesUnlocked';
const DAYS_KEY = 'openDays';
const LAST_DAY_KEY = 'lastOpenDay';

const listeners = new Set<() => void>();

export function subscribeAvatarFrame(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSelectedFrame(): FrameId {
  const id = appStorage.getString(FRAME_KEY) as FrameId;
  return FRAME_IDS.includes(id) ? id : 'plain';
}

export function getRing(): RingId {
  return parseRing(appStorage.getString(RING_KEY)) ?? 'gold';
}

export function selectFrame(id: FrameId): void {
  appStorage.setString(FRAME_KEY, id);
  listeners.forEach((notify) => notify());
}

export function selectRing(id: RingId): void {
  appStorage.setString(RING_KEY, id);
  listeners.forEach((notify) => notify());
}

/** Yang pernah terbuka tetap terbuka, walau hitungan harian kemudian putus. */
export function getUnlockedFrames(): FrameId[] {
  const stored = (appStorage.getString(UNLOCKED_KEY) ?? '').split(',');
  return FRAME_IDS.filter((id) => id === 'plain' || stored.includes(id));
}

/** Sebelum dihitung sendiri, jumlah harinya dimulai dari hitungan berturut-turut yang sudah ada. */
function readDays(): number {
  return Number(appStorage.getString(DAYS_KEY)) || getLegacyStreak()?.count || 0;
}

export function getFrameRewards(): FrameRewards {
  const { day, lit, count } = getFlameView();
  return {
    frame: getSelectedFrame(),
    ring: getRing(),
    unlocked: getUnlockedFrames(),
    streak: count > 0 ? { day: lit ? day : addDays(day, -1), count } : undefined,
    flame: getFlame(),
    days: readDays(),
  };
}

export function restoreFrameRewards(saved: unknown): void {
  const next = mergeRewards(getFrameRewards(), saved);
  appStorage.setString(UNLOCKED_KEY, next.unlocked.join(','));
  if (next.days) appStorage.setString(DAYS_KEY, String(next.days));
  const { flame, streak } = (saved ?? {}) as Partial<FrameRewards>;
  restoreFlame(flame, streak);
  selectFrame(next.frame);
  selectRing(next.ring);
}

export function getFrameStats(today: string): FrameStats {
  const semesters = getSemestersFromDb();
  const courses = semesters.flatMap((s) => getCoursesFromDb(s.id));
  const tasks = semesters.flatMap((s) => getTasksFromDb(s.id));
  return {
    ...countTasks(tasks),
    ...countFairTasks(tasks, today),
    ...countFilledMeetings(getMeetingsFromDb(), getMeetingFilesFromDb()),
    mission: getMission().done,
    days: readDays(),
    exams: countPassedExams(semesters.flatMap((s) => getEventsFromDb(s.id)), today),
    // Aplikasi tidak bisa tahu sendiri kapan pengguna lulus; toga dibuka lewat `graduate`.
    graduated: 0,
    streak: getFlameView().count,
    semesters: countFinishedSemesters(semesters, courses, today),
  };
}

/** Catat hari ini, buka bingkai yang syaratnya terpenuhi, dan kembalikan yang baru terbuka. */
export function refreshFrameRewards(today: string): FrameId[] {
  const last = appStorage.getString(LAST_DAY_KEY) ?? getLegacyStreak()?.day;
  appStorage.setString(DAYS_KEY, String(readDays() + (last === today ? 0 : 1)));
  appStorage.setString(LAST_DAY_KEY, today);
  const had = getUnlockedFrames();
  const fresh = earnedFrames(getFrameStats(today), getProfile().stage).filter((id) => !had.includes(id));
  if (fresh.length > 0) appStorage.setString(UNLOCKED_KEY, [...had, ...fresh].join(','));
  return fresh;
}

/** "Saya sudah lulus": berdasarkan pengakuan pengguna. */
export function graduate(): void {
  const had = getUnlockedFrames();
  if (!had.includes('toga')) appStorage.setString(UNLOCKED_KEY, [...had, 'toga'].join(','));
  selectFrame('toga');
}
