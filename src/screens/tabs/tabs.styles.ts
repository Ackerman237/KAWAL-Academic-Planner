import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => StyleSheet.create({
  root: { flex: 1 },
  content: { flex: 1 },
  scrim: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 50,
  },
  scrimFill: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: kawal.colors.bg,
    opacity: kawal.nav.scrimOpacity,
  },
});
