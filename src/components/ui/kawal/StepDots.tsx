import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';

interface StepDotsProps {
  index: number;
  total: number;
  /** Di gelembung tips yang hijau tua. */
  onDark?: boolean;
}

/** Penanda langkah: titik, dan titik panjang untuk langkah sekarang. */
export function StepDots({ index, total, onDark }: StepDotsProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.dots} importantForAccessibility="no-hide-descendants">
      {Array.from({ length: total }, (_, i) => (
        <View
          key={i}
          style={[
            styles.dot,
            onDark && styles.dotDark,
            i === index && styles.active,
            i === index && onDark && styles.activeDark,
          ]}
        />
      ))}
    </View>
  );
}

const createStyles = ({ kawal }: AppTheme) => {
  const { tour, colors, alarm } = kawal;
  return StyleSheet.create({
    dots: { flexDirection: 'row', gap: tour.dotGap },
    dot: { width: tour.dot, height: tour.dot, borderRadius: tour.dot / 2, backgroundColor: colors.line },
    dotDark: { backgroundColor: alarm.screen.soft, opacity: 0.5 },
    active: { width: tour.dotActive, backgroundColor: colors.primary },
    activeDark: { backgroundColor: alarm.screen.accent, opacity: 1 },
  });
};
