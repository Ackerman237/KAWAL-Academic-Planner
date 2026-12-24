import React, { useEffect } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSplashDone } from '../../../features/splash/SplashGate.tsx';

/** Jeda sampai tirai splash terangkat, lalu selang antarbagian. */
const START_MS = 350;
const STEP_MS = 110;
const DURATION_MS = 320;
const RISE = 14;

/** Bagian layar yang muncul berurutan sesudah splash buka pertama. */
export const Reveal: React.FC<{ order: number; style?: StyleProp<ViewStyle>; children: React.ReactNode }> = ({
  order,
  style,
  children,
}) => {
  const revealed = useSplashDone();
  const progress = useSharedValue(revealed ? 1 : 0);
  useEffect(() => {
    if (revealed && progress.value === 0) {
      progress.value = withDelay(START_MS + order * STEP_MS, withTiming(1, { duration: DURATION_MS }));
    }
  }, [revealed, order, progress]);
  const animated = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * RISE }],
  }));
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
};
