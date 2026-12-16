import { appStorage } from '../data/storage/appStorage.ts';

/** Kunci penyimpanan preferensi tema (dipakai juga oleh themeRepo). */
export const THEME_PREF_KEY = 'app_theme_preference_v1';

export type ColorScheme = 'light' | 'dark';

function readSystemScheme(): ColorScheme {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { Appearance } = require('react-native');
    return Appearance?.getColorScheme?.() === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

/** Skema warna yang dihasilkan oleh sebuah preferensi tema. */
export function schemeFor(pref: string | undefined): ColorScheme {
  if (pref === 'DARK') return 'dark';
  if (pref === 'SYSTEM') return readSystemScheme();
  return 'light';
}

/**
 * Menentukan skema warna saat aplikasi dibuka dari preferensi tersimpan.
 * Dibaca sekali saat modul token dimuat, jadi pergantian tema berlaku
 * setelah aplikasi dibuka ulang. Tanpa preferensi tersimpan: terang.
 */
export function resolveLaunchScheme(): ColorScheme {
  return schemeFor(appStorage.getString(THEME_PREF_KEY));
}