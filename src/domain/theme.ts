import { COLORS, LIGHT_COLORS, DARK_COLORS } from '../theme/tokens.ts';

export type ThemePreference = 'SYSTEM' | 'LIGHT' | 'DARK';

export interface ThemeColors {
  paper: string;
  surface: string;
  surfacePure: string;
  ink: string;
  border: string;
  primary: string;
  coral: string;
  mint: string;
  periwinkle: string;
  isDark: boolean;
}

/**
 * Menghitung palet warna aktif berdasarkan preferensi pengguna dan skema sistem (Master Plan §10.3).
 */
export function resolveActiveTheme(
  preference: ThemePreference,
  systemColorScheme: 'light' | 'dark' | null | undefined
): ThemeColors {
  const isDark =
    preference === 'DARK' ||
    (preference === 'SYSTEM' && systemColorScheme === 'dark');

  if (isDark) {
    return {
      paper: DARK_COLORS.paper,
      surface: DARK_COLORS.surface,
      surfacePure: DARK_COLORS.surfacePure,
      ink: DARK_COLORS.ink,
      border: COLORS.dark.border,
      primary: DARK_COLORS.primary,
      coral: DARK_COLORS.coral,
      mint: DARK_COLORS.mint,
      periwinkle: DARK_COLORS.periwinkle,
      isDark: true,
    };
  }

  return {
    paper: LIGHT_COLORS.paper,
    surface: LIGHT_COLORS.surface,
    surfacePure: LIGHT_COLORS.surfacePure,
    ink: LIGHT_COLORS.ink,
    border: LIGHT_COLORS.ink,
    primary: LIGHT_COLORS.primary,
    coral: LIGHT_COLORS.coral,
    mint: LIGHT_COLORS.mint,
    periwinkle: LIGHT_COLORS.periwinkle,
    isDark: false,
  };
}
