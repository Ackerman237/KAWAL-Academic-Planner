import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: kawal.nav.sideMargin,
    right: kawal.nav.sideMargin + kawal.nav.fab + kawal.nav.minGap,
    height: kawal.nav.fab,
    flexDirection: 'row',
    alignItems: 'center',
  },
  pill: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: kawal.nav.barHeight,
    gap: kawal.space.s4,
    paddingHorizontal: kawal.space.s8,
    backgroundColor: kawal.colors.surface,
    borderWidth: kawal.border.thin,
    borderColor: kawal.colors.line,
    borderRadius: kawal.radius.pill,
    boxShadow: kawal.shadows.floating.boxShadow,
  },
  idleTab: {
    flexShrink: 1,
    width: kawal.size.touch,
    height: kawal.size.touch,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTab: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
    gap: kawal.space.s8,
    paddingHorizontal: kawal.space.s16,
    borderRadius: kawal.radius.pill,
    backgroundColor: kawal.colors.primary,
  },
  label: { ...kawal.text.buttonSmall, color: kawal.colors.onPrimary },
});
