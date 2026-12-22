import { mondayOf, weeksSince } from './time.ts';

export function alignValidFrom(
  currentValidFrom: string,
  startDate: string | undefined,
  intervalWeeks: number,
  today: string
): string {
  const target = startDate ?? (currentValidFrom < today ? currentValidFrom : today);
  const interval = Math.max(1, intervalWeeks || 1);
  const offset = weeksSince(mondayOf(currentValidFrom), target);
  const remainder = ((offset % interval) + interval) % interval;
  if (remainder === 0) return target;

  const daysAhead = (interval - remainder) * 7;
  const end = new Date(`${mondayOf(target)}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() + daysAhead);
  return end.toISOString().slice(0, 10);
}
