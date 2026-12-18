import type { ThemePreference } from '../../domain/theme.ts';
import { appStorage } from '../storage/appStorage.ts';
import { THEME_PREF_KEY } from '../../theme/scheme.ts';
const VALID: ThemePreference[] = ['LIGHT', 'DARK', 'SYSTEM'];

/**
 * Mengambil preferensi tema pengguna yang tersimpan (default: 'LIGHT').
 */
export function getThemePreference(): ThemePreference {
  const raw = appStorage.getString(THEME_PREF_KEY);
  return VALID.includes(raw as ThemePreference) ? (raw as ThemePreference) : 'LIGHT';
}

/**
 * Menyimpan preferensi tema pengguna.
 */
export function setThemePreference(preference: ThemePreference): void {
  appStorage.setString(THEME_PREF_KEY, preference);
}
