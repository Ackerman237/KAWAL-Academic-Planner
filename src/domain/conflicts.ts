import type { TimeSpan } from './types.ts';

export function overlaps(a: TimeSpan, b: TimeSpan): boolean {
  return a.startMin < b.endMin && b.startMin < a.endMin;
}
