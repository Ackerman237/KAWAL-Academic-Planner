import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) =>
  StyleSheet.create({
    art: { flexDirection: 'row', justifyContent: 'center' },
    avatar: {
      borderRadius: kawal.radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: kawal.colors.primary,
    },
  });
