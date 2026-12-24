import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';
import { Check } from 'lucide-react-native';
import { Pressable } from '../KawalPressable.tsx';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';

export interface AppSquareCheckProps {
  label: string;
  checked: boolean;
  onPress: () => void;
  labelStyle?: StyleProp<TextStyle>;
}

/** Kotak centang form dengan label, mis. "Tanpa jam (sepanjang hari)". */
export const AppSquareCheck: React.FC<AppSquareCheckProps> = ({ label, checked, onPress, labelStyle }) => {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { colors, form, size } = theme.kawal;
  return (
    <Pressable
      onPress={onPress}
      hitSlop={(size.touch - form.check.size) / 2}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      style={styles.row}
    >
      <View style={[styles.box, checked && styles.checked]}>
        {checked && <Check size={form.check.icon} strokeWidth={3} color={colors.onPrimary} />}
      </View>
      <Text style={[styles.label, labelStyle]}>{label}</Text>
    </Pressable>
  );
};

const createStyles = ({ kawal }: AppTheme) => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  box: {
    width: kawal.form.check.size,
    height: kawal.form.check.size,
    borderRadius: kawal.form.check.radius,
    borderWidth: kawal.border.strong,
    borderColor: kawal.colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checked: { backgroundColor: kawal.colors.primary, borderColor: kawal.colors.primary },
  label: { ...kawal.text.bodyMedium, color: kawal.colors.text },
});
