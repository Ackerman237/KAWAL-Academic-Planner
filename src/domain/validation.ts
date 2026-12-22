import { normalizeSemesterName } from './sanitizer.ts';
import i18n from '../i18n/index.ts';

export const SEMESTER_NAME_MAX_LENGTH = 60;

export interface SemesterNameValidationResult {
  isValid: boolean;
  name?: string;
  error?: string;
}

export function validateSemesterName(
  raw: string,
  existingNames: readonly string[]
): SemesterNameValidationResult {
  const name = normalizeSemesterName(raw);

  if (!name) {
    return { isValid: false, error: i18n.t('validation.semNameEmpty') };
  }

  if (name.length > SEMESTER_NAME_MAX_LENGTH) {
    return {
      isValid: false,
      error: i18n.t('validation.semNameMax', { max: SEMESTER_NAME_MAX_LENGTH }),
    };
  }

  if (/^semester$/i.test(name)) {
    return {
      isValid: false,
      error: i18n.t('validation.semNameIncomplete'),
    };
  }

  const duplicate = existingNames.find(
    (existing) => existing.trim().toLowerCase() === name.toLowerCase()
  );
  if (duplicate) {
    return { isValid: false, error: i18n.t('validation.semDuplicate', { name: duplicate }) };
  }

  return { isValid: true, name };
}

export interface SemesterPeriodValidationResult {
  isValid: boolean;
  error?: string;
}

export function validateSemesterPeriod(
  startDate: string,
  endDate: string
): SemesterPeriodValidationResult {
  if (!startDate || !endDate) {
    return {
      isValid: false,
      error: i18n.t('validation.datesRequired'),
    };
  }

  if (endDate <= startDate) {
    return {
      isValid: false,
      error: i18n.t('validation.endAfterStart'),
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
      error: i18n.t('validation.passMin'),
    };
  }
  if (password !== confirmPassword) {
    return {
      isValid: false,
      error: i18n.t('validation.passMismatch'),
    };
  }
  return { isValid: true };
}
