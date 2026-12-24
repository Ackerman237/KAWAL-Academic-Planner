import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../theme/ThemeProvider.tsx';

/** Tepi atas baris kepala, sama di semua tab agar ikonnya sejajar dengan milik Beranda. */
export function useHeaderTop(): number {
  const { home, space } = useTheme().theme.kawal;
  return Math.max(home.heroTop, useSafeAreaInsets().top + space.s12);
}
