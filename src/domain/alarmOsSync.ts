import type { AlarmDraft } from './types.ts';

export const TEST_OCCURRENCE_KEY = 'test';

export const SNOOZE_MINUTES = 10;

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

function isProtectedId(id: string): boolean {
  return id.endsWith(`|${TEST_OCCURRENCE_KEY}`) || id.includes(SNOOZE_MARKER);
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
