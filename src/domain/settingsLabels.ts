import type { ThemePreference } from './theme.ts';
import type { DeviceTierPreference } from './deviceTier.ts';

export const THEME_PREFERENCE_OPTIONS: Array<{
  key: ThemePreference;
  title: string;
  subtitle: string;
}> = [
  { key: 'LIGHT', title: 'Terang (Light)', subtitle: 'Palet akademis klasik bernuansa kertas gading' },
  { key: 'DARK', title: 'Gelap (Dark)', subtitle: 'Latar abu arang dengan aksen garis krem' },
  { key: 'SYSTEM', title: 'Ikuti Sistem', subtitle: 'Otomatis menyesuaikan dengan setelan perangkatmu' },
];

export const DEVICE_TIER_OPTIONS: Array<{
  key: DeviceTierPreference;
  title: string;
  subtitle: string;
}> = [
  { key: 'AUTO', title: 'Otomatis', subtitle: 'Menyesuaikan dengan kemampuan HP' },
  { key: 'LOW_END', title: 'Hemat Daya', subtitle: 'Animasi minimal untuk HP spek ringan' },
  { key: 'STANDARD', title: 'Standar', subtitle: 'Seimbang antara halus dan hemat' },
  { key: 'HIGH_END', title: 'Maksimal', subtitle: 'Animasi penuh untuk layar 90/120Hz' },
];

export function getThemePreferenceLabel(pref: ThemePreference): string {
  switch (pref) {
    case 'DARK':
      return 'Gelap (Dark Mode)';
    case 'SYSTEM':
      return 'Ikuti Pengaturan Sistem';
    case 'LIGHT':
    default:
      return 'Terang (Kertas Gading)';
  }
}

export function getDeviceTierLabel(pref: DeviceTierPreference): string {
  switch (pref) {
    case 'LOW_END':
      return 'Hemat Daya (HP Spek Ringan)';
    case 'STANDARD':
      return 'Standar (Seimbang)';
    case 'HIGH_END':
      return 'Maksimal (90/120Hz)';
    case 'AUTO':
    default:
      return 'Otomatis (Menyesuaikan HP)';
  }
}
