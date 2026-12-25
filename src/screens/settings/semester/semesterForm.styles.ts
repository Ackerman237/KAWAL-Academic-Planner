import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => {
  const { colors, radius, border, space, semester, text } = kawal;
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    content: {
      paddingHorizontal: space.s20,
      paddingTop: semester.top,
      paddingBottom: semester.bottom,
      gap: semester.formGap,
    },
    nameInput: { ...text.inputMultiline },
    row: { flexDirection: 'row', gap: semester.dateGap },
    column: { flex: 1, gap: space.s4 },
    dateBox: {
      minHeight: semester.formDateHeight,
      padding: semester.formDatePadding,
      gap: semester.headGap,
      borderRadius: radius.field,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
    },
    invalid: { borderColor: colors.danger },
    dateLabel: { ...text.label, color: colors.textMuted },
    dateValue: { ...text.button, color: colors.text },
    clear: { ...text.label, color: colors.textMuted, textDecorationLine: 'underline', alignSelf: 'flex-start' },
    error: { ...text.label, color: colors.danger },
    activeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.s12,
      padding: semester.formDatePadding,
      borderRadius: radius.field,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
    },
    activeText: { ...text.buttonSmall, color: colors.text, flex: 1 },
    save: { paddingVertical: semester.savePadding },
  });
};
