import type { ReminderChannel } from './types.ts';

export type ReminderUnit = 'MINUTE' | 'HOUR' | 'DAY' | 'WEEK';

export interface ReminderSpec {
  offsetMin: number;
  channel: ReminderChannel;
}

export const REMINDER_UNIT_MINUTES: Record<ReminderUnit, number> = {
  MINUTE: 1,
  HOUR: 60,
  DAY: 1440,
  WEEK: 10080,
};

export const REMINDER_UNITS: ReminderUnit[] = ['MINUTE', 'HOUR', 'DAY', 'WEEK'];

export const REMINDER_PRESET_OFFSETS: number[] = [0, 10, 30, 60, 180, 1440, 2880, 10080];

export const MAX_REMINDERS_PER_TARGET = 5;

export const MAX_REMINDER_OFFSET_MIN = 4 * 10080;

export function customToOffsetMin(amount: number, unit: ReminderUnit): number | null {
  if (!Number.isInteger(amount) || amount < 1) return null;
  const total = amount * REMINDER_UNIT_MINUTES[unit];
  return total <= MAX_REMINDER_OFFSET_MIN ? total : null;
}

export function decomposeOffset(offsetMin: number): { amount: number; unit: ReminderUnit } {
  for (const unit of ['WEEK', 'DAY', 'HOUR'] as const) {
    const size = REMINDER_UNIT_MINUTES[unit];
    if (offsetMin >= size && offsetMin % size === 0) {
      return { amount: offsetMin / size, unit };
    }
  }
  return { amount: offsetMin, unit: 'MINUTE' };
}

export function sortReminderSpecs(specs: ReminderSpec[]): ReminderSpec[] {
  return [...specs].sort((a, b) => b.offsetMin - a.offsetMin);
}

export function addReminderSpec(specs: ReminderSpec[], spec: ReminderSpec): ReminderSpec[] | null {
  if (specs.length >= MAX_REMINDERS_PER_TARGET) return null;
  if (specs.some((s) => s.offsetMin === spec.offsetMin)) return null;
  return sortReminderSpecs([...specs, spec]);
}

export function removeReminderSpec(specs: ReminderSpec[], offsetMin: number): ReminderSpec[] {
  return specs.filter((s) => s.offsetMin !== offsetMin);
}

export function setReminderSpecChannel(
  specs: ReminderSpec[],
  offsetMin: number,
  channel: ReminderChannel
): ReminderSpec[] {
  return specs.map((s) => (s.offsetMin === offsetMin ? { ...s, channel } : s));
}

export function buildReminderId(targetId: string, offsetMin: number): string {
  return `rem-${targetId}-${offsetMin}`;
}
