import type { AlarmDraft, AlarmQueueItem } from '../../domain/types.ts';
import { planAlarms } from '../../domain/alarmPlan.ts';
import { localTodayStr } from '../../domain/time.ts';
import { getDb } from '../db/client.ts';
import { getRemindersFromDb, insertReminderToDb } from './remindersRepo.ts';
import { getEventsFromDb, getExceptionsFromDb } from './calendarRepo.ts';
import { getTasksFromDb } from './tasksRepo.ts';
import { getCoursesFromDb } from './coursesRepo.ts';
import { BRAND } from '../../config/brand.ts';
import { syncAlarmsToOs, scheduleAlarmToOs } from '../../services/alarmScheduler.ts';
import { TEST_OCCURRENCE_KEY } from '../../domain/alarmOsSync.ts';

export function reconcileAlarmQueue(now: number = Date.now()): AlarmDraft[] {
  const reminders = getRemindersFromDb();
  const events = getEventsFromDb();
  const tasks = getTasksFromDb();
  const todayStr = localTodayStr(now);

  const drafts = planAlarms({
    reminders,
    events,
    exceptions: getExceptionsFromDb(),
    tasks,
    courses: getCoursesFromDb(),
    now,
    todayStr,
    horizonDays: 14,
    cap: 60,
  });

  const db = getDb();
  if (!db) {
    void syncAlarmsToOs(drafts, now);
    return drafts;
  }

  let expoDb: any = null;
  try {
    const { openDatabaseSync } = require('expo-sqlite');
    expoDb = openDatabaseSync('app.db');

    expoDb.execSync('BEGIN IMMEDIATE;');

    expoDb.runSync(
      `DELETE FROM alarm_queue WHERE fire_at > ? AND fired_at IS NULL AND occurrence_key != 'test';`,
      [now]
    );

    for (const d of drafts) {
      expoDb.runSync(
        `INSERT OR IGNORE INTO alarm_queue (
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

    expoDb.execSync('COMMIT;');
  } catch (err) {
    try {
      expoDb?.execSync('ROLLBACK;');
    } catch {
    }
    console.error('Failed to reconcile alarm queue:', err);
  }

  void syncAlarmsToOs(drafts, now);
  return drafts;
}

export function getActiveAlarmQueue(limit: number = 60): AlarmQueueItem[] {
  const db = getDb();
  const now = Date.now();

  if (!db) {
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

export function createTestAlarm(
  fireAfterMs: number = 60_000,
  channel: 'NOTIFICATION' | 'ALARM' = 'ALARM'
): AlarmDraft {
  const now = Date.now();
  const fireAt = now + fireAfterMs;

  const testReminderId = `rem-test-${now}`;
  try {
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
  } catch {
  }

  const draft: AlarmDraft = {
    reminderId: testReminderId,
    occurrenceKey: TEST_OCCURRENCE_KEY,
    fireAt,
    channel,
    title: 'Tes Alarm Diagnostik',
    body: channel === 'ALARM' ? 'Alarm uji coba berbunyi tepat waktu!' : 'Notifikasi uji coba berhasil diterima!',
    deepLink: `${BRAND.urlScheme}://settings`,
  };

  const db = getDb();
  if (db) {
    try {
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
    }
  }

  return draft;
}

export async function createAndRegisterTestAlarm(
  fireAfterMs: number = 60_000,
  channel: 'NOTIFICATION' | 'ALARM' = 'ALARM'
): Promise<{ draft: AlarmDraft; registered: boolean }> {
  const draft = createTestAlarm(fireAfterMs, channel);
  const registered = await scheduleAlarmToOs(draft);
  return { draft, registered };
}
