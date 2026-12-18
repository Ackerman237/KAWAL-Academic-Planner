import i18n from '../i18n/index.ts';
import type { ThemePreference } from './theme.ts';
import type { DeviceTierPreference } from './deviceTier.ts';

const THEME_KEY: Record<ThemePreference, 'light' | 'dark' | 'system'> = {
  LIGHT: 'light',
  DARK: 'dark',
  SYSTEM: 'system',
};

const TIER_KEY: Record<DeviceTierPreference, 'auto' | 'lowEnd' | 'standard' | 'highEnd'> = {
  AUTO: 'auto',
  LOW_END: 'lowEnd',
  STANDARD: 'standard',
  HIGH_END: 'highEnd',
};

const THEME_ORDER: ThemePreference[] = ['LIGHT', 'DARK', 'SYSTEM'];
const TIER_ORDER: DeviceTierPreference[] = ['AUTO', 'LOW_END', 'STANDARD', 'HIGH_END'];

/** Pilihan tema sesuai bahasa aktif (dibaca saat dipanggil, bukan saat modul dimuat). */
export function getThemePreferenceOptions(): Array<{
  key: ThemePreference;
  title: string;
  subtitle: string;
}> {
  return THEME_ORDER.map((key) => ({
    key,
    title: i18n.t(`theme.${THEME_KEY[key]}.title`),
    subtitle: i18n.t(`theme.${THEME_KEY[key]}.subtitle`),
  }));
}

/** Pilihan mode performa sesuai bahasa aktif. */
export function getDeviceTierOptions(): Array<{
  key: DeviceTierPreference;
  title: string;
  subtitle: string;
}> {
  return TIER_ORDER.map((key) => ({
    key,
    title: i18n.t(`tier.${TIER_KEY[key]}.title`),
    subtitle: i18n.t(`tier.${TIER_KEY[key]}.subtitle`),
  }));
}

export function getThemePreferenceLabel(pref: ThemePreference): string {
  return i18n.t(`theme.${THEME_KEY[pref] ?? 'light'}.label`);
}

export function getDeviceTierLabel(pref: DeviceTierPreference): string {
  return i18n.t(`tier.${TIER_KEY[pref] ?? 'auto'}.label`);
}