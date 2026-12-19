import i18n from '../i18n/index.ts';
import type { AlarmDraft } from '../domain/types.ts';
import {
  CUSTOM_SOUND_MAX_BYTES,
  CUSTOM_SOUND_MAX_SECONDS,
  normalizeCustomSoundPick,
  type AlarmSoundChoice,
  type CustomSoundPick,
} from '../domain/alarmSound.ts';
import { SNOOZE_MINUTES } from '../domain/alarmOsSync.ts';

interface KawalAlarmNative {
  schedule(
    id: string,
    fireAt: number,
    title: string,
    body: string,
    deepLink: string,
    stopLabel: string,
    snoozeLabel: string,
    openLabel: string
  ): Promise<boolean>;
  setAlarmSound(source: string, value: string): Promise<boolean>;
  pickSystemRingtone(currentUri: string): Promise<{ uri: string; title: string } | null>;
  getRingtoneTitle(uri: string): Promise<string | null>;
  pickCustomSound(maxBytes: number, maxSeconds: number): Promise<unknown>;
  previewSound(source: string, value: string): Promise<boolean>;
  stopPreviewSound(): Promise<boolean>;
  previewAlarm(
    source: string,
    value: string,
    title: string,
    body: string,
    stopLabel: string,
    snoozeLabel: string,
    previewLabel: string
  ): Promise<boolean>;
  cancel(id: string): Promise<boolean>;
  listIds(): Promise<string[]>;
  canUseFullScreenIntent(): Promise<boolean>;
  openFullScreenIntentSettings(): void;
}

/**
 * react-native dimuat lazy agar test Node (tanpa runtime RN) tidak gagal saat
 * mengimpor file ini; di sana modul native dianggap tidak ada.
 */
function getNative(): KawalAlarmNative | undefined {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { NativeModules, Platform } = require('react-native');
    if (Platform.OS !== 'android') return undefined;
    return NativeModules.KawalAlarm as KawalAlarmNative | undefined;
  } catch {
    return undefined;
  }
}

/** True bila build ini memuat modul alarm native (alarm sungguhan dengan layar penuh). */
export function isNativeAlarmAvailable(): boolean {
  return getNative() !== undefined;
}

/** Jadwalkan alarm sungguhan; false bila modul tidak ada atau gagal. */
export async function scheduleNativeAlarm(id: string, d: AlarmDraft): Promise<boolean> {
  const native = getNative();
  if (!native) return false;
  try {
    return await native.schedule(
      id,
      d.fireAt,
      d.title,
      d.body ?? '',
      d.deepLink ?? '',
      i18n.t('notif.alarmStop'),
      i18n.t('notif.actionSnoozeAlarm', { min: SNOOZE_MINUTES }),
      i18n.t('notif.actionOpenSchedule')
    );
  } catch {
    return false;
  }
}

/** Kirim pilihan suara alarm ke sisi native (dibaca saat alarm berbunyi, juga saat app tertutup). */
export async function syncNativeAlarmSound(choice: AlarmSoundChoice): Promise<boolean> {
  try {
    return (await getNative()?.setAlarmSound(choice.source, choice.value)) ?? false;
  } catch {
    return false;
  }
}

/** Buka pemilih nada dering bawaan HP. null bila dibatalkan atau tidak tersedia. */
export async function pickSystemRingtone(currentUri = ''): Promise<{ uri: string; title: string } | null> {
  try {
    return (await getNative()?.pickSystemRingtone(currentUri)) ?? null;
  } catch {
    return null;
  }
}

/**
 * Pilih berkas suara sendiri. Native menyalin ke folder app dan memeriksa ukuran, durasi,
 * dan keterbacaan, jadi hasil 'ok' dijamin bisa diputar.
 */
export async function pickCustomSound(): Promise<CustomSoundPick> {
  try {
    const native = getNative();
    if (!native) return { status: 'unreadable' };
    return normalizeCustomSoundPick(await native.pickCustomSound(CUSTOM_SOUND_MAX_BYTES, CUSTOM_SOUND_MAX_SECONDS));
  } catch {
    return { status: 'unreadable' };
  }
}

/** Putar contoh suara singkat untuk sebuah pilihan; berhenti sendiri (sekitar 5 detik). */
export async function previewNativeSound(choice: AlarmSoundChoice): Promise<boolean> {
  try {
    return (await getNative()?.previewSound(choice.source, choice.value)) ?? false;
  } catch {
    return false;
  }
}

export async function stopNativeSoundPreview(): Promise<void> {
  try {
    await getNative()?.stopPreviewSound();
  } catch {
    // tidak ada yang diputar
  }
}

/** Nama nada dering untuk ditampilkan (null bila tidak terbaca). */
export async function getRingtoneTitle(uri: string): Promise<string | null> {
  try {
    return (await getNative()?.getRingtoneTitle(uri)) ?? null;
  } catch {
    return null;
  }
}

/**
 * Tampilkan contoh layar alarm penuh dengan suara pilihan (tanpa menjadwalkan alarm).
 * `choice` boleh pilihan yang belum disimpan, supaya pengguna bisa mendengar sebelum memilih.
 */
export async function previewNativeAlarm(choice: AlarmSoundChoice): Promise<boolean> {
  try {
    return (
      (await getNative()?.previewAlarm(
        choice.source,
        choice.value,
        i18n.t('notif.previewTitle'),
        i18n.t('notif.previewBody'),
        i18n.t('notif.alarmStop'),
        i18n.t('notif.actionSnoozeAlarm', { min: SNOOZE_MINUTES }),
        i18n.t('notif.previewBadge')
      )) ?? false
    );
  } catch {
    return false;
  }
}

export async function cancelNativeAlarm(id: string): Promise<void> {
  try {
    await getNative()?.cancel(id);
  } catch {
    // sudah tidak ada
  }
}

export async function listNativeAlarmIds(): Promise<string[]> {
  try {
    return (await getNative()?.listIds()) ?? [];
  } catch {
    return [];
  }
}

/** Android 14+: izin tampil layar penuh di atas layar kunci. Selalu true di versi lain. */
export async function canShowFullScreenAlarm(): Promise<boolean> {
  try {
    return (await getNative()?.canUseFullScreenIntent()) ?? true;
  } catch {
    return true;
  }
}

export function openFullScreenAlarmSettings(): void {
  getNative()?.openFullScreenIntentSettings();
}
