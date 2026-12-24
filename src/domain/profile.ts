export type Stage = 'sd' | 'smp' | 'sma' | 'smk' | 'college';

export interface Profile {
  nickname: string;
  stage: Stage;
  /** Nomor semester, atau nomor kelas bila `stage` bukan `college`. */
  semester: number | null;
  fullName: string;
  campus: string;
  major: string;
  studentId: string;
  photoUri: string;
}

export const EMPTY_PROFILE: Profile = {
  nickname: '',
  stage: 'college',
  semester: null,
  fullName: '',
  campus: '',
  major: '',
  studentId: '',
  photoUri: '',
};

/** Urutan baris di layar Data diri (22:6742). */
export const PROFILE_FIELDS = ['nickname', 'semester', 'fullName', 'campus', 'major', 'studentId', 'photo'] as const;
export type ProfileField = (typeof PROFILE_FIELDS)[number];
export type EditableField = Exclude<ProfileField, 'photo'>;

export const MAX_SEMESTER = 14;
export const FIELD_MAX_LENGTH: Record<Exclude<EditableField, 'semester'>, number> = {
  nickname: 20,
  fullName: 60,
  campus: 60,
  major: 60,
  studentId: 20,
};

export function isFilled(profile: Profile, field: ProfileField): boolean {
  if (field === 'photo') return profile.photoUri !== '';
  if (field === 'semester') return profile.semester !== null;
  return profile[field] !== '';
}

export function filledCount(profile: Profile): number {
  return PROFILE_FIELDS.filter((field) => isFilled(profile, field)).length;
}

/** Huruf avatar: huruf pertama nama panggilan, atau nama lengkap bila panggilan kosong. */
export function profileInitial(profile: Profile): string {
  const first = Array.from(profile.nickname || profile.fullName)[0];
  return first ? first.toLocaleUpperCase() : '';
}

/** Nama panggilan wajib; nama lengkap boleh kosong tetapi minimal dua huruf bila diisi. */
export function isValidField(field: Exclude<EditableField, 'semester'>, value: string): boolean {
  const length = Array.from(value.trim()).length;
  if (length > FIELD_MAX_LENGTH[field]) return false;
  if (field === 'nickname') return length >= 1;
  if (field === 'fullName') return length === 0 || length >= 2;
  return true;
}

export function parseProfile(raw: string | undefined): Profile {
  if (!raw) return EMPTY_PROFILE;
  try {
    return { ...EMPTY_PROFILE, ...JSON.parse(raw) };
  } catch {
    return EMPTY_PROFILE;
  }
}
