import React from 'react';
import { StyleSheet } from 'react-native';
import { Check } from 'lucide-react-native';
import { Pressable } from '../KawalPressable.tsx';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';

export interface AppCheckProps {
  checked: boolean;
  onPress: () => void;
  accessibilityLabel: string;
}

/** Centang bulat daftar tugas. */
export const AppCheck: React.FC<AppCheckProps> = ({ checked, onPress, accessibilityLabel }) => {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { colors, tasks, size } = theme.kawal;
  return (
    <Pressable
      onPress={onPress}
      hitSlop={(size.touch - tasks.check) / 2}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={accessibilityLabel}
      style={[styles.base, checked ? styles.checked : styles.idle]}
    >
      {checked && <Check size={tasks.checkIcon} strokeWidth={3} color={colors.onPrimary} />}
    </Pressable>
  );
};

const createStyles = ({ kawal }: AppTheme) => StyleSheet.create({
  base: {
    width: kawal.tasks.check,
    height: kawal.tasks.check,
    borderRadius: kawal.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  idle: { borderWidth: kawal.tasks.checkBorder, borderColor: kawal.colors.textMuted },
  checked: { backgroundColor: kawal.colors.primary },
});
