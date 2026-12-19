import type { TaskPriority } from './types.ts';

/**
 * Logika murni slider prioritas tiga posisi.
 * Posisi kontinu 0..2: 0 = Rendah, 1 = Sedang, 2 = Tinggi.
 */

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Titik sentuh (px dari tepi kiri trek) → posisi kontinu 0..2.
 * Pusat jempol bergerak di antara thumbSize/2 dan width - thumbSize/2.
 */
export function pointerToPosition(x: number, width: number, thumbSize: number): number {
  const usable = width - thumbSize;
  if (usable <= 0) return 0;
  return clamp((x - thumbSize / 2) / usable, 0, 1) * 2;
}

/** Posisi kontinu → prioritas terdekat (snap). */
export function positionToPriority(position: number): TaskPriority {
  return Math.round(clamp(position, 0, 2)) as TaskPriority;
}
