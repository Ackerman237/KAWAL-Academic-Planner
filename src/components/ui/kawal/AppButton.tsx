import React from 'react';
import { StyleSheet, Text, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { Pressable } from '../KawalPressable.tsx';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';

export type AppButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'dangerOutline';
export type AppButtonSize = 'lg' | 'md' | 'sm';

export interface AppButtonProps {
  title: string;
  onPress: () => void;
  variant?: AppButtonVariant;
  size?: AppButtonSize;
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
}

export const AppButton: React.FC<AppButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'lg',
  disabled = false,
  icon,
  style,
  labelStyle,
}) => {
  const styles = useThemedStyles(createStyles);
  const filled = variant === 'primary' || variant === 'danger';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={[styles.base, styles[size], styles[variant], disabled && styles.disabled, style]}
    >
      {icon}
      <Text style={[size === 'sm' ? styles.labelSmall : styles.label, filled ? styles.onFill : styles.onSurface, variant === 'outline' && styles.onOutline, variant === 'dangerOutline' && styles.onDangerOutline, labelStyle]}>
        {title}
      </Text>
    </Pressable>
  );
};

const createStyles = ({ kawal }: AppTheme) => StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: kawal.space.s8,
    borderRadius: kawal.radius.pill,
    paddingHorizontal: kawal.space.s16,
  },
  lg: { paddingVertical: 15 },
  md: { paddingVertical: 14 },
  sm: { paddingVertical: kawal.space.s12 },
  primary: { backgroundColor: kawal.colors.primary },
  danger: { backgroundColor: kawal.colors.danger },
  secondary: {
    backgroundColor: kawal.colors.surface,
    borderWidth: kawal.border.thin,
    borderColor: kawal.colors.line,
  },
  outline: {
    backgroundColor: kawal.colors.surface,
    borderWidth: kawal.border.strong,
    borderColor: kawal.colors.primary,
  },
  dangerOutline: {
    borderWidth: kawal.border.strong,
    borderColor: kawal.colors.danger,
  },
  onDangerOutline: { color: kawal.colors.danger },
  onOutline: { color: kawal.colors.primary },
  // Keadaan nonaktif belum ada di desain; opasitas sama dengan kartu "Telah selesai".
  disabled: { opacity: 0.65 },
  label: kawal.text.button,
  labelSmall: kawal.text.buttonSmall,
  onFill: { color: kawal.colors.onPrimary },
  onSurface: { color: kawal.colors.text },
});
