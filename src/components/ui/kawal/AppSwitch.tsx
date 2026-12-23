import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';

/** Sakelar (26:11100). Hanya gambar; ketukan ditangani baris pembungkusnya. */
export const AppSwitch: React.FC<{ value: boolean }> = ({ value }) => {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={[styles.track, value && styles.trackOn]}>
      <View style={styles.knob} />
    </View>
  );
};

const createStyles = ({ kawal }: AppTheme) => {
  const { toggle } = kawal.form;
  return StyleSheet.create({
    track: {
      width: toggle.width,
      height: toggle.height,
      borderRadius: kawal.radius.pill,
      padding: toggle.pad,
      alignItems: 'flex-start',
      backgroundColor: kawal.colors.surfaceSunken,
    },
    trackOn: { alignItems: 'flex-end', backgroundColor: kawal.colors.primary },
    knob: {
      width: toggle.knob,
      height: toggle.knob,
      borderRadius: kawal.radius.pill,
      backgroundColor: kawal.colors.surface,
    },
  });
};
