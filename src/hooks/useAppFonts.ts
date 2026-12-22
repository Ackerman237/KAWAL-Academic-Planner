import { useFonts } from 'expo-font';
import { SpaceGrotesk_500Medium, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { Inter_400Regular, Inter_500Medium, Inter_700Bold } from '@expo-google-fonts/inter';
import { Fredoka_700Bold } from '@expo-google-fonts/fredoka';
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
