import React from 'react';
import { View, Text, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import type { AppTheme } from '../../theme/tokens.ts';
import { useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { Pressable } from './KawalPressable.tsx';

export interface MinimalDayCellProps {
  dayName: string;
  dayNumber: number | string;
  isSelected: boolean;
  isToday: boolean;
  isSunday: boolean;
  /** Ada agenda pada hari ini (ditampilkan sebagai satu titik). */
  hasEvents: boolean;
  hasConflict?: boolean;
  onPress: () => void;
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Sel hari gaya minimalis untuk strip 7 hari: tanpa kotak bingkai.
 * Hari terpilih = angka dalam pil bulat berwarna primary; hari ini = angka coral;
 * agenda = satu titik kecil. Dipakai di tema selain default neo-brutalism.
 */
export function MinimalDayCell({
  dayName,
  dayNumber,
  isSelected,
  isToday,
  isSunday,
  hasEvents,
  hasConflict,
  onPress,
  accessibilityLabel,
  style,
}: MinimalDayCellProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected }}
      accessibilityLabel={accessibilityLabel}
      style={[styles.cell, style]}
    >
      <Text style={[styles.name, isSunday && styles.nameSunday]} selectable={false}>
        {dayName}
      </Text>
      <View style={[styles.circle, isSelected && styles.circleSelected]}>
        <Text
          style={[
            styles.number,
            isToday && styles.numberAccent,
            isSelected && styles.numberSelected,
          ]}
          selectable={false}
        >
          {dayNumber}
        </Text>
      </View>
      <View style={[styles.dot, hasEvents && (hasConflict ? styles.dotConflict : styles.dotOn)]} />
    </Pressable>
  );
}

const createStyles = (THEME: AppTheme) =>
  StyleSheet.create({
    cell: {
      flex: 1,
      alignItems: 'center',
      gap: 4,
      paddingVertical: 4,
    },
    name: {
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 12,
      fontWeight: '600',
      color: THEME.colors.muted,
    },
    nameSunday: {
      color: THEME.colors.coralInk,
    },
    circle: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: 'center',
      justifyContent: 'center',
    },
    circleSelected: {
      backgroundColor: THEME.colors.primary,
    },
    number: {
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 16,
      fontWeight: '700',
      color: THEME.colors.ink,
    },
    numberAccent: {
      color: THEME.colors.coralInk,
    },
    numberSelected: {
      color: THEME.colors.onPrimary,
      fontWeight: '800',
    },
    dot: {
      width: 5,
      height: 5,
      borderRadius: 3,
    },
    dotOn: {
      backgroundColor: THEME.colors.muted,
    },
    dotConflict: {
      backgroundColor: THEME.colors.coral,
    },
  });
