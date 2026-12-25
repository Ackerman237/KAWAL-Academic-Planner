import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => {
  const { colors, form, radius, border } = kawal;
  const box = {
    backgroundColor: colors.surface,
    borderWidth: border.thin,
    borderColor: colors.line,
    borderRadius: radius.field,
  };
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    scroll: {
      paddingHorizontal: kawal.space.s20,
      paddingTop: form.top,
      paddingBottom: form.bottom,
      gap: form.gap,
    },
    titleInput: { ...kawal.text.input, paddingBottom: 14 },
    dueRow: { flexDirection: 'row', gap: 10 },
    dueBox: {
      ...box,
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: form.pickerPadding,
      paddingVertical: kawal.space.s12,
    },
    dueLabel: { ...kawal.text.timeLabel, color: colors.textMuted },
    dueValue: { ...kawal.text.buttonSmall, color: colors.text },
    disabled: { opacity: 0.55 },
    priorityRow: { flexDirection: 'row', gap: form.chipGap },
    repeat: { gap: kawal.space.s12 },
    repeatInfo: { ...kawal.text.bodySmall, color: colors.textMuted },
    courseRow: {
      ...box,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: kawal.space.s8,
      minHeight: form.optionHeight,
      paddingHorizontal: kawal.space.s16,
    },
    courseRowSelected: { borderColor: colors.primary, borderWidth: border.strong },
    courseName: { ...kawal.text.input, color: colors.text, flex: 1 },
  });
};
