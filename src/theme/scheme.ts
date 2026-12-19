import { appStorage } from '../data/storage/appStorage.ts';

/** Kunci penyimpanan preferensi tema (dipakai juga oleh themeRepo). */
export const THEME_PREF_KEY = 'app_theme_preference_v1';
export const DARK_VARIANT_PREF_KEY = 'app_dark_variant_v1';
export const LIGHT_VARIANT_PREF_KEY = 'app_light_variant_v1';

export type ColorScheme = 'light' | 'dark';
export type DarkVariant = 'GEIST' | 'OLED' | 'ZINC' | 'MONO';
export type LightVariant = 'IVORY' | 'SNOW' | 'SAGE' | 'MONO_LIGHT';

export const DARK_VARIANT_IDS: readonly DarkVariant[] = ['GEIST', 'OLED', 'ZINC', 'MONO'];
export const DEFAULT_DARK_VARIANT: DarkVariant = 'GEIST';

export const LIGHT_VARIANT_IDS: readonly LightVariant[] = ['IVORY', 'SNOW', 'SAGE', 'MONO_LIGHT'];
export const DEFAULT_LIGHT_VARIANT: LightVariant = 'IVORY';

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
export function schemeFor(pref: string | undefined, systemScheme?: ColorScheme): ColorScheme {
  if (pref === 'DARK') return 'dark';
  if (pref === 'SYSTEM') return systemScheme ?? readSystemScheme();
  return 'light';
}

export function normalizeDarkVariant(raw: string | undefined): DarkVariant {
  return DARK_VARIANT_IDS.includes(raw as DarkVariant) ? (raw as DarkVariant) : DEFAULT_DARK_VARIANT;
}

export function normalizeLightVariant(raw: string | undefined): LightVariant {
  return LIGHT_VARIANT_IDS.includes(raw as LightVariant) ? (raw as LightVariant) : DEFAULT_LIGHT_VARIANT;
}

/**
 * Menentukan skema warna saat aplikasi dibuka dari preferensi tersimpan.
 */
export function resolveLaunchScheme(): ColorScheme {
  return schemeFor(appStorage.getString(THEME_PREF_KEY));
}

export function resolveLaunchDarkVariant(): DarkVariant {
  return normalizeDarkVariant(appStorage.getString(DARK_VARIANT_PREF_KEY));
}

export function resolveLaunchLightVariant(): LightVariant {
  return normalizeLightVariant(appStorage.getString(LIGHT_VARIANT_PREF_KEY));
}

/**
 * Tema "minimalis": semua varian selain default neo-brutalism (IVORY terang, GEIST gelap).
 * Dipakai untuk memilih gaya sel hari yang lebih ringan (pil di angka, tanpa kotak bingkai).
 */
export function isMinimalVariant(
  scheme: ColorScheme,
  lightVariant: LightVariant,
  darkVariant: DarkVariant
): boolean {
  return scheme === 'dark'
    ? darkVariant !== DEFAULT_DARK_VARIANT
    : lightVariant !== DEFAULT_LIGHT_VARIANT;
}