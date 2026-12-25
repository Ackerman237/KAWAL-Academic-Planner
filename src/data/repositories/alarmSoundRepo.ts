import { DEFAULT_ALARM_SOUND, normalizeAlarmSound, type AlarmSoundChoice } from '../../domain/alarmSound.ts';
import { appStorage } from '../storage/appStorage.ts';

const ALARM_SOUND_KEY = 'alarm_sound_v1';

export function getAlarmSoundPreference(): AlarmSoundChoice {
  const raw = appStorage.getString(ALARM_SOUND_KEY);
  if (!raw) return DEFAULT_ALARM_SOUND;
  try {
    return normalizeAlarmSound(JSON.parse(raw));
  } catch {
    return DEFAULT_ALARM_SOUND;
  }
}

export function setAlarmSoundPreference(choice: AlarmSoundChoice): void {
  appStorage.setString(ALARM_SOUND_KEY, JSON.stringify(normalizeAlarmSound(choice)));
}
