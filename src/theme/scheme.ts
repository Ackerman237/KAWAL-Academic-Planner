import { appStorage } from '../data/storage/appStorage.ts';

export const THEME_PREF_KEY = 'app_theme_preference_v1';
export const DARK_VARIANT_PREF_KEY = 'app_dark_variant_v1';
export const LIGHT_VARIANT_PREF_KEY = 'app_light_variant_v1';
export const CUSTOM_ACCENT_LIGHT_KEY = 'app_custom_accent_light_v1';
export const CUSTOM_ACCENT_DARK_KEY = 'app_custom_accent_dark_v1';

export type ColorScheme = 'light' | 'dark';
export type DarkVariant = 'GEIST' | 'OLED' | 'ZINC' | 'MONO';
export type LightVariant = 'IVORY' | 'SNOW' | 'SAGE' | 'MONO_LIGHT';

export const DARK_VARIANT_IDS: readonly DarkVariant[] = ['GEIST', 'OLED', 'ZINC', 'MONO'];
export const DEFAULT_DARK_VARIANT: DarkVariant = 'GEIST';

export const LIGHT_VARIANT_IDS: readonly LightVariant[] = ['IVORY', 'SNOW', 'SAGE', 'MONO_LIGHT'];
export const DEFAULT_LIGHT_VARIANT: LightVariant = 'IVORY';

function readSystemScheme(): ColorScheme {
  try {
    const { Appearance } = require('react-native');
    return Appearance?.getColorScheme?.() === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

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

export function resolveLaunchScheme(): ColorScheme {
  return schemeFor(appStorage.getString(THEME_PREF_KEY));
}

export function resolveLaunchDarkVariant(): DarkVariant {
  return normalizeDarkVariant(appStorage.getString(DARK_VARIANT_PREF_KEY));
}

export function resolveLaunchLightVariant(): LightVariant {
  return normalizeLightVariant(appStorage.getString(LIGHT_VARIANT_PREF_KEY));
}

export function normalizeHexColor(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(trimmed)) {
    const expanded = trimmed
      .split('')
      .map((c) => c + c)
      .join('')
      .toUpperCase();
    return `#${expanded}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(trimmed)) {
    return `#${trimmed.toUpperCase()}`;
  }
  return null;
}

/** Warna `base` setelah ditimpa `over` dengan kepekatan `opacity`; keduanya #RRGGBB. */
export function blendHex(base: string, over: string, opacity: number): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  const mixed = [1, 3, 5].map((i) => {
    const value = Math.round(channel(base, i) * (1 - opacity) + channel(over, i) * opacity);
    return value.toString(16).padStart(2, '0');
  });
  return `#${mixed.join('').toUpperCase()}`;
}

export function resolveLaunchCustomAccent(scheme: ColorScheme): string | null {
  const key = scheme === 'dark' ? CUSTOM_ACCENT_DARK_KEY : CUSTOM_ACCENT_LIGHT_KEY;
  return normalizeHexColor(appStorage.getString(key));
}
