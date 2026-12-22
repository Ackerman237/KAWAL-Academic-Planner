import { useEffect, useRef, type RefObject } from 'react';

type TargetRef = { readonly current: MeasurableTarget | null };
import type { TutorialTargetId } from '../../domain/tutorial.ts';

export interface MeasurableTarget {
  measureInWindow(callback: (x: number, y: number, width: number, height: number) => void): void;
}

export interface TargetRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const targets = new Map<TutorialTargetId, TargetRef>();

export function registerTutorialTarget(
  id: TutorialTargetId,
  ref: TargetRef
): () => void {
  targets.set(id, ref);
  return () => {
    if (targets.get(id) === ref) targets.delete(id);
  };
}

export function useTutorialTarget<T extends MeasurableTarget>(id: TutorialTargetId): RefObject<T> {
  const ref = useRef<T>(null);
  useEffect(() => registerTutorialTarget(id, ref), [id]);
  return ref;
}

function measure(node: MeasurableTarget | null | undefined): Promise<TargetRect | null> {
  return new Promise((resolve) => {
    if (!node) return resolve(null);
    node.measureInWindow((x, y, width, height) => {
      if (!Number.isFinite(x) || !Number.isFinite(y) || width <= 0 || height <= 0) resolve(null);
      else resolve({ x, y, width, height });
    });
  });
}

export async function measureTutorialTarget(
  id: TutorialTargetId,
  origin: MeasurableTarget | null
): Promise<TargetRect | null> {
  const [rect, base] = await Promise.all([measure(targets.get(id)?.current), measure(origin)]);
  if (!rect || !base) return null;
  return { x: rect.x - base.x, y: rect.y - base.y, width: rect.width, height: rect.height };
}

export function inflateRect(rect: TargetRect, by: number): TargetRect {
  return { x: rect.x - by, y: rect.y - by, width: rect.width + by * 2, height: rect.height + by * 2 };
}
