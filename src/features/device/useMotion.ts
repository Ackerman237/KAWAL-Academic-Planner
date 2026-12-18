import { useMemo } from 'react';
import { Animated } from 'react-native';
import { useDeviceTier } from './useDeviceTier.ts';

export type ModalAnimation = 'none' | 'slide' | 'fade';

/**
 * Gerak (animasi) mengikuti Mode Performa HP.
 * - `ms(base)`: skala durasi token gerak (0 di mode Hemat Daya).
 * - `enabled`: false bila animasi dimatikan (Hemat Daya).
 * - `tactile`: efek tekan mekanis kartu/tombol aktif.
 * - `modalAnimation(type)`: jenis animasi `Modal` bawaan RN, 'none' di Hemat Daya.
 * Objek hasil stabil selama mode tidak berubah, aman dipakai di dependency hook.
 */
export function useMotion() {
  const { capabilities } = useDeviceTier();
  const scale = capabilities.motionScale;
  const tactile = capabilities.tactilePressEnabled;

  return useMemo(
    () => ({
      enabled: scale > 0,
      tactile,
      ms: (base: number) => Math.round(base * scale),
      /** Spring native-driver; jadi lompatan instan (durasi 0) di mode Hemat Daya. */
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
