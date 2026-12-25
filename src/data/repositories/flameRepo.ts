import {
  FLAME_NEED_MS,
  flameView,
  mergeFlames,
  parseFlame,
  startFlame,
  updateFlame,
  type Flame,
  type FlameSource,
  type FlameView,
} from '../../domain/flame.ts';
import { localTodayStr } from '../../domain/time.ts';
import { appStorage } from '../storage/appStorage.ts';
import { getEventsFromDb, getExceptionsFromDb } from './calendarRepo.ts';
import { getMeetingsFromDb } from './meetingsRepo.ts';
import { getSemestersFromDb } from './semestersRepo.ts';
import { getTasksFromDb } from './tasksRepo.ts';

const FLAME_KEY = 'flame';
const REMINDER_OFF_KEY = 'flameReminderOff';
/** Hitungan hari buka dari versi sebelum Runtutan: "tanggal,jumlah". */
const LEGACY_KEY = 'openStreak';
/** Bilah kemajuan dua menit bergerak per langkah ini, supaya Beranda tidak digambar ulang terus. */
const PROGRESS_STEPS = 8;

const listeners = new Set<() => void>();
let view: FlameView | undefined;

export function subscribeFlame(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function publish(next: FlameView): void {
  if (JSON.stringify(next) === JSON.stringify(view)) return;
  view = next;
  listeners.forEach((notify) => notify());
}

export function getLegacyStreak(): { day: string; count: number } | undefined {
  const [day, count] = (appStorage.getString(LEGACY_KEY) ?? '').split(',');
  return day && Number(count) > 0 ? { day, count: Number(count) } : undefined;
}

function read(today: string): Flame {
  try {
    const saved = parseFlame(JSON.parse(appStorage.getString(FLAME_KEY) ?? 'null'));
    if (saved) return saved;
  } catch {
    // Isi rusak: mulai lagi dari hitungan lama.
  }
  return startFlame(today, getLegacyStreak());
}

const write = (flame: Flame) => appStorage.setString(FLAME_KEY, JSON.stringify(flame));

/** Semua semester, supaya berganti semester tidak memengaruhi api. */
function loadSource(): FlameSource {
  const semesters = getSemestersFromDb();
  return {
    semesters,
    events: semesters.flatMap((s) => getEventsFromDb(s.id)),
    exceptions: getExceptionsFromDb(),
    tasks: semesters.flatMap((s) => getTasksFromDb(s.id)),
    meetings: getMeetingsFromDb(),
  };
}

const now = () => localTodayStr(Date.now());

/** Hitung ulang dari data terbaru; `change` mengubah api hari ini sebelum disimpan. */
function refresh(today: string, change: (flame: Flame) => Flame = (flame) => flame): FlameView {
  const source = loadSource();
  const flame = change(updateFlame(read(today), today, source));
  write(flame);
  publish(flameView(flame, source));
  return view!;
}

export const refreshFlame = (today: string = now()): FlameView => refresh(today);

export const getFlameView = (): FlameView => view ?? refresh(now());

/** Tambah waktu memakai app; data lain hanya dibaca ulang saat apinya menyala atau hari berganti. */
export function addFlameTime(ms: number): void {
  const today = now();
  const flame = read(today);
  if (flame.day < today) {
    refresh(today);
    return;
  }
  const usedMs = Math.min(FLAME_NEED_MS, flame.usedMs + ms);
  write({ ...flame, usedMs });
  if (usedMs === FLAME_NEED_MS) refresh(today);
  else publish({ ...getFlameView(), progress: Math.floor((usedMs / FLAME_NEED_MS) * PROGRESS_STEPS) / PROGRESS_STEPS });
}

/** "Cek besok": menyalakan api di hari libur. */
export function checkTomorrow(): void {
  if (getFlameView().rest) refresh(now(), (flame) => ({ ...flame, checked: true }));
}

/** Tingkat api hari ini sudah dirayakan, jadi lembarnya tidak muncul sendiri lagi. */
export function markFlameSeen(): void {
  const { level } = getFlameView();
  refresh(now(), (flame) => ({ ...flame, seen: Math.max(flame.seen, level) }));
}

export const isFlameReminderOn = (): boolean => !appStorage.getBoolean(REMINDER_OFF_KEY);

export function setFlameReminder(on: boolean): void {
  appStorage.setBoolean(REMINDER_OFF_KEY, !on);
}

/** Untuk cadangan data. */
export const getFlame = (): Flame => read(now());

/** Dari cadangan: api yang baru, atau hitungan hari buka di cadangan lama. */
export function restoreFlame(saved: unknown, legacy: unknown): void {
  const today = now();
  const old = legacy as { day?: unknown; count?: unknown } | undefined;
  const flame =
    parseFlame(saved) ??
    (old && Number.isInteger(old.count) && (old.count as number) > 0
      ? parseFlame(startFlame(today, { day: String(old.day), count: old.count as number }))
      : undefined);
  if (flame) write(mergeFlames(read(today), flame, today, loadSource()));
  refresh(today);
}
