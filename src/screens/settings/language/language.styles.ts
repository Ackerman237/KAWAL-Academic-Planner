import { StyleSheet } from 'react-native';
import { THEME } from '../../../theme/tokens.ts';

export const styles = StyleSheet.create({
  codeText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 13,
    color: THEME.colors.ink,
  },
});
