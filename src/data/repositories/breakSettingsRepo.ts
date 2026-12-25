import { appStorage } from '../storage/appStorage.ts';

export interface BreakSettings {
  enabled: boolean;
  label: string;
  startMin: number;
  endMin: number;
  fridaySpecialEnabled: boolean;
  fridayStartMin: number;
  fridayEndMin: number;
}

export const DEFAULT_BREAK_SETTINGS: BreakSettings = {
  enabled: true,
  label: 'Jeda Istirahat Siang',
  startMin: 12 * 60,
  endMin: 13 * 60,
  fridaySpecialEnabled: true,
  fridayStartMin: 11 * 60 + 30,
  fridayEndMin: 13 * 60,
};

const BREAK_SETTINGS_KEY = 'app_break_settings_v1';

export function getBreakSettings(): BreakSettings {
  const raw = appStorage.getString(BREAK_SETTINGS_KEY);
  if (!raw) return DEFAULT_BREAK_SETTINGS;
  try {
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_BREAK_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_BREAK_SETTINGS;
  }
}

export function setBreakSettings(settings: BreakSettings): void {
  appStorage.setString(BREAK_SETTINGS_KEY, JSON.stringify(settings));
}
