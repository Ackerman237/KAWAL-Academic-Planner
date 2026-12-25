export type VolumeStream = 'alarm' | 'notification';

export const VOLUME_STREAMS: VolumeStream[] = ['alarm', 'notification'];

export interface VolumeLevel {
  value: number;
  min: number;
  max: number;
}

export interface DeviceVolumes extends Record<VolumeStream, VolumeLevel> {
  /** HP sedang mode getar atau senyap, jadi notifikasi tidak berbunyi. */
  silenced: boolean;
}

/** Bagian penggeser yang terisi, 0 sampai 1. */
export function sliderFraction({ value, min, max }: VolumeLevel): number {
  if (max <= min) return 0;
  return Math.min(1, Math.max(0, (value - min) / (max - min)));
}

/** Tingkat terdekat dari titik `x` di penggeser selebar `width`. */
export function sliderValueAt(x: number, width: number, min: number, max: number): number {
  if (width <= 0) return min;
  return Math.round(min + Math.min(1, Math.max(0, x / width)) * (max - min));
}

export const volumePercent = ({ value, max }: VolumeLevel): number => (max > 0 ? Math.round((value / max) * 100) : 0);
