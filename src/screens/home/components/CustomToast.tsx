import React, { useEffect, useRef } from 'react';
import { Text, StyleSheet, Animated } from 'react-native';
import { THEME } from '../../../theme/tokens.ts';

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
  durationMs = 2200,
}) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(-20)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          friction: 7,
          useNativeDriver: true,
        }),
      ]).start();

      const timer = setTimeout(() => {
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 0,
            duration: 180,
            useNativeDriver: true,
          }),
          Animated.timing(slideAnim, {
            toValue: -20,
            duration: 180,
            useNativeDriver: true,
          }),
        ]).start(() => {
          onDismiss();
        });
      }, durationMs);

      return () => clearTimeout(timer);
    }
  }, [visible, durationMs, onDismiss, fadeAnim, slideAnim]);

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

const styles = StyleSheet.create({
  toastWrapper: {
    position: 'absolute',
    top: 55, // Mengambang di bagian atas beranda tepat di bawah status header
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 1000,
  },
  toastPill: {
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.ink,
    borderRadius: THEME.shapes.radius.pill,
    paddingVertical: 7,
    paddingHorizontal: 16,
    shadowColor: THEME.colors.ink,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  toastText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 12,
    fontWeight: '800',
    color: THEME.colors.ink,
    textAlign: 'center',
  },
});
