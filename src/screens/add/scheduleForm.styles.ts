import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => {
  const { colors, form, radius, border } = kawal;
  const box = {
    backgroundColor: colors.surface,
    borderWidth: border.thin,
    borderColor: colors.line,
  };
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    scroll: {
      paddingHorizontal: kawal.space.s20,
      paddingTop: form.top,
      paddingBottom: form.bottom,
      gap: form.gap,
    },
    row: { flexDirection: 'row', gap: 10 },
    chips: { flexDirection: 'row', gap: form.chipGap },
    // Tiga chip sebaris: padding dirapatkan supaya labelnya muat satu baris.
    fitChip: { paddingHorizontal: kawal.space.s4 },
    days: { flexDirection: 'row', gap: form.dayChip.gap },
    day: {
      ...box,
      flex: 1,
      height: form.dayChip.height,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    dayOn: { backgroundColor: colors.primary, borderColor: colors.primary },
    dayText: { ...kawal.text.chip, color: colors.textMuted },
    dayTextOn: { color: colors.onPrimary },
    timeBox: {
      ...box,
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      borderRadius: radius.field,
      paddingHorizontal: form.pickerPadding,
      paddingVertical: kawal.space.s12,
    },
    timeLabel: { ...kawal.text.timeLabel, color: colors.textMuted },
    timeValue: { ...kawal.text.buttonSmall, color: colors.text },
    dateBox: {
      ...box,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      minHeight: form.dateBox,
      borderRadius: radius.field,
      paddingHorizontal: form.pickerPadding,
    },
    dateValue: { ...kawal.text.buttonSmall, color: colors.text },
    invalid: { borderColor: colors.danger },
    error: { ...kawal.text.label, color: colors.danger },
    notice: {
      flexDirection: 'row',
      gap: form.notice.gap,
      padding: form.notice.padding,
      borderRadius: radius.field,
    },
    danger: { backgroundColor: colors.dangerSoft },
    warning: { backgroundColor: colors.warningSoft },
    noticeText: { flex: 1, gap: form.notice.textGap },
    noticeTitle: { ...kawal.text.noticeTitle, color: colors.danger },
    noticeBody: { ...kawal.text.bodySmall, color: colors.text },
    warningText: { color: colors.warning },
  });
};
