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
import { fingerprintOf } from '../../domain/autoBackup.ts';
import { getDb } from '../db/client.ts';
import i18n from '../../i18n/index.ts';
import { getCoursesFromDb, insertCourseToDb } from './coursesRepo.ts';
import { getEventsFromDb, getExceptionsFromDb, insertEventToDb, insertEventExceptionToDb } from './calendarRepo.ts';
import { getTasksFromDb, insertTaskToDb } from './tasksRepo.ts';
import { getRemindersFromDb, insertReminderToDb } from './remindersRepo.ts';
import { getMeetingLinksFromDb, getMeetingsFromDb, restoreMeetingsToDb } from './meetingsRepo.ts';
import { reconcileAlarmQueue } from './alarmQueueRepo.ts';
import { appStorage } from '../storage/appStorage.ts';
import { getFrameRewards, restoreFrameRewards } from './avatarFrameRepo.ts';
import {
  BACKUP_SECTIONS,
  mergeForRestore,
  profileFromBackup,
  selectBackupData,
  type BackupSection,
} from '../../domain/backupSelection.ts';
import { getProfile, saveProfile } from './profileRepo.ts';
import { getThemePreference } from './themeRepo.ts';
import { deviceTierRepo } from './deviceTierRepo.ts';
import { getSemestersFromDb, upsertSemesterToDb } from './semestersRepo.ts';

const LAST_BACKUP_KEY = 'backup.lastMeta';
/** Dicatat terpisah, supaya cadangan ke berkas tidak dikira sudah ada di Drive. */
const LAST_DRIVE_BACKUP_KEY = 'backup.lastDriveMeta';

const AUTO_ACCOUNT_KEY = 'backup.autoAccount';
const LAST_FINGERPRINT_KEY = 'backup.lastFingerprint';

/** Email akun yang menyalakan cadangan otomatis; kosong berarti mati. */
export function getAutoBackupAccount(): string | undefined {
  return appStorage.getString(AUTO_ACCOUNT_KEY) || undefined;
}

export function setAutoBackupAccount(email: string | undefined): void {
  appStorage.setString(AUTO_ACCOUNT_KEY, email ?? '');
}

export function getLastBackupFingerprint(): string | undefined {
  return appStorage.getString(LAST_FINGERPRINT_KEY) || undefined;
}

/** Hitungan hari buka berubah sendiri tiap hari, jadi tidak dihitung sebagai perubahan data. */
export function getBackupFingerprint(): string {
  const profile = getProfile();
  const data = selectBackupData(collectBackupData(), getBackupSections(), profile);
  const rewards = data.rewards ? { ...data.rewards, streak: undefined } : undefined;
  return fingerprintOf(JSON.stringify({ ...data, rewards, photo: profile.photoUri }));
}

/** Disimpan yang TIDAK dipilih, supaya bagian baru di versi berikutnya ikut dengan sendirinya. */
const SKIPPED_KEY = 'backup.skipped';

export function getBackupSections(): BackupSection[] {
  const skipped = (appStorage.getString(SKIPPED_KEY) ?? '').split(',');
  return BACKUP_SECTIONS.filter((s) => !skipped.includes(s));
}

export function setBackupSections(selected: BackupSection[]): void {
  appStorage.setString(SKIPPED_KEY, BACKUP_SECTIONS.filter((s) => !selected.includes(s)).join(','));
}

/** Kosong bila tidak ada foto atau berkasnya tidak bisa dibaca. */
async function readPhoto(): Promise<string | undefined> {
  const { photoUri } = getProfile();
  if (!photoUri) return undefined;
  try {
    const FileSystem = require('expo-file-system') as typeof import('expo-file-system');
    return await FileSystem.readAsStringAsync(photoUri, { encoding: 'base64' });
  } catch {
    return undefined;
  }
}

async function writePhoto(base64: string): Promise<void> {
  try {
    const FileSystem = require('expo-file-system') as typeof import('expo-file-system');
    const target = `${FileSystem.documentDirectory}avatar-${Date.now()}.jpg`;
    await FileSystem.writeAsStringAsync(target, base64, { encoding: 'base64' });
    const previous = getProfile().photoUri;
    saveProfile({ photoUri: target });
    if (previous) await FileSystem.deleteAsync(previous, { idempotent: true });
  } catch {
    // Data lain sudah pulih; foto lama dibiarkan.
  }
}

export function recordLastBackup(sizeBytes: number, toDrive = false): void {
  const meta = JSON.stringify({ timestamp: Date.now(), sizeBytes });
  appStorage.setString(LAST_BACKUP_KEY, meta);
  if (toDrive) {
    appStorage.setString(LAST_DRIVE_BACKUP_KEY, meta);
    appStorage.setString(LAST_FINGERPRINT_KEY, getBackupFingerprint());
  }
}

function readLastBackup(key: string): { timestamp: number; sizeBytes: number } {
  try {
    const { timestamp, sizeBytes } = JSON.parse(appStorage.getString(key) ?? '{}');
    if (Number.isFinite(timestamp) && Number.isFinite(sizeBytes)) return { timestamp, sizeBytes };
  } catch {
    // Catatan rusak dianggap belum ada cadangan.
  }
  return { timestamp: 0, sizeBytes: 0 };
}

