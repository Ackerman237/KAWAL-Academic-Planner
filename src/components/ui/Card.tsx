import { isTactileEnabled } from '../../features/device/motion.ts';
import { playSound } from '../../features/sound/soundEngine.ts';
import React, { useState } from 'react';
import { View, Pressable, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { THEME } from '../../theme/tokens.ts';

export interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  shadowColor?: string;
  shadowOffset?: { width: number; height: number };
  backgroundColor?: string;
}

export interface PressableCardProps extends CardProps {
  onPress?: () => void;
  disabled?: boolean;
  accessibilityRole?: any;
  accessibilityLabel?: string;
}

/**
 * Card Neo-Brutalist Statis.
 * Master Plan §10.4: Menggunakan layer View Ink di belakang kartu untuk
 * memastikan hard shadow offset 3x3 konsisten di Android & iOS tanpa blur.
 */
export const Card: React.FC<CardProps> = ({
  children,
  style,
  shadowColor = THEME.colors.shadow,
  shadowOffset = THEME.shadows.card,
  backgroundColor = THEME.colors.surface,
}) => {
  return (
    <View style={styles.container}>
      {/* Layer Bayangan Keras (Offset View) */}
      <View
        style={[
          styles.shadowLayer,
          {
            backgroundColor: shadowColor,
            top: shadowOffset.height,
            left: shadowOffset.width,
            borderRadius: THEME.shapes.radius.card,
          },
        ]}
      />
      {/* Layer Konten Kartu */}
      <View
        style={[
          styles.cardContent,
          {
            backgroundColor,
            borderColor: THEME.colors.line,
            borderRadius: THEME.shapes.radius.card,
          },
          style,
        ]}
      >
        {children}
      </View>
    </View>
  );
};

/**
 * PressableCard Neo-Brutalist Interaktif.
 * Memberikan efek kompresi mekanis: bergeser ke posisi bayangan saat ditekan.
 */
export const PressableCard: React.FC<PressableCardProps> = ({
  children,
  style,
  onPress,
  disabled = false,
  accessibilityRole,
  accessibilityLabel,
  shadowColor = THEME.colors.shadow,
  shadowOffset = THEME.shadows.card,
  backgroundColor = THEME.colors.surface,
}) => {
  const [isPressed, setIsPressed] = useState(false);

  return (
    <View style={styles.container}>
      {/* Layer Bayangan Keras */}
      <View
        style={[
          styles.shadowLayer,
          {
            backgroundColor: shadowColor,
            top: shadowOffset.height,
            left: shadowOffset.width,
            borderRadius: THEME.shapes.radius.card,
          },
        ]}
      />
      {/* Tombol Kartu dengan Offset Dinamis saat Ditekan */}
      <Pressable
        onPress={() => {
          playSound('tap');
          onPress?.();
        }}
        disabled={disabled}
        accessibilityRole={accessibilityRole}
        accessibilityLabel={accessibilityLabel}
        onPressIn={() => setIsPressed(isTactileEnabled())}
        onPressOut={() => setIsPressed(false)}
        style={[
          styles.cardContent,
          {
            backgroundColor,
            borderColor: THEME.colors.line,
            borderRadius: THEME.shapes.radius.card,
            transform: isPressed
              ? [{ translateX: shadowOffset.width }, { translateY: shadowOffset.height }]
              : [{ translateX: 0 }, { translateY: 0 }],
          },
          style,
        ]}
      >
        {children}
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    marginRight: THEME.shadows.card.width,
    marginBottom: THEME.shadows.card.height,
  },
  shadowLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  cardContent: {
    borderWidth: THEME.shapes.border.width,
    padding: THEME.spacing.lg,
  },
});
