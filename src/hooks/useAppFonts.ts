import { useFonts } from 'expo-font';
// Impor per bobot: impor dari akar paket ikut membundel semua file font ke APK.
import { Poppins_600SemiBold } from '@expo-google-fonts/poppins/600SemiBold';
import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular';
import { DMSans_500Medium } from '@expo-google-fonts/dm-sans/500Medium';
import { DMSans_600SemiBold } from '@expo-google-fonts/dm-sans/600SemiBold';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { getKawalLook } from '../data/repositories/themeRepo.ts';
import { KAWAL_FONT_FILES } from '../theme/fontFiles.ts';
import { KAWAL_FONTS } from '../theme/tokens.ts';

export function useAppFonts(): boolean {
  const [loaded, error] = useFonts({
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
