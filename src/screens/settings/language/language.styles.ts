import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';

export const createStyles = (THEME: AppTheme) => StyleSheet.create({
  codeText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 13,
    color: THEME.colors.ink,
  },
});
