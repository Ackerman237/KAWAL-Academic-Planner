import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Pressable } from '../KawalPressable.tsx';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';

export interface AppSegmentsProps<T> {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** Satu jalur berisi pilihan sama lebar; tepat satu yang aktif. */
export function AppSegments<T extends string>({ options, value, onChange }: AppSegmentsProps<T>) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.track} accessibilityRole="radiogroup">
      {options.map((option) => {
        const on = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            style={[styles.segment, on && styles.segmentOn]}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
          >
            <Text style={[styles.label, on && styles.labelOn]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const createStyles = ({ kawal }: AppTheme) => StyleSheet.create({
  track: {
    flexDirection: 'row',
    padding: kawal.form.segmentPad,
    gap: kawal.form.segmentGap,
    borderRadius: kawal.radius.pill,
    backgroundColor: kawal.colors.surfaceSunken,
  },
  segment: {
    flex: 1,
    height: kawal.settings.segmentHeight,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: kawal.space.s8,
    borderRadius: kawal.radius.pill,
  },
  segmentOn: { backgroundColor: kawal.colors.primary },
  label: { ...kawal.text.chip, color: kawal.colors.text },
  labelOn: { color: kawal.colors.onPrimary },
});
