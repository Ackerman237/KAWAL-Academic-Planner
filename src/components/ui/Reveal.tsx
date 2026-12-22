import React, { useEffect } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useDeviceTier } from '../../features/device/useDeviceTier.ts';
import { MOTION } from '../../theme/tokens.ts';

export type RevealKind = 'rise' | 'pop' | 'none';

export interface RevealProps {
  kind?: RevealKind;
  index?: number;
  delay?: number;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

const RISE_DISTANCE = 16;
const POP_FROM_SCALE = 0.6;

export const Reveal: React.FC<RevealProps> = ({
  kind = 'rise',
  index = 0,
  delay = 0,
  style,
  children,
}) => {
  const { capabilities } = useDeviceTier();
  const reduce = useReducedMotion();
  const animate = kind !== 'none' && capabilities.enableAnimations && !reduce;
  const progress = useSharedValue(animate ? 0 : 1);

  useEffect(() => {
    if (!animate) {
      progress.value = 1;
      return;
    }
    const wait = delay + Math.min(index, MOTION.staggerMaxItems) * MOTION.stagger * 2;
    progress.value = withDelay(
      wait,
      withTiming(1, {
        duration: kind === 'pop' ? MOTION.duration.base : MOTION.duration.slow,
        easing: Easing.out(Easing.cubic),
      })
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => {
    const p = progress.value;
    if (kind === 'pop') {
      return { opacity: p, transform: [{ scale: POP_FROM_SCALE + (1 - POP_FROM_SCALE) * p }] };
    }
    if (kind === 'rise') {
      return { opacity: p, transform: [{ translateY: (1 - p) * RISE_DISTANCE }] };
    }
    return { opacity: 1 };
  });

  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
};
