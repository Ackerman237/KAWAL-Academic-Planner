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
    group: { gap: kawal.space.s8 },
    groupLabel: { ...kawal.text.sectionLabel, color: kawal.colors.textMuted },
    card: {
      overflow: 'hidden',
      borderRadius: kawal.radius.md,
      borderWidth: kawal.border.thin,
      borderColor: kawal.colors.line,
      backgroundColor: kawal.colors.surface,
    },
    divider: { borderTopWidth: kawal.border.thin, borderTopColor: kawal.colors.line },
    version: { alignItems: 'center', paddingTop: kawal.space.s24 },
    versionText: { ...kawal.text.fieldLabel, color: kawal.colors.textMuted },
  });
