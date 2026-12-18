import { LayoutAnimation } from 'react-native';
import { deviceTierRepo } from '../../data/repositories/deviceTierRepo.ts';

/**
 * Pembantu gerak NON-hook untuk komponen yang tidak perlu berlangganan perubahan
 * mode (modal, kartu, handler). Membaca kapabilitas terkini saat dipanggil.
 * Untuk animasi berbasis Animated.Value di dalam komponen, pakai `useMotion`.
 */

/** Jenis animasi `Modal` RN; 'none' di mode Hemat Daya. */
export function modalAnimation(type: 'fade' | 'slide'): 'none' | 'fade' | 'slide' {
  return deviceTierRepo.getCapabilities().motionScale > 0 ? type : 'none';
}

/** Efek tekan mekanis (geser ke arah bayangan) aktif atau tidak. */
export function isTactileEnabled(): boolean {
  return deviceTierRepo.getCapabilities().tactilePressEnabled;
}

/** Jalankan LayoutAnimation untuk perubahan berikutnya, kecuali di mode Hemat Daya. */
export function layoutAnimateNext(): void {
  if (deviceTierRepo.getCapabilities().motionScale > 0) {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
  }
}
