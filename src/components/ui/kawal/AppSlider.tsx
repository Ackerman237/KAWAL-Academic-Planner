import React, { useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, View } from 'react-native';
import { sliderFraction, sliderValueAt, type VolumeLevel } from '../../../domain/volume.ts';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';

interface AppSliderProps extends VolumeLevel {
  label: string;
  /** Dipanggil tiap kali tingkatnya berganti, termasuk selama digeser. */
  onChange: (value: number) => void;
}

/** Penggeser bertingkat. Geseran tegak tetap menggulir layar; hanya geseran mendatar dan ketukan yang mengubah nilai. */
export function AppSlider({ value, min, max, label, onChange }: AppSliderProps) {
  const styles = useThemedStyles(createStyles);
  const [width, setWidth] = useState(0);

  const pick = (x: number) => {
    const next = sliderValueAt(x, latest.current.width, latest.current.min, latest.current.max);
    if (next === latest.current.value) return;
    latest.current.value = next;
    latest.current.onChange(next);
  };
  const latest = useRef({ value, min, max, width, onChange });
  latest.current = { value, min, max, width, onChange };

  const from = useRef(0);
  const [pan] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 4 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        from.current = e.nativeEvent.locationX;
        pick(from.current);
      },
      onPanResponderMove: (_, g) => pick(from.current + g.dx),
    })
  );

  const step = (by: number) => {
    const next = Math.min(max, Math.max(min, value + by));
    if (next !== value) onChange(next);
  };

  const fraction = sliderFraction({ value, min, max });
  return (
    <View {...pan.panHandlers}>
      <Pressable
        style={styles.area}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onPress={(e) => pick(e.nativeEvent.locationX)}
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ min, max, now: value }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
      >
        <View pointerEvents="none" style={styles.track}>
          <View style={[styles.fill, { width: fraction * width }]} />
        </View>
        <View pointerEvents="none" style={[styles.knob, { left: fraction * Math.max(0, width - styles.knob.width) }]} />
      </Pressable>
    </View>
  );
}

const createStyles = ({ kawal }: AppTheme) => {
  const { slider, colors, radius } = kawal;
  return StyleSheet.create({
    area: { height: slider.touch, justifyContent: 'center' },
    track: { height: slider.track, borderRadius: radius.pill, overflow: 'hidden', backgroundColor: colors.surfaceSunken },
    fill: { height: slider.track, backgroundColor: colors.primary },
    knob: {
      position: 'absolute',
      width: slider.knob,
      height: slider.knob,
      borderRadius: radius.pill,
      borderWidth: slider.knobBorder,
      borderColor: colors.primary,
      backgroundColor: colors.surface,
    },
  });
};
