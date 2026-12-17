import { isTactileEnabled } from '../../features/device/motion.ts';
import { playSound } from '../../features/sound/soundEngine.ts';
import React, { useState } from 'react';
import { View, Pressable, Text, StyleSheet, ViewStyle, TextStyle, StyleProp } from 'react-native';
import { THEME } from '../../theme/tokens.ts';

export type ButtonVariant = 'primary' | 'secondary' | 'danger';
export type ButtonSize = 'md' | 'sm';

export interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

/**
 * Tombol Neo-Brutalist Taktil.
 * Master Plan §10.4: Border 2px solid Ink, hard shadow offset,
 * target sentuh minimal 48dp pada varian default (md).
 */
export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  style,
  textStyle,
  leftIcon,
  rightIcon,
}) => {
  const [isPressed, setIsPressed] = useState(false);

  const shadowOffset = variant === 'primary' ? THEME.shadows.button : THEME.shadows.card;

  const getBackgroundColor = () => {
    if (disabled) return THEME.colors.course.stone;
    switch (variant) {
      case 'primary':
        return THEME.colors.primary;
      case 'danger':
        return THEME.colors.coral;
      case 'secondary':
      default:
        return THEME.colors.surfacePure;
    }
  };

  return (
    <View style={[styles.container, { marginRight: shadowOffset.width, marginBottom: shadowOffset.height }]}>
      {/* Hard Shadow Layer */}
      <View
        style={[
          styles.shadowLayer,
          {
            backgroundColor: THEME.colors.shadow,
            top: shadowOffset.height,
            left: shadowOffset.width,
            borderRadius: THEME.shapes.radius.input,
          },
        ]}
      />
      {/* Interactive Surface */}
      <Pressable
        onPress={() => {
          playSound('tap');
          onPress();
        }}
        disabled={disabled}
        onPressIn={() => setIsPressed(isTactileEnabled())}
        onPressOut={() => setIsPressed(false)}
        style={[
          styles.buttonSurface,
          size === 'md' ? styles.sizeMd : styles.sizeSm,
          {
            backgroundColor: getBackgroundColor(),
            borderRadius: THEME.shapes.radius.input,
            transform: isPressed
              ? [{ translateX: shadowOffset.width }, { translateY: shadowOffset.height }]
              : [{ translateX: 0 }, { translateY: 0 }],
          },
          style,
        ]}
      >
        <View style={styles.contentRow}>
          {leftIcon && <View style={styles.iconContainer}>{leftIcon}</View>}
          <Text
            style={[
              styles.textBase,
              size === 'md' ? styles.textMd : styles.textSm,
              textStyle,
            ]}
          >
            {title}
          </Text>
          {rightIcon && <View style={styles.iconContainerRight}>{rightIcon}</View>}
        </View>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  shadowLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  buttonSurface: {
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sizeMd: {
    minHeight: 48, // Target sentuh minimal 48dp (Master Plan §10.4)
    paddingHorizontal: THEME.spacing.lg,
    paddingVertical: THEME.spacing.md,
  },
  sizeSm: {
    minHeight: 36,
    paddingHorizontal: THEME.spacing.md,
    paddingVertical: THEME.spacing.xs,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    marginRight: THEME.spacing.sm,
  },
  iconContainerRight: {
    marginLeft: THEME.spacing.sm,
  },
  textBase: {
    color: THEME.colors.ink,
    fontWeight: '700',
    textAlign: 'center',
  },
  textMd: {
    fontSize: THEME.typography.sizes.titleSm.fontSize,
    lineHeight: THEME.typography.sizes.titleSm.lineHeight,
  },
  textSm: {
    fontSize: THEME.typography.sizes.labelMd.fontSize,
    lineHeight: THEME.typography.sizes.labelMd.lineHeight,
  },
});
