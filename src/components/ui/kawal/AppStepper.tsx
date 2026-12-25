import React from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Minus, Plus } from 'lucide-react-native';
import { Pressable } from '../KawalPressable.tsx';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';

export interface AppStepperProps {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  lessLabel: string;
  moreLabel: string;
  valueLabel: string;
  /** Keterangan di kanan tombol, mis. "sebelum tenggat". */
  suffix?: string;
}

/** Tombol kurang, angka yang bisa diketik, tombol tambah (34:2592). */
export const AppStepper: React.FC<AppStepperProps> = ({
  value,
  min,
  max,
  onChange,
  lessLabel,
  moreLabel,
  valueLabel,
  suffix,
}) => {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { colors, form } = theme.kawal;
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  return (
    <View style={styles.row}>
      <Pressable
        style={styles.button}
        onPress={() => onChange(clamp(value - 1))}
        accessibilityRole="button"
        accessibilityLabel={lessLabel}
      >
        <Minus size={form.stepper.icon} strokeWidth={1.8} color={colors.text} />
      </Pressable>
      <TextInput
        style={styles.value}
        value={String(value)}
        onChangeText={(text) => onChange(clamp(Number(text.replace(/[^0-9]/g, '')) || min))}
        keyboardType="number-pad"
        selectTextOnFocus
        accessibilityLabel={valueLabel}
      />
      <Pressable
        style={styles.button}
        onPress={() => onChange(clamp(value + 1))}
        accessibilityRole="button"
        accessibilityLabel={moreLabel}
      >
        <Plus size={form.stepper.icon} strokeWidth={1.8} color={colors.text} />
      </Pressable>
      {suffix !== undefined && <Text style={styles.suffix}>{suffix}</Text>}
    </View>
  );
};

const createStyles = ({ kawal }: AppTheme) => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: kawal.space.s8 },
  button: {
    width: kawal.form.stepper.button,
    height: kawal.form.stepper.button,
    borderRadius: kawal.radius.pill,
    borderWidth: kawal.border.thin,
    borderColor: kawal.colors.line,
    backgroundColor: kawal.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: {
    width: kawal.form.stepper.value,
    height: kawal.form.stepper.button,
    borderRadius: kawal.radius.sm,
    borderWidth: kawal.border.thin,
    borderColor: kawal.colors.line,
    backgroundColor: kawal.colors.surface,
    textAlign: 'center',
    padding: 0,
    fontFamily: kawal.fonts.title,
    fontSize: kawal.form.stepper.number,
    color: kawal.colors.text,
  },
  suffix: { ...kawal.text.bodySmall, color: kawal.colors.textMuted, flexShrink: 1 },
});
