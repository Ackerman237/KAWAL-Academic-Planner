import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';

/** Sakelar (26:11100; `sm` = 20:2870). Hanya gambar; ketukan ditangani baris pembungkusnya. */
export const AppSwitch: React.FC<{ value: boolean; size?: 'sm' | 'md' | 'lg' }> = ({ value, size = 'md' }) => {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={[styles.track, size === 'sm' && styles.trackSmall, size === 'lg' && styles.trackLarge, value && styles.trackOn]}>
      <View style={[styles.knob, size === 'sm' && styles.knobSmall, size === 'lg' && styles.knobLarge]} />
    </View>
  );
};

const createStyles = ({ kawal }: AppTheme) => {
  const { toggle, toggleSmall, toggleLarge } = kawal.form;
  return StyleSheet.create({
    track: {
      width: toggle.width,
      height: toggle.height,
      borderRadius: kawal.radius.pill,
      padding: toggle.pad,
      alignItems: 'flex-start',
      backgroundColor: kawal.colors.surfaceSunken,
    },
    trackSmall: { width: toggleSmall.width, height: toggleSmall.height, padding: toggleSmall.pad },
    knobSmall: { width: toggleSmall.knob, height: toggleSmall.knob },
    trackLarge: { width: toggleLarge.width, height: toggleLarge.height, padding: toggleLarge.pad },
    knobLarge: { width: toggleLarge.knob, height: toggleLarge.knob },
    trackOn: { alignItems: 'flex-end', backgroundColor: kawal.colors.primary },
    knob: {
      width: toggle.knob,
      height: toggle.knob,
      borderRadius: kawal.radius.pill,
      backgroundColor: kawal.colors.surface,
    },
  });
};
