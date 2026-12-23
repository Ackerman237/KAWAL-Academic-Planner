import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KAWAL_NAV, KAWAL_SPACE } from '../../theme/tokens.ts';

/** Posisi navbar melayang: jarak bawahnya, dan jarak untuk elemen yang harus berada di atasnya. */
export function useNavBar() {
  const insets = useSafeAreaInsets();
  const bottom = Math.max(KAWAL_NAV.bottomMargin, insets.bottom + KAWAL_SPACE.s8);
  return { bottom, clearance: bottom + KAWAL_NAV.fab + KAWAL_SPACE.s12 };
}
