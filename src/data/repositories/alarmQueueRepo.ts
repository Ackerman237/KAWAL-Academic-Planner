import type { AlarmDraft, AlarmQueueItem } from '../../domain/types.ts';
import { planAlarms } from '../../domain/alarmPlan.ts';
import { getDb } from '../db/client.ts';
import { getRemindersFromDb, insertReminderToDb } from './remindersRepo.ts';
import { getEventsFromDb } from './calendarRepo.ts';
import { getTasksFromDb } from './tasksRepo.ts';
import { MOCK_EXCEPTIONS } from '../mockData.ts';
import { BRAND } from '../../config/brand.ts';

/**
 * Rekonsiliasi Antrean Alarm (Master Plan §8.1 & §8.2):
 * Idempoten: membaca seluruh data jadwal & tugas, menghitung ulang draft alarm,
 * dan menyinkronkannya ke tabel SQLite `alarm_queue`.
 */
export function reconcileAlarmQueue(now: number = Date.now()): AlarmDraft[] {
  const reminders = getRemindersFromDb();
  const events = getEventsFromDb();
  const tasks = getTasksFromDb();
  const todayStr = new Date(now).toISOString().split('T')[0] ?? '2026-11-19';

  const drafts = planAlarms({
    reminders,
    events,
    exceptions: MOCK_EXCEPTIONS,
    tasks,
    now,
    todayStr,
    horizonDays: 14,
    cap: 60,
  });

  const db = getDb();
  if (!db) return drafts;

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');

    // 1. Bersihkan antrean yang belum fired dan fire_at > now agar idempoten
    expoDb.runSync(
      `DELETE FROM alarm_queue WHERE fire_at > ? AND fired_at IS NULL;`,
      [now]
    );

    // 2. Masukkan ulang seluruh draft alarm aktif
    for (const d of drafts) {
      expoDb.runSync(
        `INSERT OR REPLACE INTO alarm_queue (
          reminder_id, occurrence_key, fire_at, channel, title, body, deep_link
        ) VALUES (?, ?, ?, ?, ?, ?, ?);`,
        [
          d.reminderId,
          d.occurrenceKey,
          d.fireAt,
          d.channel,
          d.title,
          d.body ?? null,
          d.deepLink ?? null,
        ]
      );
    }
  } catch {
    // Fallback jika database belum siap
  }

  return drafts;
}

/**
 * Mengambil daftar alarm aktif yang akan berbunyi di masa depan (belum fired).
 */
export function getActiveAlarmQueue(limit: number = 60): AlarmQueueItem[] {
  const db = getDb();
  const now = Date.now();

  if (!db) {
    // Fallback in-memory jika db belum siap
    const drafts = reconcileAlarmQueue(now);
    return drafts.slice(0, limit).map((d, idx) => ({
      id: idx + 1,
      reminderId: d.reminderId,
      occurrenceKey: d.occurrenceKey,
      fireAt: d.fireAt,
      channel: d.channel,
      title: d.title,
      body: d.body,
      deepLink: d.deepLink,
    }));
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { openDatabaseSync } = require('expo-sqlite');
    const expoDb = openDatabaseSync('app.db');

    const rows = expoDb.getAllSync(
      `SELECT * FROM alarm_queue 
       WHERE fire_at > ? AND fired_at IS NULL 
       ORDER BY fire_at ASC LIMIT ?;`,
      [now, limit]
    ) as any[];

    if (!rows) return [];

    return rows.map((r: any) => ({
      id: r.id,
      reminderId: r.reminder_id,
      occurrenceKey: r.occurrence_key,
      fireAt: r.fire_at,
      channel: r.channel,
      title: r.title,
      body: r.body ?? undefined,
      deepLink: r.deep_link ?? undefined,
      registeredAt: r.registered_at ?? undefined,
      firedAt: r.fired_at ?? undefined,
    }));
  } catch {
    return [];
  }
}

/**
 * Membuat alarm uji diagnostik (Master Plan §8.6).
 * Default berbunyi 1 menit (60_000 ms) ke depan.
 */
export function createTestAlarm(
  fireAfterMs: number = 60_000,
  channel: 'NOTIFICATION' | 'ALARM' = 'ALARM'
): AlarmDraft {
  const now = Date.now();
  const fireAt = now + fireAfterMs;

  const testReminderId = `rem-test-${now}`;
  insertReminderToDb({
    id: testReminderId,
    targetType: 'TASK',
    title: `Tes Pengingat ${BRAND.appName}`,
    channel,
    offsetMin: 0,
    isEnabled: true,
    createdAt: now,
    updatedAt: now,
  });

  const draft: AlarmDraft = {
    reminderId: testReminderId,
    occurrenceKey: 'test',
    fireAt,
    channel,
    title: 'Tes Alarm Diagnostik',
    body: channel === 'ALARM' ? 'Alarm uji coba berbunyi tepat waktu!' : 'Notifikasi uji coba berhasil diterima!',
    deepLink: `${BRAND.urlScheme}://settings`,
  };

  const db = getDb();
  if (db) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { openDatabaseSync } = require('expo-sqlite');
      const expoDb = openDatabaseSync('app.db');

      expoDb.runSync(
        `INSERT OR REPLACE INTO alarm_queue (
          reminder_id, occurrence_key, fire_at, channel, title, body, deep_link
        ) VALUES (?, ?, ?, ?, ?, ?, ?);`,
        [
          draft.reminderId,
          draft.occurrenceKey,
          draft.fireAt,
          draft.channel,
          draft.title,
          draft.body ?? null,
          draft.deepLink ?? null,
        ]
      );
    } catch {
      // Fallback
    }
  }

  return draft;
}
