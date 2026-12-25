import i18n from '../i18n/index.ts';
import type { AlarmDraft } from '../domain/types.ts';
import {
  CUSTOM_SOUND_MAX_BYTES,
  CUSTOM_SOUND_MAX_SECONDS,
  normalizeCustomSoundPick,
  type AlarmSoundChoice,
  type CustomSoundPick,
} from '../domain/alarmSound.ts';
import type { DeviceVolumes, VolumeStream } from '../domain/volume.ts';
import { alarmDateLabel, alarmTexts, type AlarmTexts } from './alarmText.ts';

interface KawalAlarmNative {
  schedule(id: string, fireAt: number, content: AlarmTexts): Promise<boolean>;
  setFullScreenEnabled(enabled: boolean): Promise<boolean>;
  isFullScreenEnabled(): Promise<boolean>;
  setAlarmSound(source: string, value: string): Promise<boolean>;
  pickSystemRingtone(currentUri: string): Promise<{ uri: string; title: string } | null>;
  getRingtoneTitle(uri: string): Promise<string | null>;
  pickCustomSound(maxBytes: number, maxSeconds: number): Promise<unknown>;
  previewSound(source: string, value: string): Promise<boolean>;
  setAlarmFonts(title: string, medium: string, semibold: string, minSize: number): Promise<boolean>;
  pausePreviewSound(): Promise<boolean>;
  resumePreviewSound(): Promise<boolean>;
  stopPreviewSound(): Promise<boolean>;
  getVolumes(): Promise<DeviceVolumes>;
  setVolume(stream: VolumeStream, value: number): Promise<DeviceVolumes>;
  previewAlarm(source: string, value: string, content: AlarmTexts): Promise<boolean>;
  cancel(id: string): Promise<boolean>;
  listIds(): Promise<string[]>;
  canUseFullScreenIntent(): Promise<boolean>;
  openFullScreenIntentSettings(): void;
}

function getNative(): KawalAlarmNative | undefined {
  try {
    const { NativeModules, Platform } = require('react-native');
    if (Platform.OS !== 'android') return undefined;
    return NativeModules.KawalAlarm as KawalAlarmNative | undefined;
  } catch {
    return undefined;
  }
}

export function isNativeAlarmAvailable(): boolean {
  return getNative() !== undefined;
}

export async function scheduleNativeAlarm(id: string, d: AlarmDraft): Promise<boolean> {
  const native = getNative();
  if (!native) return false;
  try {
    return await native.schedule(id, d.fireAt, alarmTexts(d));
  } catch {
    return false;
  }
}

export async function syncNativeAlarmSound(choice: AlarmSoundChoice): Promise<boolean> {
  try {
    return (await getNative()?.setAlarmSound(choice.source, choice.value)) ?? false;
  } catch {
    return false;
  }
}

/** Berkas font layar alarm; string kosong berarti font bawaan. */
export async function syncNativeAlarmFonts(
  title: string,
  medium: string,
  semibold: string,
  minSize: number,
): Promise<boolean> {
  try {
    return (await getNative()?.setAlarmFonts(title, medium, semibold, minSize)) ?? false;
  } catch {
    return false;
  }
}

export async function pickSystemRingtone(currentUri = ''): Promise<{ uri: string; title: string } | null> {
  try {
    return (await getNative()?.pickSystemRingtone(currentUri)) ?? null;
  } catch {
    return null;
  }
}

export async function pickCustomSound(): Promise<CustomSoundPick> {
  try {
    const native = getNative();
    if (!native) return { status: 'unreadable' };
    return normalizeCustomSoundPick(await native.pickCustomSound(CUSTOM_SOUND_MAX_BYTES, CUSTOM_SOUND_MAX_SECONDS));
  } catch {
    return { status: 'unreadable' };
  }
}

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
  }
}

export async function pauseNativeSoundPreview(): Promise<boolean> {
  try {
    return (await getNative()?.pausePreviewSound()) ?? false;
  } catch {
    return false;
  }
}

/** Melanjutkan dari tempat jedanya. */
export async function resumeNativeSoundPreview(): Promise<boolean> {
  try {
    return (await getNative()?.resumePreviewSound()) ?? false;
  } catch {
    return false;
  }
}

/** Dipanggil saat contoh nada selesai diputar penuh. */
export function onNativeSoundPreviewEnded(listener: (sound: { source: string; value: string }) => void): () => void {
  const { DeviceEventEmitter } = require('react-native');
  const subscription = DeviceEventEmitter.addListener('KawalAlarmSoundEnded', listener);
  return () => subscription.remove();
}

export async function getDeviceVolumes(): Promise<DeviceVolumes | null> {
  try {
    return (await getNative()?.getVolumes()) ?? null;
  } catch {
    return null;
  }
}

/** Mengembalikan volume yang benar-benar berlaku sesudahnya. */
export async function setDeviceVolume(stream: VolumeStream, value: number): Promise<DeviceVolumes | null> {
  try {
    return (await getNative()?.setVolume(stream, value)) ?? null;
  } catch {
    return null;
  }
}

export async function getRingtoneTitle(uri: string): Promise<string | null> {
  try {
    return (await getNative()?.getRingtoneTitle(uri)) ?? null;
  } catch {
    return null;
  }
}

/** Contoh isi layar alarm (24:9648) untuk pratinjau. */
function previewTexts(): AlarmTexts {
  const now = Date.now();
  return {
    ...alarmTexts({
      reminderId: 'preview',
      occurrenceKey: 'preview',
      fireAt: now,
      channel: 'ALARM',
      title: i18n.t('notif.previewTitle'),
      targetType: 'EVENT',
    }),
    body: i18n.t('notif.previewBody'),
    chip: i18n.t('notif.alarm.startChip', {
      time: '08:00',
      lead: i18n.t('notif.alarm.lead.minutes', { count: 30 }),
    }),
    kindLabel: i18n.t('notif.previewBadge'),
    dateLabel: alarmDateLabel(now),
  };
}

export async function previewNativeAlarm(choice: AlarmSoundChoice): Promise<boolean> {
  try {
    return (
      (await getNative()?.previewAlarm(choice.source, choice.value, previewTexts())) ?? false
    );
  } catch {
    return false;
  }
}

export async function cancelNativeAlarm(id: string): Promise<void> {
  try {
    await getNative()?.cancel(id);
  } catch {
  }
}

export async function listNativeAlarmIds(): Promise<string[]> {
  try {
    return (await getNative()?.listIds()) ?? [];
  } catch {
    return [];
  }
}

export async function setFullScreenAlarm(enabled: boolean): Promise<void> {
  try {
    await getNative()?.setFullScreenEnabled(enabled);
  } catch {
  }
}

export async function isFullScreenAlarmEnabled(): Promise<boolean> {
  try {
    return (await getNative()?.isFullScreenEnabled()) ?? true;
  } catch {
    return true;
  }
}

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
