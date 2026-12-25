import { useMemo } from 'react';
import { Animated } from 'react-native';
import { useDeviceTier } from './useDeviceTier.ts';

export type ModalAnimation = 'none' | 'slide' | 'fade';

export function useMotion() {
  const { capabilities } = useDeviceTier();
  const scale = capabilities.motionScale;
  const tactile = capabilities.tactilePressEnabled;

  return useMemo(
    () => ({
      enabled: scale > 0,
      tactile,
      ms: (base: number) => Math.round(base * scale),
      spring: (
        value: Animated.Value,
        toValue: number,
        config: { friction?: number; tension?: number } = {}
      ): Animated.CompositeAnimation =>
        scale > 0
          ? Animated.spring(value, { toValue, useNativeDriver: true, ...config })
          : Animated.timing(value, { toValue, duration: 0, useNativeDriver: true }),
      modalAnimation: (type: Exclude<ModalAnimation, 'none'>): ModalAnimation =>
        scale > 0 ? type : 'none',
    }),
    [scale, tactile]
  );
}
