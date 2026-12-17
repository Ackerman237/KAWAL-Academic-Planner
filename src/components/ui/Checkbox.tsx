import { isTactileEnabled } from '../../features/device/motion.ts';
import { playSound } from '../../features/sound/soundEngine.ts';
import React, { useState } from 'react';
import { Pressable, View, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { THEME } from '../../theme/tokens.ts';

export interface CheckboxProps {
  checked: boolean;
  onToggle: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/**
 * Checkbox Neo-Brutalist 20x20px.
 * Master Plan §10.4 & design-refs/code/tugas.html:
 * Kotak persegi 20x20px dengan border 2px solid Ink, active translate-1px,
 * dan bertransisi ke warna Mint (#A9D9C3) dengan tanda centang tegas saat aktif.
 */
export const Checkbox: React.FC<CheckboxProps> = ({
  checked,
  onToggle,
  disabled = false,
  style,
  accessibilityLabel = 'Tandai selesai',
}) => {
  const [isPressed, setIsPressed] = useState(false);

  return (
    <Pressable
      onPress={() => {
        playSound('tap');
        onToggle();
      }}
      disabled={disabled}
      onPressIn={() => setIsPressed(isTactileEnabled())}
      onPressOut={() => setIsPressed(false)}
      hitSlop={12} // Meningkatkan area sentuh agar nyaman di mobile
      style={[
        styles.box,
        {
          backgroundColor: checked ? THEME.colors.mint : THEME.colors.surfacePure,
          borderColor: THEME.colors.line,
          transform: isPressed
            ? [{ translateX: 1 }, { translateY: 1 }]
            : [{ translateX: 0 }, { translateY: 0 }],
        },
        style,
      ]}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={accessibilityLabel}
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
