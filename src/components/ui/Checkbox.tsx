import React from 'react';
import { Pressable, View, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { THEME } from '../../theme/tokens.ts';

export interface CheckboxProps {
  checked: boolean;
  onToggle: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Checkbox Neo-Brutalist 20x20px.
 * Master Plan §10.4: Kotak persegi 20x20px dengan border 2px solid Ink.
 * Saat aktif (checked), bertransisi ke warna Mint (#A9D9C3) dengan tanda centang tegas.
 */
export const Checkbox: React.FC<CheckboxProps> = ({
  checked,
  onToggle,
  disabled = false,
  style,
}) => {
  return (
    <Pressable
      onPress={onToggle}
      disabled={disabled}
      hitSlop={12} // Meningkatkan area sentuh agar nyaman di mobile
      style={[
        styles.box,
        {
          backgroundColor: checked ? THEME.colors.mint : THEME.colors.surfacePure,
          borderColor: THEME.colors.ink,
        },
        style,
      ]}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
    >
      {checked && (
        <View style={styles.checkMarkContainer}>
          {/* Custom SVG-like checkmark using pure View vectors */}
          <View style={styles.checkStemShort} />
          <View style={styles.checkStemLong} />
        </View>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  box: {
    width: 20,
    height: 20,
    borderWidth: THEME.shapes.border.width,
    borderRadius: THEME.shapes.radius.micro,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkMarkContainer: {
    width: 12,
    height: 10,
    position: 'relative',
  },
  checkStemShort: {
    position: 'absolute',
    left: 1,
    top: 5,
    width: 4,
    height: 2.5,
    backgroundColor: THEME.colors.ink,
    transform: [{ rotate: '45deg' }],
  },
  checkStemLong: {
    position: 'absolute',
    left: 3.5,
    top: 3.5,
    width: 8,
    height: 2.5,
    backgroundColor: THEME.colors.ink,
    transform: [{ rotate: '-45deg' }],
  },
});
