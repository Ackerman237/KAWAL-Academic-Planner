export type DeviceTier = 'LOW_END' | 'STANDARD' | 'HIGH_END';
export type DeviceTierPreference = DeviceTier | 'AUTO';

export interface DeviceHardwareSpecs {
  totalMemoryMb?: number;
  processorCount?: number;
}

export interface DeviceCapabilities {
  tier: DeviceTier;
  enableAnimations: boolean;
  sheetDuration: {
    in: number;
    out: number;
  };
  tactilePressEnabled: boolean;
  /** Pengali durasi animasi (0 = tanpa animasi). */
  motionScale: number;
  shadowComplexity: 'SIMPLE' | 'FULL';
  maxCachedOccurrences: number;
}

/**
 * Mendeteksi tier perangkat berdasarkan spesifikasi hardware.
 * - LOW_END: RAM < 3500MB (misal HP 2GB/3GB) atau CPU core <= 4.
 * - STANDARD: RAM 3500MB - 6000MB (HP 4GB/6GB kelas menengah).
 * - HIGH_END: RAM > 6000MB (HP 8GB+ flagship/mid-high).
 */
export function detectHardwareTier(specs: DeviceHardwareSpecs = {}): DeviceTier {
  const mem = specs.totalMemoryMb;
  const cores = specs.processorCount;

  if (mem !== undefined && mem < 3500) {
    return 'LOW_END';
  }
  if (cores !== undefined && cores <= 4) {
    return 'LOW_END';
  }
  if (mem !== undefined && mem > 6000) {
    return 'HIGH_END';
  }
  return 'STANDARD';
}

/**
 * Menyelesaikan kapabilitas perangkat berdasarkan spesifikasi hardware dan preferensi pengguna.
 */
export function resolveDeviceCapabilities(
  specs: DeviceHardwareSpecs = {},
  userPreference: DeviceTierPreference = 'AUTO'
): DeviceCapabilities {
  const effectiveTier: DeviceTier =
    userPreference === 'AUTO' ? detectHardwareTier(specs) : userPreference;

  switch (effectiveTier) {
    case 'LOW_END':
      return {
        tier: 'LOW_END',
        enableAnimations: false,
        sheetDuration: { in: 0, out: 0 },
        tactilePressEnabled: false,
        motionScale: 0,
        shadowComplexity: 'SIMPLE',
        maxCachedOccurrences: 14,
      };
    case 'STANDARD':
      return {
        tier: 'STANDARD',
        enableAnimations: true,
        sheetDuration: { in: 150, out: 100 },
        tactilePressEnabled: true,
        motionScale: 1,
        shadowComplexity: 'FULL',
        maxCachedOccurrences: 30,
      };
    case 'HIGH_END':
    default:
      return {
        tier: 'HIGH_END',
        enableAnimations: true,
        sheetDuration: { in: 200, out: 150 },
        tactilePressEnabled: true,
        motionScale: 1.25,
        shadowComplexity: 'FULL',
        maxCachedOccurrences: 60,
      };
  }
}
