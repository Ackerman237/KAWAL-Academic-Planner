import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => StyleSheet.create({
  wrap: { position: 'absolute', zIndex: 52 },
  RIGHT: { right: kawal.nav.sideMargin },
  LEFT: { left: kawal.nav.sideMargin },
  CENTER: { left: 0, right: 0, alignItems: 'center' },
  button: {
    width: kawal.nav.fab,
    height: kawal.nav.fab,
    borderRadius: kawal.radius.pill,
    backgroundColor: kawal.colors.primary,
    boxShadow: kawal.shadows.floating.boxShadow,
  },
  buttonMerged: {
    width: kawal.nav.merged.fab,
    height: kawal.nav.merged.fab,
    boxShadow: kawal.shadows.mergedFab.boxShadow,
  },
  hit: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
