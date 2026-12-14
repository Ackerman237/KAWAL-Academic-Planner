import type {
  Course,
  Event,
  EventException,
  Reminder,
  Semester,
  Task,
} from './types.ts';
import { BRAND } from '../config/brand.ts';

export const CURRENT_SCHEMA_VERSION = 1;
export const CURRENT_BACKUP_FORMAT = 1;
export const MAX_BACKUP_BYTES = 25 * 1024 * 1024; // 25 MB (Master Plan §9.1)

export interface BackupData {
  semesters: Semester[];
  courses: Course[];
  events: Event[];
  eventExceptions: EventException[];
  tasks: Task[];
  reminders: Reminder[];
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

/**
 * Membuang baris yatim dari data cadangan agar restore tidak melanggar foreign key:
 * - pengecualian jadwal yang event induknya tidak ikut diekspor (mis. event soft-deleted)
 * - pengingat EVENT/TASK yang targetnya tidak ikut diekspor
 * Pengingat tanpa target (STANDALONE / diagnostik) tetap dipertahankan.
 */
export function pruneOrphanBackupRows(data: BackupData): BackupData {
  const eventIds = new Set(data.events.map((e) => e.id));
  const taskIds = new Set(data.tasks.map((t) => t.id));

  return {
    ...data,
    eventExceptions: data.eventExceptions.filter((x) => eventIds.has(x.eventId)),
    reminders: data.reminders.filter(
      (r) =>
        (!r.eventId || eventIds.has(r.eventId)) &&
        (!r.taskId || taskIds.has(r.taskId))
    ),
  };
}

/**
 * Membuat objek amplop (envelope) cadangan ber-versi murni.
 */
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

/**
 * Validasi keabsahan data cadangan (Master Plan §9.3):
 * 1. Periksa batas ukuran maksimal (25 MB).
 * 2. Periksa validitas format JSON.
 * 3. Periksa header magic.
 * 4. Periksa schemaVersion (tolak bila schemaVersion berkas lebih baru dari aplikasi).
 * 5. Pastikan koleksi data esensial berupa array.
 */
export function validateBackupEnvelope(rawContent: string): ValidateBackupResult {
  const sizeBytes = new TextEncoder().encode(rawContent).length;

  if (sizeBytes > MAX_BACKUP_BYTES) {
    return {
      isValid: false,
      error: `Ukuran berkas (${(sizeBytes / (1024 * 1024)).toFixed(1)} MB) melebihi batas maksimal 25 MB.`,
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawContent);
  } catch {
    return { isValid: false, error: 'Format berkas cadangan rusak atau bukan JSON yang valid.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { isValid: false, error: 'Format amplop cadangan tidak valid.' };
  }

  const envelope = parsed as Partial<BackupEnvelope>;

  if (envelope.magic !== BRAND.backupMagicHeader) {
    return {
      isValid: false,
      error: `Header berkas tidak dikenali (diharapkan ${BRAND.backupMagicHeader}).`,
    };
  }

  if (typeof envelope.schemaVersion !== 'number') {
    return { isValid: false, error: 'Versi skema (schemaVersion) cadangan tidak valid.' };
  }

  if (envelope.schemaVersion > CURRENT_SCHEMA_VERSION) {
    return {
      isValid: false,
      error: `Berkas dibuat dengan versi aplikasi yang lebih baru (skema v${envelope.schemaVersion}). Harap perbarui aplikasi terlebih dahulu.`,
    };
  }

  const data = envelope.data;
  if (!data || typeof data !== 'object') {
    return { isValid: false, error: 'Bagian data di dalam amplop cadangan kosong.' };
  }

  if (
    !Array.isArray(data.semesters) ||
    !Array.isArray(data.courses) ||
    !Array.isArray(data.events) ||
    !Array.isArray(data.eventExceptions) ||
    !Array.isArray(data.tasks) ||
    !Array.isArray(data.reminders)
  ) {
    return { isValid: false, error: 'Struktur tabel data akademik di dalam cadangan tidak lengkap.' };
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
