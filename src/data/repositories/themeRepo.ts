import type { ThemePreference } from '../../domain/theme.ts';
import { appStorage } from '../storage/appStorage.ts';
import {
  THEME_PREF_KEY,
  DARK_VARIANT_PREF_KEY,
  LIGHT_VARIANT_PREF_KEY,
  normalizeDarkVariant,
  normalizeLightVariant,
  type DarkVariant,
  type LightVariant,
} from '../../theme/scheme.ts';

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

/**
 * Mengambil varian palet gelap pilihan pengguna (default: 'GEIST').
 */
export function getDarkVariantPreference(): DarkVariant {
  return normalizeDarkVariant(appStorage.getString(DARK_VARIANT_PREF_KEY));
}

/**
 * Menyimpan varian palet gelap pilihan pengguna.
 */
export function setDarkVariantPreference(variant: DarkVariant): void {
  appStorage.setString(DARK_VARIANT_PREF_KEY, variant);
}

/**
 * Mengambil varian palet terang pilihan pengguna (default: 'IVORY').
 */
export function getLightVariantPreference(): LightVariant {
  return normalizeLightVariant(appStorage.getString(LIGHT_VARIANT_PREF_KEY));
}

/**
 * Menyimpan varian palet terang pilihan pengguna.
 */
export function setLightVariantPreference(variant: LightVariant): void {
  appStorage.setString(LIGHT_VARIANT_PREF_KEY, variant);
}
