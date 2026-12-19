import React, { useEffect, useRef } from 'react';
import { Text, StyleSheet, Animated } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { useMotion } from '../../../features/device/useMotion.ts';

export interface CustomToastProps {
  visible: boolean;
  message: string;
  onDismiss: () => void;
  variant?: 'primary' | 'mint' | 'coral' | 'surface';
  durationMs?: number;
}

export const CustomToast: React.FC<CustomToastProps> = ({
  visible,
  message,
  onDismiss,
  variant = 'primary',
  durationMs = 2000,
}) => {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const motion = useMotion();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  useEffect(() => {
    if (visible) {
      fadeAnim.setValue(0);
      slideAnim.setValue(30);

      // Slide-up dari bawah bersamaan dengan fade-in
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: motion.ms(180),
          useNativeDriver: true,
        }),
        motion.spring(slideAnim, 0, { friction: 8 }),
      ]).start();

      // Auto-dismiss setelah durationMs tanpa terganggu oleh re-render parent
      const timer = setTimeout(() => {
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 0,
            duration: motion.ms(180),
            useNativeDriver: true,
          }),
          Animated.timing(slideAnim, {
            toValue: 30,
            duration: motion.ms(180),
            useNativeDriver: true,
          }),
        ]).start(() => {
          onDismissRef.current();
        });
      }, durationMs);

      return () => clearTimeout(timer);
    }
  }, [visible, durationMs, fadeAnim, slideAnim, motion]);

  if (!visible) return null;

  const bg =
    variant === 'mint'
      ? THEME.colors.mint
      : variant === 'coral'
        ? THEME.colors.coral
        : variant === 'surface'
          ? THEME.colors.surface
          : THEME.colors.primary;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.toastWrapper,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <Animated.View style={[styles.toastPill, { backgroundColor: bg }]}>
        <Text style={styles.toastText}>{message}</Text>
      </Animated.View>
    </Animated.View>
  );
};

const createStyles = (THEME: AppTheme) => StyleSheet.create({
  toastWrapper: {
    position: 'absolute',
    bottom: 12, // Tepat di bagian bawah, pas di atas bilah menu navigasi
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 1000,
  },
  toastPill: {
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    borderRadius: THEME.shapes.radius.pill,
    paddingVertical: 7,
    paddingHorizontal: 16,
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
    boxShadow: THEME.shadows.sm.boxShadow,
  },
  toastText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 12,
    fontWeight: '600',
    color: THEME.colors.ink,
    textAlign: 'center',
  },
});
