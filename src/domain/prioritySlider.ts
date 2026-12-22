import type { TaskPriority } from './types.ts';

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function pointerToPosition(x: number, width: number, thumbSize: number): number {
  const usable = width - thumbSize;
  if (usable <= 0) return 0;
  return clamp((x - thumbSize / 2) / usable, 0, 1) * 2;
}

export function positionToPriority(position: number): TaskPriority {
  return Math.round(clamp(position, 0, 2)) as TaskPriority;
}
