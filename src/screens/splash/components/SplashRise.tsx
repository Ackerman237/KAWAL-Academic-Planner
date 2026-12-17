import React from 'react';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import type { StyleProp, ViewStyle } from 'react-native';
import { seg, type Bezier, type Seg } from '../../../domain/splashTimeline.ts';

export interface SplashRiseProps {
  /** Waktu splash dalam detik (digerakkan satu shared value dari layar). */
  time: SharedValue<number>;
  timing: Seg;
  ease: Bezier;
  /** Jarak naik dalam piksel (positif = mulai dari bawah). */
  distance: number;
  /** false untuk lapisan opak seperti shutter. */
  fade?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

/** Elemen yang naik dari bawah sambil memudar masuk, mengikuti garis waktu splash. */
export const SplashRise: React.FC<SplashRiseProps> = ({
  time,
  timing,
  ease,
  distance,
  fade = true,
  style,
  children,
}) => {
  const animatedStyle = useAnimatedStyle(() => {
    const p = seg(time.value, timing, ease);
    return {
      opacity: fade ? p : 1,
      transform: [{ translateY: (1 - p) * distance }],
    };
  });
  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
};
