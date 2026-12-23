import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Info } from 'lucide-react-native';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';

/** Catatan berikon info (16:2725). */
export const AppNote: React.FC<{ text: string }> = ({ text }) => {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  return (
    <View style={styles.note}>
      <Info size={theme.kawal.settings.noteIcon} color={theme.kawal.colors.textMuted} strokeWidth={2} />
      <Text style={styles.text}>{text}</Text>
    </View>
  );
};

const createStyles = ({ kawal }: AppTheme) =>
  StyleSheet.create({
    note: {
      flexDirection: 'row',
      gap: kawal.settings.noteGap,
      padding: kawal.settings.notePadding,
      borderRadius: kawal.radius.field,
      backgroundColor: kawal.colors.noteBg,
    },
    text: { ...kawal.text.bodySmall, color: kawal.colors.textMuted, flex: 1 },
  });
