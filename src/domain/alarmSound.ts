export type AlarmSoundSource = 'system' | 'kawal' | 'ringtone' | 'custom';

export type KawalAlarmSoundId =
  | 'dering-santai'
  | 'lonceng-organ'
  | 'melodi-kecil'
  | 'mars-pagi'
  | 'alam-mimpi';

export const KAWAL_ALARM_SOUND_IDS: KawalAlarmSoundId[] = [
  'dering-santai',
  'lonceng-organ',
  'melodi-kecil',
  'mars-pagi',
  'alam-mimpi',
];

export const DEFAULT_KAWAL_ALARM_SOUND: KawalAlarmSoundId = 'dering-santai';

export const CUSTOM_SOUND_MAX_BYTES = 2 * 1024 * 1024;
export const CUSTOM_SOUND_MAX_SECONDS = 30;

export interface AlarmSoundChoice {
  source: AlarmSoundSource;
  value: string;
  label?: string;
}

export const SYSTEM_ALARM_SOUND: AlarmSoundChoice = { source: 'system', value: '' };

/** Dipakai bila pengguna belum pernah memilih nada. */
export const DEFAULT_ALARM_SOUND: AlarmSoundChoice = { source: 'kawal', value: DEFAULT_KAWAL_ALARM_SOUND };

export function isKawalAlarmSoundId(value: unknown): value is KawalAlarmSoundId {
  return KAWAL_ALARM_SOUND_IDS.includes(value as KawalAlarmSoundId);
}

export function normalizeAlarmSound(raw: unknown): AlarmSoundChoice {
  if (typeof raw !== 'object' || raw === null) return DEFAULT_ALARM_SOUND;
  const { source, value, label } = raw as { source?: unknown; value?: unknown; label?: unknown };
  if (source === 'system') return SYSTEM_ALARM_SOUND;
  if (source === 'kawal') {
    // Nada bawaan versi lama yang sudah diganti tetap jatuh ke nada KAWAL, bukan nada HP.
    return { source, value: isKawalAlarmSoundId(value) ? value : DEFAULT_KAWAL_ALARM_SOUND };
  }
  if (source === 'ringtone' || source === 'custom') {
    if (typeof value !== 'string' || value.length === 0) return DEFAULT_ALARM_SOUND;
    return typeof label === 'string' && label.length > 0 ? { source, value, label } : { source, value };
  }
  return DEFAULT_ALARM_SOUND;
}

/** Contoh nada yang sedang dibuka di layar Nada alarm. */
export interface SoundPreview {
  choice: AlarmSoundChoice;
  paused: boolean;
}

/** Yang terjadi saat tombol putar sebuah nada diketuk. */
export function soundPreviewAction(current: SoundPreview | null, tapped: AlarmSoundChoice): 'play' | 'pause' | 'resume' {
  if (!current || !isSameAlarmSound(current.choice, tapped)) return 'play';
  return current.paused ? 'resume' : 'pause';
}

export function isSameAlarmSound(a: AlarmSoundChoice, b: AlarmSoundChoice): boolean {
  return a.source === b.source && a.value === b.value;
}

export type CustomSoundStatus = 'ok' | 'cancelled' | 'too_large' | 'too_long' | 'unreadable';

export interface CustomSoundPick {
  status: CustomSoundStatus;
  uri?: string;
  title?: string;
}

const CUSTOM_STATUSES: CustomSoundStatus[] = ['ok', 'cancelled', 'too_large', 'too_long', 'unreadable'];

export function normalizeCustomSoundPick(raw: unknown): CustomSoundPick {
  if (typeof raw !== 'object' || raw === null) return { status: 'cancelled' };
  const { status, uri, title } = raw as { status?: unknown; uri?: unknown; title?: unknown };
  if (!CUSTOM_STATUSES.includes(status as CustomSoundStatus)) return { status: 'unreadable' };
  if (status === 'ok') {
    if (typeof uri !== 'string' || uri.length === 0) return { status: 'unreadable' };
    return { status: 'ok', uri, title: typeof title === 'string' ? title : '' };
  }
  return { status: status as CustomSoundStatus };
}

export function customSoundErrorKey(status: CustomSoundStatus): string | null {
  switch (status) {
    case 'too_large':
      return 'notif.customTooLarge';
    case 'too_long':
      return 'notif.customTooLong';
    case 'unreadable':
      return 'notif.customUnreadable';
    default:
      return null;
  }
}

export function isCustomSoundSizeOk(bytes: number): boolean {
  return Number.isFinite(bytes) && bytes > 0 && bytes <= CUSTOM_SOUND_MAX_BYTES;
}
