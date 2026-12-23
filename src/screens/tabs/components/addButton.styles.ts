import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => StyleSheet.create({
  wrap: { position: 'absolute', right: kawal.nav.sideMargin, zIndex: 52 },
  button: {
    width: kawal.nav.fab,
    height: kawal.nav.fab,
    borderRadius: kawal.radius.pill,
    backgroundColor: kawal.colors.primary,
    boxShadow: kawal.shadows.floating.boxShadow,
  },
  hit: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
