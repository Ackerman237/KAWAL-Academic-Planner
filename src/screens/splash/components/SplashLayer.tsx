import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

export interface SplashLayerProps {
  /** Waktu splash dalam detik. */
  time: SharedValue<number>;
  /** Worklet: gaya lapisan pada waktu t (opacity, transform, lebar, ...). */
  frame: (t: number) => ViewStyle;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

type Transform = Exclude<ViewStyle['transform'], string | undefined>;

/**
 * Transform berporos di titik (dx, dy) dari pusat lapisan. Dipakai sebagai ganti style
 * transformOrigin, yang membuat pembaruan gaya Reanimated di UI thread berhenti (Android).
 */
export function pivot(dx: number, dy: number, inner: Transform): Transform {
  'worklet';
  return [{ translateX: dx }, { translateY: dy }, ...inner, { translateX: -dx }, { translateY: -dy }] as Transform;
}

/** Satu lapisan splash yang gayanya dihitung dari garis waktu di UI thread. */
export const SplashLayer: React.FC<SplashLayerProps> = ({ time, frame, style, children }) => {
  const animated = useAnimatedStyle(() => frame(time.value));
  return (
    <Animated.View pointerEvents="none" style={[style, animated]}>
      {children}
    </Animated.View>
  );
};
