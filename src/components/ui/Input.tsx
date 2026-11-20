import React from 'react';
import {
  View,
  TextInput,
  Pressable,
  StyleSheet,
  ViewStyle,
  TextStyle,
  StyleProp,
  TextInputProps,
} from 'react-native';
import { X } from 'lucide-react-native';
import { THEME } from '../../theme/tokens.ts';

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
  return (
    <View style={[styles.container, containerStyle]}>
      {leftIcon && <View style={styles.iconLeft}>{leftIcon}</View>}

      <TextInput
        style={[styles.input, inputStyle]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="rgba(23, 23, 23, 0.45)"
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

const styles = StyleSheet.create({
  container: {
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.surface,
    borderWidth: 2,
    borderColor: THEME.colors.ink,
    borderRadius: 6,
    paddingHorizontal: 12,
    shadowColor: THEME.colors.ink,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    boxShadow: THEME.shadows.sm.boxShadow,
  },
  input: {
    flex: 1,
    height: '100%',
    fontFamily: THEME.typography.fonts.body,
    fontSize: 14,
    color: THEME.colors.ink,
    paddingVertical: 0,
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
    backgroundColor: THEME.overlay.ink(0.08),
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
});
