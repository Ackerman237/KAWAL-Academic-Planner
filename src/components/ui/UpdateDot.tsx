import React from 'react';
import { View, StyleSheet } from 'react-native';
import type { AppTheme } from '../../theme/tokens.ts';
import { useThemedStyles } from '../../theme/ThemeProvider.tsx';

/** Titik merah penanda "ada pembaruan"; taruh di dalam induk bertipe relatif (pojok kanan atas). */
export const UpdateDot: React.FC = () => {
  const styles = useThemedStyles(createStyles);
  return <View style={styles.dot} pointerEvents="none" accessibilityElementsHidden />;
};

const createStyles = (THEME: AppTheme) =>
  StyleSheet.create({
    dot: {
      position: 'absolute',
      top: -6,
      right: -6,
      width: 14,
      height: 14,
      borderRadius: 7,
      backgroundColor: THEME.colors.coral,
      borderWidth: THEME.shapes.border.width,
      borderColor: THEME.colors.line,
    },
  });
