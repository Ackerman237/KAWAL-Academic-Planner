import { COLORS } from '../theme/tokens.ts';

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
      paper: COLORS.dark.background,
      surface: COLORS.dark.surface,
      surfacePure: COLORS.dark.surface,
      ink: COLORS.dark.ink,
      border: COLORS.dark.border,
      primary: COLORS.primary,
      coral: COLORS.coral,
      mint: COLORS.mint,
      periwinkle: COLORS.periwinkle,
      isDark: true,
    };
  }

  return {
    paper: COLORS.paper,
    surface: COLORS.surface,
    surfacePure: COLORS.surfacePure,
    ink: COLORS.ink,
    border: COLORS.ink,
    primary: COLORS.primary,
    coral: COLORS.coral,
    mint: COLORS.mint,
    periwinkle: COLORS.periwinkle,
    isDark: false,
  };
}
