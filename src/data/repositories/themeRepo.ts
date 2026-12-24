import type { ThemePreference } from '../../domain/theme.ts';
import { parseLook, type KawalLook } from '../../theme/look.ts';
import { appStorage } from '../storage/appStorage.ts';
import {
  THEME_PREF_KEY,
  DARK_VARIANT_PREF_KEY,
  LIGHT_VARIANT_PREF_KEY,
  CUSTOM_ACCENT_LIGHT_KEY,
  CUSTOM_ACCENT_DARK_KEY,
  normalizeDarkVariant,
  normalizeLightVariant,
  normalizeHexColor,
  type ColorScheme,
  type DarkVariant,
  type LightVariant,
} from '../../theme/scheme.ts';

const LOOK_KEY = 'app_kawal_look_v1';

export function getKawalLook(): KawalLook {
  return parseLook(appStorage.getString(LOOK_KEY));
}

export function setKawalLook(look: KawalLook): void {
  appStorage.setString(LOOK_KEY, JSON.stringify(look));
}

const VALID: ThemePreference[] = ['LIGHT', 'DARK', 'SYSTEM'];

export function getThemePreference(): ThemePreference {
  const raw = appStorage.getString(THEME_PREF_KEY);
  return VALID.includes(raw as ThemePreference) ? (raw as ThemePreference) : 'LIGHT';
}

export function setThemePreference(preference: ThemePreference): void {
  appStorage.setString(THEME_PREF_KEY, preference);
}

export function getDarkVariantPreference(): DarkVariant {
  return normalizeDarkVariant(appStorage.getString(DARK_VARIANT_PREF_KEY));
}

export function setDarkVariantPreference(variant: DarkVariant): void {
  appStorage.setString(DARK_VARIANT_PREF_KEY, variant);
}

export function getLightVariantPreference(): LightVariant {
  return normalizeLightVariant(appStorage.getString(LIGHT_VARIANT_PREF_KEY));
}

export function setLightVariantPreference(variant: LightVariant): void {
  appStorage.setString(LIGHT_VARIANT_PREF_KEY, variant);
}

export function getCustomAccentPreference(scheme: ColorScheme): string | null {
  const key = scheme === 'dark' ? CUSTOM_ACCENT_DARK_KEY : CUSTOM_ACCENT_LIGHT_KEY;
  return normalizeHexColor(appStorage.getString(key));
}

export function setCustomAccentPreference(scheme: ColorScheme, hex: string | null): void {
  const key = scheme === 'dark' ? CUSTOM_ACCENT_DARK_KEY : CUSTOM_ACCENT_LIGHT_KEY;
  const normalized = normalizeHexColor(hex);
  appStorage.setString(key, normalized ?? '');
}