export function getLastBackupMetadata(driveOnly = false): {
  timestamp: number;
  sizeBytes: number;
  formattedSize: string;
} {
  const meta = readLastBackup(driveOnly ? LAST_DRIVE_BACKUP_KEY : LAST_BACKUP_KEY);

  return {
    ...meta,
    formattedSize: formatBytes(meta.sizeBytes),
  };
}

function collectBackupData(): BackupData {
  const semesters = getSemestersFromDb();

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
    meetings: getMeetingsFromDb(),
    meetingLinks: getMeetingLinksFromDb(),
    rewards: getFrameRewards(),
    prefs: {
      theme: getThemePreference(),
      deviceTier: deviceTierRepo.getPreference(),
    },
  });
}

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

export function exportBackupToJson(appVersion: string = '0.1.0', photo?: string): {
  rawJson: string;
  summary: BackupSummary;
} {
  const backupData = { ...selectBackupData(collectBackupData(), getBackupSections(), getProfile()), photo };

  const envelope = createBackupEnvelope(backupData, appVersion);
  const rawJson = JSON.stringify(envelope, null, 2);
  const sizeBytes = new TextEncoder().encode(rawJson).length;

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

export async function exportBackupToKbk(
  password?: string,
  appVersion: string = '0.1.0'
): Promise<{ ok: true; bytes: Uint8Array; summary: BackupSummary } | { ok: false; message: string }> {
  const photo = getBackupSections().includes('photo') ? await readPhoto() : undefined;
  const { rawJson, summary } = exportBackupToJson(appVersion, photo);
  const encoded = await encodeKbk(rawJson, CURRENT_SCHEMA_VERSION, password);
  if (!encoded.ok) return { ok: false, message: encoded.message };
  return { ok: true, bytes: encoded.bytes, summary: { ...summary, sizeBytes: encoded.bytes.length } };
}

export async function restoreBackupFromKbk(
  bytes: Uint8Array,
  password?: string
): Promise<{ success: boolean; message: string; summary?: BackupSummary; needsPassword?: boolean }> {
  const decoded = await decodeKbk(bytes, password);
  if (!decoded.ok) {
    return { success: false, message: decoded.message, needsPassword: decoded.error === 'passwordRequired' };
  }
  const result = restoreBackupFromJson(decoded.json);
  if (result.success) {
    const validation = validateBackupEnvelope(decoded.json);
    const photo = validation.isValid ? validation.envelope.data.photo : undefined;
    if (typeof photo === 'string' && photo !== '') await writePhoto(photo);
  }
  return result;
}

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
  const data = pruneOrphanBackupRows(mergeForRestore(collectBackupData(), envelope.data));
  // Lampiran tidak ada di berkas; bila catatan tidak dicadangkan, lampiran di HP dipertahankan.
  const keepFiles = Array.isArray(envelope.data.included) && !envelope.data.included.includes('notes');
  const db = getDb();

  if (db) {
    let expoDb: any = null;
    try {
      const { openDatabaseSync } = require('expo-sqlite');
      expoDb = openDatabaseSync('app.db');

      expoDb.execSync('PRAGMA foreign_keys = ON;');

      expoDb.execSync('BEGIN IMMEDIATE;');

      if (keepFiles) expoDb.execSync('CREATE TEMP TABLE kept_files AS SELECT * FROM meeting_files;');

      expoDb.execSync(`
        DELETE FROM alarm_queue;
        DELETE FROM event_exceptions;
        DELETE FROM reminders;
        DELETE FROM tasks;
        DELETE FROM meeting_files;
        DELETE FROM meeting_links;
        DELETE FROM meetings;
        DELETE FROM events;
        DELETE FROM courses;
        DELETE FROM semesters;
      `);

      for (const s of data.semesters) {
        upsertSemesterToDb(s);
      }
      for (const c of data.courses) {
        insertCourseToDb(c);
      }
      for (const e of data.events) {
        insertEventToDb(e);
      }
      for (const ex of data.eventExceptions) {
        insertEventExceptionToDb(ex);
      }
      restoreMeetingsToDb(data.meetings ?? [], data.meetingLinks ?? []);
      for (const t of data.tasks) {
        insertTaskToDb(t);
      }
      for (const r of data.reminders) {
        insertReminderToDb(r);
      }

      if (keepFiles) {
        expoDb.execSync(`
          INSERT INTO meeting_files SELECT * FROM kept_files WHERE meeting_id IN (SELECT id FROM meetings);
          DROP TABLE kept_files;
        `);
      }

      expoDb.execSync('COMMIT;');
    } catch (err: any) {
      try {
        if (expoDb) expoDb.execSync('ROLLBACK;');
      } catch {
      }
      return {
        success: false,
        message: i18n.t('driveMsg.restoreDbFailed', { reason: err?.message || i18n.t('driveMsg.systemError') }),
      };
    }
  }

  reconcileAlarmQueue();
  restoreFrameRewards(envelope.data.rewards);
  const patch = profileFromBackup(envelope.data.profile);
  if (Object.keys(patch).length > 0) saveProfile(patch);

  return {
    success: true,
    message: i18n.t('driveMsg.restoreSuccess', { courses: summary.courseCount, events: summary.eventCount, tasks: summary.taskCount }),
    summary,
  };
}
