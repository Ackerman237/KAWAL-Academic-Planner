import { useFonts } from 'expo-font';
// Impor per bobot: impor dari akar paket ikut membundel semua file font ke APK.
import { SpaceGrotesk_500Medium } from '@expo-google-fonts/space-grotesk/500Medium';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk/700Bold';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Fredoka_700Bold } from '@expo-google-fonts/fredoka/700Bold';
import { TYPOGRAPHY } from '../theme/tokens.ts';

export function useAppFonts(): boolean {
  const { fonts } = TYPOGRAPHY;
  const [loaded, error] = useFonts({
    [fonts.headline]: SpaceGrotesk_700Bold,
    [fonts.headlineMedium]: SpaceGrotesk_500Medium,
    [fonts.body]: Inter_400Regular,
    [fonts.bodyMedium]: Inter_500Medium,
    [fonts.bodyBold]: Inter_700Bold,
    [fonts.display]: Fredoka_700Bold,
  });
  if (error && __DEV__) {
    console.warn('[useAppFonts] Gagal memuat font, memakai font sistem:', error.message);
  }
  return loaded || error !== null;
}
