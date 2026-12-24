import type {
  Course,
  Event,
  EventException,
  Meeting,
  MeetingLink,
  Reminder,
  Semester,
  Task,
} from './types.ts';
import type { FrameRewards } from './avatarFrame.ts';
import type { BackupSection } from './backupSelection.ts';
import type { Profile } from './profile.ts';
import { formatDateIndoMedium, localTodayStr } from './time.ts';
import { BRAND } from '../config/brand.ts';
import i18n from '../i18n/index.ts';

export const CURRENT_SCHEMA_VERSION = 1;
export const CURRENT_BACKUP_FORMAT = 1;
export const MAX_BACKUP_BYTES = 25 * 1024 * 1024;

export interface BackupData {
  semesters: Semester[];
  courses: Course[];
  events: Event[];
  eventExceptions: EventException[];
  tasks: Task[];
  reminders: Reminder[];
  /** Tidak ada di cadangan lama. File lampiran sengaja tidak ikut. */
  meetings?: Meeting[];
  meetingLinks?: MeetingLink[];
  /** Bingkai foto dan hitungan harian; tidak ada di cadangan lama. */
  rewards?: FrameRewards;
  /** Nama panggilan dan jenjang selalu ada; isian lain bila "data diri" dipilih. */
  profile?: Partial<Profile>;
  /** Foto profil (JPEG, base64). */
  photo?: string;
  /** Bagian yang dipilih saat mencadangkan; tidak ada di cadangan lama. */
  included?: BackupSection[];
  prefs: Record<string, unknown>;
}

export interface BackupEnvelope {
  magic: string;
  format: number;
  schemaVersion: number;
  appVersion: string;
  createdAt: number;
  encrypted: boolean;
  data: BackupData;
}

export interface BackupSummary {
  semesterCount: number;
  courseCount: number;
  eventCount: number;
  taskCount: number;
  reminderCount: number;
  createdAt: number;
  sizeBytes: number;
}

export type ValidateBackupResult =
  | { isValid: true; envelope: BackupEnvelope; summary: BackupSummary }
  | { isValid: false; error: string };

export function pruneOrphanBackupRows(data: BackupData): BackupData {
  const eventIds = new Set(data.events.map((e) => e.id));
  const taskIds = new Set(data.tasks.map((t) => t.id));
  const courseIds = new Set(data.courses.map((c) => c.id));
  const meetings = (data.meetings ?? [])
    .filter((m) => courseIds.has(m.courseId))
    .map((m) => (m.eventId && !eventIds.has(m.eventId) ? { ...m, eventId: undefined } : m));
  const meetingIds = new Set(meetings.map((m) => m.id));

  return {
    ...data,
    meetings,
    meetingLinks: (data.meetingLinks ?? []).filter((link) => meetingIds.has(link.meetingId)),
    // Mata kuliah atau pertemuan yang tidak ikut: tautannya dilepas, barisnya tetap ada.
    events: data.events.map((e) => (e.courseId && !courseIds.has(e.courseId) ? { ...e, courseId: undefined } : e)),
    tasks: data.tasks.map((t) => ({
      ...t,
      courseId: t.courseId && !courseIds.has(t.courseId) ? undefined : t.courseId,
      meetingId: t.meetingId && !meetingIds.has(t.meetingId) ? undefined : t.meetingId,
    })),
    eventExceptions: data.eventExceptions.filter((x) => eventIds.has(x.eventId)),
    reminders: data.reminders.filter(
      (r) =>
        (!r.eventId || eventIds.has(r.eventId)) &&
        (!r.taskId || taskIds.has(r.taskId))
    ),
  };
}

/** Nama berkas cadangan (ke berkas maupun Drive), memakai jam HP. Tanpa spasi supaya aman dibagikan. */
export function backupFileName(now: number = Date.now()): string {
  const at = new Date(now);
  const p = (n: number) => String(n).padStart(2, '0');
  const date = formatDateIndoMedium(localTodayStr(now)).replaceAll(' ', '-');
  return `${BRAND.appName}_Cadangan_${date}_${p(at.getHours())}.${p(at.getMinutes())}${BRAND.backupExtension}`;
}

export function createBackupEnvelope(
  data: BackupData,
  appVersion: string = '0.1.0',
  encrypted: boolean = false
): BackupEnvelope {
  return {
    magic: BRAND.backupMagicHeader,
    format: CURRENT_BACKUP_FORMAT,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    appVersion,
    createdAt: Date.now(),
    encrypted,
    data,
  };
}

export function validateBackupEnvelope(rawContent: string): ValidateBackupResult {
  const sizeBytes = new TextEncoder().encode(rawContent).length;

  if (sizeBytes > MAX_BACKUP_BYTES) {
    return {
      isValid: false,
      error: i18n.t('validation.backupTooBig', { size: (sizeBytes / (1024 * 1024)).toFixed(1) }),
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawContent);
  } catch {
    return { isValid: false, error: i18n.t('validation.backupCorrupt') };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { isValid: false, error: i18n.t('validation.backupEnvelope') };
  }

  const envelope = parsed as Partial<BackupEnvelope>;

  if (envelope.magic !== BRAND.backupMagicHeader) {
    return {
      isValid: false,
      error: i18n.t('validation.backupHeader', { header: BRAND.backupMagicHeader }),
    };
  }

  if (typeof envelope.schemaVersion !== 'number') {
    return { isValid: false, error: i18n.t('validation.backupSchema') };
  }

  if (envelope.schemaVersion > CURRENT_SCHEMA_VERSION) {
    return {
      isValid: false,
      error: i18n.t('validation.backupNewer', { version: envelope.schemaVersion }),
    };
  }

  const data = envelope.data;
  if (!data || typeof data !== 'object') {
    return { isValid: false, error: i18n.t('validation.backupEmpty') };
  }

  if (
    !Array.isArray(data.semesters) ||
    !Array.isArray(data.courses) ||
    !Array.isArray(data.events) ||
    !Array.isArray(data.eventExceptions) ||
    !Array.isArray(data.tasks) ||
    !Array.isArray(data.reminders) ||
    !Array.isArray(data.meetings ?? []) ||
    !Array.isArray(data.meetingLinks ?? [])
  ) {
    return { isValid: false, error: i18n.t('validation.backupTables') };
  }

  const validEnvelope = envelope as BackupEnvelope;
  const summary: BackupSummary = {
    semesterCount: data.semesters.length,
    courseCount: data.courses.length,
    eventCount: data.events.length,
    taskCount: data.tasks.length,
    reminderCount: Array.isArray(data.reminders) ? data.reminders.length : 0,
    createdAt: validEnvelope.createdAt || Date.now(),
    sizeBytes,
  };

  return { isValid: true, envelope: validEnvelope, summary };
}
