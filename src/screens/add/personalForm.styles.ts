import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) => {
  const { colors, form, radius, border } = kawal;
  return StyleSheet.create({
    categories: { flexDirection: 'row', flexWrap: 'wrap', gap: form.chipGap },
    category: {
      height: form.categoryChip,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: kawal.space.s16,
      borderRadius: radius.pill,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
    },
    categoryGrow: { flexGrow: 1 },
    categoryOn: { backgroundColor: colors.primary, borderColor: colors.primary },
    categoryText: { ...kawal.text.chip, color: colors.text },
    categoryTextOn: { color: colors.onPrimary },
    date: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: kawal.space.s12,
      height: form.tallDateBox,
      paddingHorizontal: form.pickerPadding,
      borderRadius: radius.field,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
    },
    dateValue: { ...kawal.text.input, color: colors.text },
    group: { gap: kawal.space.s8 },
  });
};
