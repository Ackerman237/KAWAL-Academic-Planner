import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => {
  const { colors, form, radius, border } = kawal;
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    scroll: {
      paddingHorizontal: kawal.space.s20,
      paddingTop: form.top,
      paddingBottom: form.bottom,
      gap: form.gap,
    },
    pills: { flexDirection: 'row', gap: form.chipGap },
    pill: {
      flex: 1,
      height: form.dayChip.height,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radius.pill,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
    },
    pillOn: { backgroundColor: colors.primary, borderColor: colors.primary },
    pillText: { ...kawal.text.chip, color: colors.text },
    pillTextOn: { color: colors.onPrimary },
    toggleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: kawal.space.s8,
      minHeight: form.toggleRow.height,
      paddingHorizontal: kawal.space.s16,
      borderRadius: form.toggleRow.radius,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
    },
    toggleText: { ...kawal.text.buttonSmall, color: colors.text, flex: 1 },
    error: { ...kawal.text.label, color: colors.danger },
    hint: { ...kawal.text.label, color: colors.textMuted },
    actions: { gap: form.deleteLink.gap },
    deleteLink: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: form.deleteLink.gap,
      minHeight: kawal.size.touch,
    },
    deleteText: { ...kawal.text.buttonSmall, color: colors.danger },
  });
};
