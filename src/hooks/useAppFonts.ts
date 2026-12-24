import { useFonts } from 'expo-font';
// Impor per bobot: impor dari akar paket ikut membundel semua file font ke APK.
import { SpaceGrotesk_500Medium } from '@expo-google-fonts/space-grotesk/500Medium';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk/700Bold';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Fredoka_700Bold } from '@expo-google-fonts/fredoka/700Bold';
import { Poppins_600SemiBold } from '@expo-google-fonts/poppins/600SemiBold';
import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular';
import { DMSans_500Medium } from '@expo-google-fonts/dm-sans/500Medium';
import { DMSans_600SemiBold } from '@expo-google-fonts/dm-sans/600SemiBold';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { getKawalLook } from '../data/repositories/themeRepo.ts';
import { KAWAL_FONT_FILES } from '../theme/fontFiles.ts';
import { KAWAL_FONTS, TYPOGRAPHY } from '../theme/tokens.ts';

export function useAppFonts(): boolean {
  const { fonts } = TYPOGRAPHY;
  const [loaded, error] = useFonts({
    [fonts.headline]: SpaceGrotesk_700Bold,
    [fonts.headlineMedium]: SpaceGrotesk_500Medium,
    [fonts.body]: Inter_400Regular,
    [fonts.bodyMedium]: Inter_500Medium,
    [fonts.bodyBold]: Inter_700Bold,
    [fonts.display]: Fredoka_700Bold,
    [KAWAL_FONTS.title]: Poppins_600SemiBold,
    [KAWAL_FONTS.body]: DMSans_400Regular,
    [KAWAL_FONTS.bodyMedium]: DMSans_500Medium,
    [KAWAL_FONTS.bodySemiBold]: DMSans_600SemiBold,
    [KAWAL_FONTS.bodyBold]: DMSans_700Bold,
    ...KAWAL_FONT_FILES[getKawalLook().font],
  });
  if (error && __DEV__) {
    console.warn('[useAppFonts] Gagal memuat font, memakai font sistem:', error.message);
  }
  return loaded || error !== null;
}
