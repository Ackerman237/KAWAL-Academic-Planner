import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => {
  const { colors, filter, radius, space, text } = kawal;
  return StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    title: { ...text.sectionTitle, color: colors.text },
    close: {
      width: filter.closeButton,
      height: filter.closeButton,
      borderRadius: radius.pill,
      backgroundColor: colors.surfaceSunken,
      alignItems: 'center',
      justifyContent: 'center',
    },
    group: { gap: space.s8 },
    groupLabel: { ...text.badge, color: colors.textMuted },
    pills: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s8 },
    pill: { flexGrow: 1, paddingHorizontal: filter.pillPadding },
    pillNatural: { paddingHorizontal: filter.pillPadding },
    pillIdle: { color: colors.text },
    reset: { width: filter.resetWidth, minHeight: filter.buttonHeight },
    apply: { flex: 1, minHeight: filter.buttonHeight },
  });
};
