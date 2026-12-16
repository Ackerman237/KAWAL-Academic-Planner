import type { AlarmDraft } from './types.ts';

/** Kunci occurrence untuk alarm uji diagnostik (lihat createTestAlarm). */
export const TEST_OCCURRENCE_KEY = 'test';

/** ID unik per alarm di OS; pengenal yang sama otomatis menimpa jadwal lama. */
export function alarmIdentifier(d: Pick<AlarmDraft, 'reminderId' | 'occurrenceKey'>): string {
  return `${d.reminderId}|${d.occurrenceKey}`;
}

export interface OsSyncPlan {
  toSchedule: AlarmDraft[];
  toCancel: string[];
}

/**
 * Hitung selisih antara draft alarm yang diinginkan dan alarm yang sudah
 * terdaftar di OS. Alarm uji tidak pernah dibatalkan oleh rekonsiliasi,
 * sama seperti perlakuannya di tabel alarm_queue.
 */
export function planOsSync(
  drafts: AlarmDraft[],
  scheduledIds: string[],
  now: number
): OsSyncPlan {
  const future = drafts.filter((d) => d.fireAt > now);
  const wanted = new Set(future.map(alarmIdentifier));
  const toCancel = scheduledIds.filter(
    (id) => !wanted.has(id) && !id.endsWith(`|${TEST_OCCURRENCE_KEY}`)
  );
  return { toSchedule: future, toCancel };
}
