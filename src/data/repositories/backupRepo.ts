import { encodeKbk, decodeKbk } from '../../domain/backupCrypto.ts';
import { formatBytes, type DataCounts } from '../../domain/storageInfo.ts';
import {
  CURRENT_SCHEMA_VERSION,
  createBackupEnvelope,
  pruneOrphanBackupRows,
  validateBackupEnvelope,
  type BackupData,
  type BackupSummary,
} from '../../domain/backup.ts';
import { getDb } from '../db/client.ts';
import i18n from '../../i18n/index.ts';
import { getCoursesFromDb, insertCourseToDb } from './coursesRepo.ts';
import { getEventsFromDb, getExceptionsFromDb, insertEventToDb, insertEventExceptionToDb } from './calendarRepo.ts';
import { getTasksFromDb, insertTaskToDb } from './tasksRepo.ts';
import { getRemindersFromDb, insertReminderToDb } from './remindersRepo.ts';
import { reconcileAlarmQueue } from './alarmQueueRepo.ts';
import { getThemePreference } from './themeRepo.ts';
import { deviceTierRepo } from './deviceTierRepo.ts';
import { getSemestersFromDb, upsertSemesterToDb } from './semestersRepo.ts';

let cachedLastBackupMeta: { timestamp: number; sizeBytes: number } | null = null;

/**
 * Mengambil metadata tanggal dan ukuran berkas backup terakhir.
 * timestamp = 0 berarti belum pernah backup.
 */
export function getLastBackupMetadata(): { timestamp: number; sizeBytes: number; formattedSize: string } {
  const meta = cachedLastBackupMeta ?? { timestamp: 0, sizeBytes: 0 };

  return {
    ...meta,
    formattedSize: formatBytes(meta.sizeBytes),
  };
}

/** Mengumpulkan seluruh data akademik lokal (semua semester) untuk diekspor. */
function collectBackupData(): BackupData {
  const semesters = getSemestersFromDb();

  // Ekspor data SELURUH semester, bukan hanya semester aktif: restore
  // mengosongkan semua tabel, sehingga semester yang tidak ikut diekspor
  // akan hilang permanen. Tanpa semester (mode mock) pakai getter default.
  const semesterIds: (string | undefined)[] =
    semesters.length > 0 ? semesters.map((s) => s.id) : [undefined];
  const courses = semesterIds.flatMap((id) => getCoursesFromDb(id));
  const events = semesterIds.flatMap((id) => getEventsFromDb(id));
  const tasks = semesterIds.flatMap((id) => getTasksFromDb(id));

  return pruneOrphanBackupRows({
    semesters,
    courses,
    events,
    eventExceptions: getExceptionsFromDb(),
    tasks,
    reminders: getRemindersFromDb(),
    prefs: {
      theme: getThemePreference(),
      deviceTier: deviceTierRepo.getPreference(),
    },
  });
}

/** Jumlah data yang tersimpan di perangkat, untuk info penyimpanan. */
export function getDataCounts(): DataCounts {
  const data = collectBackupData();
  return {
    semesters: data.semesters.length,
    courses: data.courses.length,
    events: data.events.length,
    tasks: data.tasks.length,
    reminders: data.reminders.length,
  };
}

/**
 * Mengekspor seluruh data akademik lokal ke format JSON terstruktur (Master Plan §9.1).
 */
export function exportBackupToJson(appVersion: string = '0.1.0'): {
  rawJson: string;
  summary: BackupSummary;
} {
  const backupData = collectBackupData();

  const envelope = createBackupEnvelope(backupData, appVersion);
  const rawJson = JSON.stringify(envelope, null, 2);
  const sizeBytes = new TextEncoder().encode(rawJson).length;

  cachedLastBackupMeta = {
    timestamp: Date.now(),
    sizeBytes,
  };

  const summary: BackupSummary = {
    semesterCount: backupData.semesters.length,
    courseCount: backupData.courses.length,
    eventCount: backupData.events.length,
    taskCount: backupData.tasks.length,
    reminderCount: backupData.reminders.length,
    createdAt: envelope.createdAt,
    sizeBytes,
  };

  return { rawJson, summary };
}

