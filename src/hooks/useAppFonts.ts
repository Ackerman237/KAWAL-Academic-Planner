import { useFonts } from 'expo-font';
import { SpaceGrotesk_500Medium, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { Inter_400Regular, Inter_500Medium, Inter_700Bold } from '@expo-google-fonts/inter';
import { BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque';
import { TYPOGRAPHY } from '../theme/tokens.ts';

/**
 * Memuat font desain (Space Grotesk untuk judul, Inter untuk isi) dengan nama
 * family yang sama persis dengan `THEME.typography.fonts`.
 * Tanpa ini, semua teks jatuh ke font sistem (Roboto) dan karakter brutalist hilang.
 *
 * Mengembalikan true bila font siap ATAU gagal dimuat (aplikasi tetap jalan dengan font sistem).
 */
export function useAppFonts(): boolean {
  const { fonts } = TYPOGRAPHY;
  const [loaded, error] = useFonts({
    [fonts.headline]: SpaceGrotesk_700Bold,
    [fonts.headlineMedium]: SpaceGrotesk_500Medium,
    [fonts.body]: Inter_400Regular,
    [fonts.bodyMedium]: Inter_500Medium,
    [fonts.bodyBold]: Inter_700Bold,
    [fonts.display]: BricolageGrotesque_800ExtraBold,
  });
  if (error && __DEV__) {
    console.warn('[useAppFonts] Gagal memuat font, memakai font sistem:', error.message);
  }
  return loaded || error !== null;
}
