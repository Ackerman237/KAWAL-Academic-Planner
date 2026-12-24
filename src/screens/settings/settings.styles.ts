import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: kawal.colors.bg },
    content: {
      paddingHorizontal: kawal.space.s20,
      paddingTop: kawal.space.s12,
      paddingBottom: kawal.space.s24,
      gap: kawal.space.s12,
    },
    version: { alignItems: 'center', paddingTop: kawal.space.s24 },
    versionText: { ...kawal.text.fieldLabel, color: kawal.colors.textMuted },
  });
