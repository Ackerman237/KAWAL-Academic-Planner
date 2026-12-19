/** Sumber suara alarm: nada alarm bawaan HP, paket KAWAL, nada pilihan dari HP, atau berkas milik pengguna. */
export type AlarmSoundSource = 'system' | 'kawal' | 'ringtone' | 'custom';

export type KawalAlarmSoundId =
  | 'bel-kampus'
  | 'kentongan'
  | 'marimba-pagi'
  | 'pulse-8bit'
  | 'gong-tegas'
  | 'mekanik';

export const KAWAL_ALARM_SOUND_IDS: KawalAlarmSoundId[] = [
  'bel-kampus',
  'kentongan',
  'marimba-pagi',
  'pulse-8bit',
  'gong-tegas',
  'mekanik',
];

export const DEFAULT_KAWAL_ALARM_SOUND: KawalAlarmSoundId = 'bel-kampus';

/** Batas berkas suara milik pengguna. */
export const CUSTOM_SOUND_MAX_BYTES = 2 * 1024 * 1024;
export const CUSTOM_SOUND_MAX_SECONDS = 30;

/**
 * Pilihan suara alarm.
 * - system: nada alarm bawaan HP (tanpa value)
 * - kawal: value = id paket KAWAL
 * - ringtone: value = URI nada dering yang dipilih dari picker sistem
 * - custom: value = URI berkas yang sudah disalin ke folder aplikasi
 */
export interface AlarmSoundChoice {
  source: AlarmSoundSource;
  value: string;
  /** Nama untuk ditampilkan (judul nada dering / nama berkas); hanya untuk ringtone dan custom. */
  label?: string;
}

export const DEFAULT_ALARM_SOUND: AlarmSoundChoice = { source: 'system', value: '' };

export function isKawalAlarmSoundId(value: unknown): value is KawalAlarmSoundId {
  return KAWAL_ALARM_SOUND_IDS.includes(value as KawalAlarmSoundId);
}

/** Memvalidasi data mentah; apa pun yang tidak valid jatuh ke nada alarm bawaan HP. */
export function normalizeAlarmSound(raw: unknown): AlarmSoundChoice {
  if (typeof raw !== 'object' || raw === null) return DEFAULT_ALARM_SOUND;
  const { source, value, label } = raw as { source?: unknown; value?: unknown; label?: unknown };
  if (source === 'system') return DEFAULT_ALARM_SOUND;
  if (source === 'kawal') {
    return isKawalAlarmSoundId(value) ? { source, value } : DEFAULT_ALARM_SOUND;
  }
  if (source === 'ringtone' || source === 'custom') {
    if (typeof value !== 'string' || value.length === 0) return DEFAULT_ALARM_SOUND;
    return typeof label === 'string' && label.length > 0 ? { source, value, label } : { source, value };
  }
  return DEFAULT_ALARM_SOUND;
}

/** Dua pilihan dianggap sama bila sumber dan nilainya sama (label hanya tampilan). */
export function isSameAlarmSound(a: AlarmSoundChoice, b: AlarmSoundChoice): boolean {
  return a.source === b.source && a.value === b.value;
}

/** Hasil memilih berkas suara sendiri; semua selain 'ok' dan 'cancelled' adalah penolakan. */
export type CustomSoundStatus = 'ok' | 'cancelled' | 'too_large' | 'too_long' | 'unreadable';

export interface CustomSoundPick {
  status: CustomSoundStatus;
  uri?: string;
  title?: string;
}

const CUSTOM_STATUSES: CustomSoundStatus[] = ['ok', 'cancelled', 'too_large', 'too_long', 'unreadable'];

/** Memvalidasi hasil mentah dari native; apa pun yang aneh dianggap berkas tidak terbaca. */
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

/** Kunci teks galat untuk penolakan; null bila tidak perlu pesan (berhasil atau dibatalkan). */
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

/** Berkas custom layak dipakai bila ukurannya dalam batas. Durasi dicek terpisah oleh pemutar. */
export function isCustomSoundSizeOk(bytes: number): boolean {
  return Number.isFinite(bytes) && bytes > 0 && bytes <= CUSTOM_SOUND_MAX_BYTES;
}
