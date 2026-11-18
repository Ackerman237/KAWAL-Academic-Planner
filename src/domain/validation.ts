/**
 * Fungsi validasi murni untuk form dan keamanan lokal.
 * Bebas efek samping sehingga dapat diuji secara terisolasi.
 */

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
