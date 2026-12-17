import { FadeInDown, ZoomIn, useReducedMotion } from 'react-native-reanimated';
import { useDeviceTier } from '../features/device/useDeviceTier.ts';
import { MOTION } from '../theme/tokens.ts';

/**
 * Animasi masuk elemen layar: tegas dan pendek (token MOTION), tanpa membal.
 * Mati di HP ringan (mode performa) dan saat pengguna meminta kurangi gerak.
 * Hasil `undefined` berarti elemen langsung tampil tanpa animasi.
 */
export function useEnterAnimations() {
  const { capabilities } = useDeviceTier();
  const reduce = useReducedMotion();
  const enabled = capabilities.enableAnimations && !reduce;

  return {
    enabled,
    /** Naik dari bawah sambil memudar; urutan `index` memberi jeda bertahap. */
    rise: (index = 0, baseDelay = 0) =>
      enabled
        ? FadeInDown.duration(MOTION.duration.slow).delay(
            baseDelay + Math.min(index, MOTION.staggerMaxItems) * MOTION.stagger * 2
          )
        : undefined,
    /** Membesar cepat dari tengah, untuk bentuk, ikon, dan lencana. */
    pop: (delay = 0) =>
      enabled ? ZoomIn.duration(MOTION.duration.base).delay(delay) : undefined,
  };
}
