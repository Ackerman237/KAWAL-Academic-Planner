export const THEME_PREF_KEY = 'app_theme_preference_v1';

export type ColorScheme = 'light' | 'dark';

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

/** Warna `base` setelah ditimpa `over` dengan kepekatan `opacity`; keduanya #RRGGBB. */
export function blendHex(base: string, over: string, opacity: number): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  const mixed = [1, 3, 5].map((i) => {
    const value = Math.round(channel(base, i) * (1 - opacity) + channel(over, i) * opacity);
    return value.toString(16).padStart(2, '0');
  });
  return `#${mixed.join('').toUpperCase()}`;
}
