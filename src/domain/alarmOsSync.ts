import type { AlarmDraft } from './types.ts';

export const TEST_OCCURRENCE_KEY = 'test';

/** Lama tunda per jenis pengingat (24:9648 dan 24:9678). */
export const SNOOZE_MINUTES = { EVENT: 5, TASK: 10 } as const;

export function snoozeMinutesFor(targetType?: AlarmDraft['targetType']): number {
  return SNOOZE_MINUTES[targetType ?? 'TASK'];
}

export type LeadUnit = 'now' | 'minutes' | 'hours' | 'days' | 'weeks';

/** Jarak pengingat dalam satuan terbesar yang pas: 30 menit, 1 jam, 1 hari. */
export function leadParts(offsetMin: number): { unit: LeadUnit; count: number } {
  if (offsetMin <= 0) return { unit: 'now', count: 0 };
  for (const [unit, size] of [['weeks', 10_080], ['days', 1_440], ['hours', 60]] as const) {
    if (offsetMin % size === 0) return { unit, count: offsetMin / size };
  }
  return { unit: 'minutes', count: offsetMin };
}

const SNOOZE_MARKER = '|snooze:';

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

/** Pengingat Api Kayo diatur sendiri, bukan bagian dari antrean alarm. */
export const FLAME_NOTIFICATION_PREFIX = 'flame|';

function isProtectedId(id: string): boolean {
  return id.startsWith(FLAME_NOTIFICATION_PREFIX) || id.endsWith(`|${TEST_OCCURRENCE_KEY}`) || id.includes(SNOOZE_MARKER);
}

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

export function routeForDeepLink(deepLink?: string): string | null {
  if (!deepLink) return null;
  const host = deepLink.split('://')[1]?.split('/')[0];
  if (host === 'event') return '/(tabs)/calendar';
  if (host === 'task') return '/(tabs)/tasks';
  if (host === 'settings') return '/settings';
  return null;
}
