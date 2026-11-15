import type { ThemePreference } from '../../domain/theme.ts';

let currentThemePref: ThemePreference = 'LIGHT';

/**
 * Mengambil preferensi tema pengguna saat ini (default: 'LIGHT').
 */
export function getThemePreference(): ThemePreference {
  return currentThemePref;
}

/**
 * Menyimpan preferensi tema pengguna.
 */
export function setThemePreference(preference: ThemePreference): void {
  currentThemePref = preference;
}
