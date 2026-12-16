import type { AlarmDraft } from './types.ts';

/** Kunci occurrence untuk alarm uji diagnostik (lihat createTestAlarm). */
export const TEST_OCCURRENCE_KEY = 'test';

/** Lama tunda dari tombol notifikasi (acuan desain: lockscreen "Tunda 10 mnt"). */
export const SNOOZE_MINUTES = 10;

/** Penanda ID alarm hasil tunda; tidak ikut dibatalkan oleh rekonsiliasi. */
const SNOOZE_MARKER = '|snooze:';

/** ID unik per alarm di OS; pengenal yang sama otomatis menimpa jadwal lama. */
export function alarmIdentifier(d: Pick<AlarmDraft, 'reminderId' | 'occurrenceKey'>): string {
  return `${d.reminderId}|${d.occurrenceKey}`;
}

export function snoozeIdentifier(reminderId: string, now: number): string {
  return `${reminderId}${SNOOZE_MARKER}${now}`;
}

export interface OsSyncPlan {
  toSchedule: AlarmDraft[];
  toCancel: string[];
}

function isProtectedId(id: string): boolean {
  return id.endsWith(`|${TEST_OCCURRENCE_KEY}`) || id.includes(SNOOZE_MARKER);
}

/**
 * Hitung selisih antara draft alarm yang diinginkan dan alarm yang sudah
 * terdaftar di OS. Alarm uji dan alarm tunda tidak pernah dibatalkan oleh
 * rekonsiliasi karena tidak punya padanan di rencana alarm.
 */
export function planOsSync(
  drafts: AlarmDraft[],
  scheduledIds: string[],
  now: number
): OsSyncPlan {
  const future = drafts.filter((d) => d.fireAt > now);
  const wanted = new Set(future.map(alarmIdentifier));
  const toCancel = scheduledIds.filter((id) => !wanted.has(id) && !isProtectedId(id));
  return { toSchedule: future, toCancel };
}

export type NotificationActionId = 'snooze' | 'open';

/** Peta deep link notifikasi ke rute app; null bila tidak dikenali. */
export function routeForDeepLink(deepLink?: string): string | null {
  if (!deepLink) return null;
  const host = deepLink.split('://')[1]?.split('/')[0];
  if (host === 'event') return '/(tabs)/calendar';
  if (host === 'task') return '/(tabs)/tasks';
  if (host === 'settings') return '/settings';
  return null;
}
