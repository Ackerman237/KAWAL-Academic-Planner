import type { AlarmDraft, AlarmQueueItem } from '../../domain/types.ts';
import { planAlarms } from '../../domain/alarmPlan.ts';
import { localTodayStr } from '../../domain/time.ts';
import { getDb } from '../db/client.ts';
import { getRemindersFromDb, insertReminderToDb } from './remindersRepo.ts';
import { getEventsFromDb, getExceptionsFromDb } from './calendarRepo.ts';
import { getTasksFromDb } from './tasksRepo.ts';
import { BRAND } from '../../config/brand.ts';
import { syncAlarmsToOs, scheduleAlarmToOs } from '../../services/alarmScheduler.ts';
import { TEST_OCCURRENCE_KEY } from '../../domain/alarmOsSync.ts';

/**
 * Rekonsiliasi Antrean Alarm (Master Plan §8.1 & §8.2):
 * Idempoten: membaca seluruh data jadwal & tugas, menghitung ulang draft alarm,
 * dan menyinkronkannya ke tabel SQLite `alarm_queue`.
 */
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
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { openDatabaseSync } = require('expo-sqlite');
    expoDb = openDatabaseSync('app.db');

    // Transaksi: DELETE + INSERT ulang harus atomik, agar crash di tengah
    // rekonsiliasi tidak menghilangkan seluruh alarm terjadwal.
    expoDb.execSync('BEGIN IMMEDIATE;');

    // 1. Bersihkan antrean yang belum fired dan fire_at > now agar idempoten
    expoDb.runSync(
      // Alarm uji diagnostik (occurrence_key 'test') tidak punya target untuk
      // direncanakan ulang, jadi jangan ikut dihapus sebelum sempat berbunyi.
      `DELETE FROM alarm_queue WHERE fire_at > ? AND fired_at IS NULL AND occurrence_key != 'test';`,
      [now]
    );

    // 2. Masukkan ulang seluruh draft alarm aktif.
    // OR IGNORE: baris lama yang sudah fired tidak di-replace (fired_at tidak hilang).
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
    // Koneksi SQLite dipakai bersama (cache expo-sqlite): transaksi yang
    // dibiarkan terbuka akan mengunci seluruh penulisan berikutnya.
    try {
      expoDb?.execSync('ROLLBACK;');
    } catch {
      // Tidak ada transaksi aktif (gagal sebelum BEGIN)
    }
    console.error('Failed to reconcile alarm queue:', err);
  }

  void syncAlarmsToOs(drafts, now);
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
    // Alarm uji tetap masuk antrean meski reminder diagnostik gagal disimpan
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

/**
 * Buat alarm uji lalu daftarkan ke OS. `registered` false bila izin notifikasi
 * ditolak atau modul native tidak tersedia; alarm tetap ada di antrean SQLite.
 */
export async function createAndRegisterTestAlarm(
  fireAfterMs: number = 60_000,
  channel: 'NOTIFICATION' | 'ALARM' = 'ALARM'
): Promise<{ draft: AlarmDraft; registered: boolean }> {
  const draft = createTestAlarm(fireAfterMs, channel);
  const registered = await scheduleAlarmToOs(draft);
  return { draft, registered };
}
