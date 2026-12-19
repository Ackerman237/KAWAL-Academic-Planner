import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';

export const createPasswordSheetStyles = (THEME: AppTheme) => StyleSheet.create({
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 12,
    color: THEME.colors.ink,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  errorText: {
    fontFamily: THEME.typography.fonts.bodyMedium,
    fontSize: 12,
    color: THEME.colors.coralInk,
  },
  hintText: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 12,
    lineHeight: 16,
    color: THEME.colors.stoneDeep,
  },
});
