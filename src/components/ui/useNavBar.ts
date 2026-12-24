import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeProvider.tsx';

/** Letak navbar sesuai gaya terpilih, semua dihitung dari tepi bawah layar. */
export function useNavBar() {
  const insets = useSafeAreaInsets();
  const { nav, space, look } = useTheme().theme.kawal;
  const bottom = Math.max(nav.bottomMargin, insets.bottom + space.s8);
  if (look.navStyle === 'MERGED') {
    // Isi bilah tetap di atas tombol sistem; bilahnya memanjang sampai tepi layar.
    const lift = Math.max(0, insets.bottom + space.s8 - nav.merged.padding);
    const fabBottom = nav.merged.fabBottom + lift;
    return {
      placement: 'CENTER' as const,
      bottom,
      barHeight: nav.merged.height + lift,
      fabBottom,
      panelBottom: nav.merged.panelBottom + lift,
      tailBottom: nav.merged.tailBottom + lift,
      clearance: fabBottom + nav.merged.fab + space.s12,
    };
  }
  return {
    placement: look.addSide,
    bottom,
    barHeight: nav.barHeight,
    fabBottom: bottom,
    panelBottom: bottom + nav.panelLift,
    tailBottom: bottom + (look.addSide === 'LEFT' ? nav.tailLeft.lift : nav.tail.lift),
    clearance: bottom + nav.fab + space.s12,
  };
}