/**
 * Mengekspor cadangan sebagai byte berkas `.kbk`: terenkripsi bila `password` diisi, polos bila tidak.
 */
export async function exportBackupToKbk(
  password?: string,
  appVersion: string = '0.1.0'
): Promise<{ ok: true; bytes: Uint8Array; summary: BackupSummary } | { ok: false; message: string }> {
  const { rawJson, summary } = exportBackupToJson(appVersion);
  const encoded = await encodeKbk(rawJson, CURRENT_SCHEMA_VERSION, password);
  if (!encoded.ok) return { ok: false, message: encoded.message };
  return { ok: true, bytes: encoded.bytes, summary: { ...summary, sizeBytes: encoded.bytes.length } };
}

/**
 * Memulihkan dari byte berkas `.kbk`. Berkas ditolak (database tidak disentuh) bila korup,
 * password salah/kosong, atau skemanya lebih baru dari aplikasi.
 */
export async function restoreBackupFromKbk(
  bytes: Uint8Array,
  password?: string
): Promise<{ success: boolean; message: string; summary?: BackupSummary; needsPassword?: boolean }> {
  const decoded = await decodeKbk(bytes, password);
  if (!decoded.ok) {
    return { success: false, message: decoded.message, needsPassword: decoded.error === 'passwordRequired' };
  }
  return restoreBackupFromJson(decoded.json);
}

/**
 * Memulihkan data akademik dari berkas cadangan secara atomik (Master Plan §9.3).
 */
export function restoreBackupFromJson(rawJson: string): {
  success: boolean;
  message: string;
  summary?: BackupSummary;
} {
  const validation = validateBackupEnvelope(rawJson);
  if (!validation.isValid) {
    return {
      success: false,
      message: validation.error,
    };
  }

  const { envelope, summary } = validation;
  const db = getDb();

  if (db) {
    let expoDb: any = null;
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { openDatabaseSync } = require('expo-sqlite');
      expoDb = openDatabaseSync('app.db');

      // FK per-koneksi (pragmas.ts hanya diterapkan pada koneksi getDb)
      expoDb.execSync('PRAGMA foreign_keys = ON;');

      // Transaksi atomik SQLite: bersihkan lalu sisipkan ulang data baru.
      // ROLLBACK di catch mencegah database kosong bila ada insert yang gagal.
      expoDb.execSync('BEGIN IMMEDIATE;');

      expoDb.execSync(`
        DELETE FROM alarm_queue;
        DELETE FROM event_exceptions;
        DELETE FROM reminders;
        DELETE FROM tasks;
        DELETE FROM events;
        DELETE FROM courses;
        DELETE FROM semesters;
      `);

      for (const s of envelope.data.semesters) {
        upsertSemesterToDb(s);
      }
      for (const c of envelope.data.courses) {
        insertCourseToDb(c);
      }
      for (const e of envelope.data.events) {
        insertEventToDb(e);
      }
      for (const ex of envelope.data.eventExceptions) {
        insertEventExceptionToDb(ex);
      }
      for (const t of envelope.data.tasks) {
        insertTaskToDb(t);
      }
      for (const r of envelope.data.reminders) {
        insertReminderToDb(r);
      }

      expoDb.execSync('COMMIT;');
    } catch (err: any) {
      try {
        if (expoDb) expoDb.execSync('ROLLBACK;');
      } catch {
        // Koneksi sudah tidak valid; database kembali ke state sebelum BEGIN
      }
      return {
        success: false,
        message: i18n.t('driveMsg.restoreDbFailed', { reason: err?.message || i18n.t('driveMsg.systemError') }),
      };
    }
  }

  // Bangun ulang antrean alarm setelah restore (Master Plan §9.3 langkah 6)
  reconcileAlarmQueue();

  return {
    success: true,
    message: i18n.t('driveMsg.restoreSuccess', { courses: summary.courseCount, events: summary.eventCount, tasks: summary.taskCount }),
    summary,
  };
}
