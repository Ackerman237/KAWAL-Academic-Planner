import React from 'react';
import { View, TextInput, StyleSheet, ViewStyle, TextStyle, StyleProp, TextInputProps } from 'react-native';
import { Pressable } from './KawalPressable.tsx';
import { X } from 'lucide-react-native';
import type { AppTheme } from '../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';

export interface InputProps extends Omit<TextInputProps, 'style'> {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  onClear?: () => void;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
}

/**
 * Input Komponen Neo-Brutalist Reusable.
 * Border 2px solid Ink, radius 6px, font Inter, sentuhan responsif.
 */
export const Input: React.FC<InputProps> = ({
  value,
  onChangeText,
  placeholder,
  leftIcon,
  rightIcon,
  onClear,
  containerStyle,
  inputStyle,
  accessibilityLabel,
  ...rest
}) => {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const isMultiline = rest.multiline === true;
  return (
    <View style={[styles.container, isMultiline && styles.containerMultiline, containerStyle]}>
      {leftIcon && <View style={styles.iconLeft}>{leftIcon}</View>}

      <TextInput
        style={[styles.input, isMultiline && styles.inputMultiline, inputStyle]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={THEME.colors.mutedFaint}
        accessibilityLabel={accessibilityLabel ?? placeholder}
        autoCorrect={false}
        spellCheck={false}
        autoComplete="off"
        importantForAutofill="no"
        {...rest}
      />

      {onClear && value.length > 0 && (
        <Pressable
          style={styles.clearButton}
          onPress={onClear}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Hapus teks"
        >
          <X size={16} color={THEME.colors.ink} strokeWidth={2.5} />
        </Pressable>
      )}

      {rightIcon && !onClear && <View style={styles.iconRight}>{rightIcon}</View>}
    </View>
  );
};

const createStyles = (THEME: AppTheme) => StyleSheet.create({
  container: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.surface,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    borderRadius: THEME.shapes.radius.input,
    paddingHorizontal: 16,
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    boxShadow: THEME.shadows.sm.boxShadow,
  },
  containerMultiline: {
    height: undefined,
    minHeight: 104,
    alignItems: 'flex-start',
    paddingVertical: 14,
  },
  input: {
    flex: 1,
    height: '100%',
    fontFamily: THEME.typography.fonts.body,
    fontSize: THEME.typography.sizes.bodyLg.fontSize,
    color: THEME.colors.ink,
    paddingVertical: 0,
    paddingHorizontal: 0,
  },
  inputMultiline: {
    height: undefined,
    minHeight: 76,
    textAlignVertical: 'top',
  },
  iconLeft: {
    marginRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconRight: {
    marginLeft: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: THEME.overlay.tint(0.08),
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
});
