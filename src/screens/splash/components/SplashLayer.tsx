import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

export interface SplashLayerProps {
  time: SharedValue<number>;
  frame: (t: number) => ViewStyle;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

type Transform = Exclude<ViewStyle['transform'], string | undefined>;

export function pivot(dx: number, dy: number, inner: Transform): Transform {
  'worklet';
  return [{ translateX: dx }, { translateY: dy }, ...inner, { translateX: -dx }, { translateY: -dy }] as Transform;
}

export const SplashLayer: React.FC<SplashLayerProps> = ({ time, frame, style, children }) => {
  const animated = useAnimatedStyle(() => frame(time.value));
  return (
    <Animated.View pointerEvents="none" style={[style, animated]}>
      {children}
    </Animated.View>
  );
};
