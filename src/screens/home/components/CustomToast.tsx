import React, { useEffect, useRef } from 'react';
import { Text, StyleSheet, Animated } from 'react-native';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { useMotion } from '../../../features/device/useMotion.ts';
import { useNavBar } from '../../../components/ui/useNavBar.ts';

export interface CustomToastProps {
  visible: boolean;
  message: string;
  onDismiss: () => void;
  durationMs?: number;
}

export const CustomToast: React.FC<CustomToastProps> = ({
  visible,
  message,
  onDismiss,
  durationMs = 2000,
}) => {
  const styles = useThemedStyles(createStyles);
  const motion = useMotion();
  const { clearance } = useNavBar();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  useEffect(() => {
    if (visible) {
      fadeAnim.setValue(0);
      slideAnim.setValue(30);

      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: motion.ms(180),
          useNativeDriver: true,
        }),
        motion.spring(slideAnim, 0, { friction: 8 }),
      ]).start();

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

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.wrap,
        { bottom: clearance, opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
      ]}
    >
      <Text style={styles.pill} accessibilityLiveRegion="polite">{message}</Text>
    </Animated.View>
  );
};

const createStyles = ({ kawal }: AppTheme) => StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: kawal.space.s20,
    right: kawal.space.s20,
    alignItems: 'center',
    zIndex: 1000,
  },
  pill: {
    ...kawal.text.chip,
    color: kawal.colors.text,
    backgroundColor: kawal.colors.surface,
    borderWidth: kawal.border.thin,
    borderColor: kawal.colors.line,
    borderRadius: kawal.radius.pill,
    paddingVertical: kawal.space.s8,
    paddingHorizontal: kawal.space.s16,
    boxShadow: kawal.shadows.floating.boxShadow,
    textAlign: 'center',
    overflow: 'hidden',
  },
});
