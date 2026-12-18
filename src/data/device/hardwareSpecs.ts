import type { DeviceHardwareSpecs } from '../../domain/deviceTier.ts';

let cached: DeviceHardwareSpecs | null = null;

/**
 * Membaca spesifikasi hardware HP (RAM) lewat expo-device.
 * Aman dipanggil di test / build lama yang belum memuat modul native:
 * kegagalan membaca mengembalikan {} sehingga deteksi jatuh ke STANDARD.
 * Jumlah core tidak tersedia di React Native, jadi hanya RAM yang dipakai.
 */
export function getHardwareSpecs(): DeviceHardwareSpecs {
  if (cached) return cached;

  let totalMemoryMb: number | undefined;
  try {
    // Cek modul native dulu agar Metro dev-mode tidak memicu RedBox di guardedLoadModule
    // saat build APK belum memuat ExpoDevice.
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { requireOptionalNativeModule } = require('expo-modules-core');
    const nativeDevice =
      typeof requireOptionalNativeModule === 'function'
        ? requireOptionalNativeModule('ExpoDevice')
        : null;
    if (nativeDevice) {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const Device = require('expo-device');
      const bytes = Device?.totalMemory;
      if (typeof bytes === 'number' && bytes > 0) {
        totalMemoryMb = Math.round(bytes / (1024 * 1024));
      }
    }
  } catch {
    totalMemoryMb = undefined;
  }

  cached = totalMemoryMb === undefined ? {} : { totalMemoryMb };
  return cached;
}
