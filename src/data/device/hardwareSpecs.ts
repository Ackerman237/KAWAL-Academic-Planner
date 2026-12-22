import type { DeviceHardwareSpecs } from '../../domain/deviceTier.ts';

let cached: DeviceHardwareSpecs | null = null;

export function getHardwareSpecs(): DeviceHardwareSpecs {
  if (cached) return cached;

  let totalMemoryMb: number | undefined;
  try {
    const { requireOptionalNativeModule } = require('expo-modules-core');
    const nativeDevice =
      typeof requireOptionalNativeModule === 'function'
        ? requireOptionalNativeModule('ExpoDevice')
        : null;
    if (nativeDevice) {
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
