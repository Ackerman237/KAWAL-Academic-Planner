import { StyleSheet } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';

export const createStyles = ({ kawal }: AppTheme) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: kawal.colors.bg },
    content: {
      paddingHorizontal: kawal.space.s20,
      paddingTop: kawal.space.s12,
      paddingBottom: kawal.space.s24,
      gap: kawal.settings.sectionGap,
    },
    label: { ...kawal.text.fieldLabel, color: kawal.colors.textMuted },
    modes: { flexDirection: 'row', gap: kawal.space.s8 },
    mode: { height: kawal.settings.modeHeight, paddingHorizontal: kawal.space.s4 },
    modeIdle: { color: kawal.colors.text },
  });
