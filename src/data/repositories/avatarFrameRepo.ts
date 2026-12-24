import {
  FRAME_IDS,
  RING_IDS,
  countFinishedSemesters,
  countOnTime,
  earnedFrames,
  mergeRewards,
  nextStreak,
  type FrameId,
  type FrameRewards,
  type FrameStats,
  type OpenStreak,
  type RingId,
} from '../../domain/avatarFrame.ts';
import { appStorage } from '../storage/appStorage.ts';
import { getCoursesFromDb } from './coursesRepo.ts';
import { getSemestersFromDb } from './semestersRepo.ts';
import { getTasksFromDb } from './tasksRepo.ts';

const FRAME_KEY = 'avatarFrame';
const RING_KEY = 'avatarRing';
const STREAK_KEY = 'openStreak';
const UNLOCKED_KEY = 'avatarFramesUnlocked';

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
  const id = appStorage.getString(RING_KEY) as RingId;
  return RING_IDS.includes(id) ? id : 'yellow';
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

function readStreak(): OpenStreak | undefined {
  const [day, count] = (appStorage.getString(STREAK_KEY) ?? '').split(',');
  return day && count ? { day, count: Number(count) } : undefined;
}

export function getFrameRewards(): FrameRewards {
  return { frame: getSelectedFrame(), ring: getRing(), unlocked: getUnlockedFrames(), streak: readStreak() };
}

export function restoreFrameRewards(saved: unknown): void {
  const next = mergeRewards(getFrameRewards(), saved);
  appStorage.setString(UNLOCKED_KEY, next.unlocked.join(','));
  if (next.streak) appStorage.setString(STREAK_KEY, `${next.streak.day},${next.streak.count}`);
  selectFrame(next.frame);
  selectRing(next.ring);
}

export function getFrameStats(today: string): FrameStats {
  const semesters = getSemestersFromDb();
  const courses = semesters.flatMap((s) => getCoursesFromDb(s.id));
  const streak = readStreak();
  return {
    // Hitungan yang sudah putus tidak ditampilkan sebagai kemajuan.
    streak: streak && nextStreak(streak, today).count >= streak.count ? streak.count : 0,
    semesters: countFinishedSemesters(semesters, courses, today),
    onTime: countOnTime(semesters.flatMap((s) => getTasksFromDb(s.id))),
  };
}

/** Catat hari ini, buka bingkai yang syaratnya terpenuhi, dan kembalikan yang baru terbuka. */
export function refreshFrameRewards(today: string): FrameId[] {
  const streak = nextStreak(readStreak(), today);
  appStorage.setString(STREAK_KEY, `${streak.day},${streak.count}`);
  const had = getUnlockedFrames();
  const fresh = earnedFrames(getFrameStats(today)).filter((id) => !had.includes(id));
  if (fresh.length > 0) appStorage.setString(UNLOCKED_KEY, [...had, ...fresh].join(','));
  return fresh;
}
