/**
 * Fungsi validasi murni untuk form dan keamanan lokal.
 * Bebas efek samping sehingga dapat diuji secara terisolasi.
 */

import { normalizeSemesterName } from './sanitizer.ts';

export const SEMESTER_NAME_MAX_LENGTH = 60;

export interface SemesterNameValidationResult {
  isValid: boolean;
  /** Nama yang sudah dinormalisasi, hanya terisi bila valid. */
  name?: string;
  error?: string;
}

/**
 * Validasi nama semester sebelum disimpan.
 * Menerima nama bebas seperti "Semester 5", "Semester Antara 2025/2026",
 * atau "Ganjil 2026/2027"; menolak input kosong, kepanjangan, "Semester"
 * tanpa kualifier, dan nama yang sudah terpakai (case-insensitive).
 */
export function validateSemesterName(
  raw: string,
  existingNames: readonly string[]
): SemesterNameValidationResult {
  const name = normalizeSemesterName(raw);

  if (!name) {
    return { isValid: false, error: 'Nama semester tidak boleh kosong.' };
  }

  if (name.length > SEMESTER_NAME_MAX_LENGTH) {
    return {
      isValid: false,
      error: `Nama semester maksimal ${SEMESTER_NAME_MAX_LENGTH} karakter.`,
    };
  }

  if (/^semester$/i.test(name)) {
    return {
      isValid: false,
      error: 'Lengkapi nama semester, mis. "Semester 5" atau "Semester Antara 2025/2026".',
    };
  }

  const duplicate = existingNames.find(
    (existing) => existing.trim().toLowerCase() === name.toLowerCase()
  );
  if (duplicate) {
    return { isValid: false, error: `Semester "${duplicate}" sudah ada.` };
  }

  return { isValid: true, name };
}

export interface SemesterPeriodValidationResult {
  isValid: boolean;
  error?: string;
}

/**
 * Validasi periode semester ('YYYY-MM-DD'). Kedua tanggal wajib diisi dan
 * tanggal selesai harus setelah tanggal mulai — format ISO terurut secara
 * leksikografis, jadi cukup dibandingkan sebagai string.
 */
export function validateSemesterPeriod(
  startDate: string,
  endDate: string
): SemesterPeriodValidationResult {
  if (!startDate || !endDate) {
    return {
      isValid: false,
      error: 'Tanggal mulai dan tanggal selesai wajib diisi.',
    };
  }

  if (endDate <= startDate) {
    return {
      isValid: false,
      error: 'Tanggal selesai harus setelah tanggal mulai.',
    };
  }

  return { isValid: true };
}

export interface TaskFormState {
  title: string;
  notes: string;
  selectedCourseIndex?: number;
  priority?: number;
  allDay?: boolean;
}

/**
 * Memeriksa apakah form tugas memiliki input yang belum disimpan (dirty state).
 */
export function isTaskFormDirty(form: TaskFormState): boolean {
  if (form.title.trim().length > 0) return true;
  if (form.notes.trim().length > 0) return true;
  if (form.selectedCourseIndex !== undefined && form.selectedCourseIndex !== 0) return true;
  if (form.priority !== undefined && form.priority !== 1) return true;
  if (form.allDay) return true;
  return false;
}

export interface PersonalActivityFormState {
  title: string;
  room?: string;
  notes?: string;
  category?: string;
}

/**
 * Memeriksa apakah form aktivitas pribadi memiliki input yang belum disimpan (dirty state).
 */
export function isPersonalFormDirty(form: PersonalActivityFormState): boolean {
  if (form.title.trim().length > 0) return true;
  if (form.room && form.room.trim().length > 0) return true;
  if (form.notes && form.notes.trim().length > 0) return true;
  return false;
}

export interface PasswordValidationResult {
  isValid: boolean;
  error?: string;
}

/**
 * Validasi kata sandi enkripsi backup Google Drive.
 * Syarat:
 * 1. Minimal 8 karakter
 * 2. Konfirmasi sandi harus persis sama
 */
export function validatePassword(
  password: string,
  confirmPassword: string
): PasswordValidationResult {
  if (!password && !confirmPassword) {
    return { isValid: false };
  }
  if (password.length < 8) {
    return {
      isValid: false,
      error: 'Kata sandi minimal 8 karakter',
    };
  }
  if (password !== confirmPassword) {
    return {
      isValid: false,
      error: 'Konfirmasi kata sandi tidak cocok',
    };
  }
  return { isValid: true };
}
