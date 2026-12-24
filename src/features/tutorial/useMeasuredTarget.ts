import { useEffect, useState, type RefObject } from 'react';
import type { TutorialTargetId } from '../../domain/tutorial.ts';
import { measureTutorialTarget, type MeasurableTarget, type TargetRect } from './tutorialTargets.ts';

const SETTLE_MS = 120;
const FOLLOW_MS = 600;
const GIVE_UP_MS = 1500;

export interface MeasuredTarget {
  key: string;
  /** `null`: tidak satu pun sasarannya ada di layar. */
  found: { id: TutorialTargetId; rect: TargetRect } | null;
}

const isClose = (a: TargetRect, b: TargetRect) =>
  Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1 && Math.abs(a.width - b.width) < 1 && Math.abs(a.height - b.height) < 1;

/**
 * Posisi sasaran pertama yang ada di layar, relatif terhadap `origin`. Menunggu sampai diam (layar
 * masih beranimasi masuk), lalu tetap diikuti. `null` selama belum diketahui.
 */
export function useMeasuredTarget(
  key: string | null,
  targets: readonly TutorialTargetId[],
  origin: RefObject<MeasurableTarget>
): MeasuredTarget | null {
  const [result, setResult] = useState<MeasuredTarget | null>(null);
  const names = targets.join(' ');

  useEffect(() => {
    if (key === null) return;
    const started = Date.now();
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    let last: { id: TutorialTargetId; rect: TargetRect } | null = null;
    let settled = false;

    const run = async () => {
      let current: typeof last = null;
      for (const id of names.split(' ') as TutorialTargetId[]) {
        const rect = await measureTutorialTarget(id, origin.current);
        if (rect) {
          current = { id, rect };
          break;
        }
      }
      if (cancelled) return;
      const same = current !== null && last !== null && current.id === last.id && isClose(current.rect, last.rect);
      if (same && !settled) {
        settled = true;
        setResult({ key, found: current });
      } else if (!same && settled) {
        settled = false;
      } else if (!current && Date.now() - started > GIVE_UP_MS) {
        setResult({ key, found: null });
        return;
      }
      last = current;
      timer = setTimeout(run, settled ? FOLLOW_MS : SETTLE_MS);
    };
    void run();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [key, names, origin]);

  return result?.key === key ? result : null;
}
