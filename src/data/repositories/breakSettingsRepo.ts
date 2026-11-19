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
  startMin: 12 * 60, // 12:00 (720 menit)
  endMin: 13 * 60, // 13:00 (780 menit)
  fridaySpecialEnabled: true,
  fridayStartMin: 11 * 60 + 30, // 11:30 (690 menit)
  fridayEndMin: 13 * 60, // 13:00 (780 menit)
};

const BREAK_SETTINGS_KEY = 'app_break_settings_v1';

/**
 * Mengambil preferensi jeda istirahat / ishoma dari storage.
 */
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

/**
 * Menyimpan preferensi jeda istirahat / ishoma ke storage.
 */
export function setBreakSettings(settings: BreakSettings): void {
  appStorage.setString(BREAK_SETTINGS_KEY, JSON.stringify(settings));
}
