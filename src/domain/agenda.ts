import { isoWeekday } from './time.ts';

export interface AgendaSlot {
  startMin: number;
}

export type AgendaItem<O extends AgendaSlot, T> =
  | { type: 'event'; startMin: number; occurrence: O }
  | { type: 'task'; startMin: number; task: T }
  | { type: 'break'; startMin: number; endMin: number; label: string };

export interface BreakConfig {
  enabled: boolean;
  startMin: number;
  endMin: number;
  label: string;
  fridaySpecialEnabled: boolean;
  fridayStartMin: number;
  fridayEndMin: number;
}

export function breakFor(date: string, config: BreakConfig): { startMin: number; endMin: number } | null {
  if (!config.enabled) return null;
  const friday = config.fridaySpecialEnabled && isoWeekday(date) === 5;
  return friday
    ? { startMin: config.fridayStartMin, endMin: config.fridayEndMin }
    : { startMin: config.startMin, endMin: config.endMin };
}

function localMinutes(epochMs: number): number {
  const d = new Date(epochMs);
  return d.getHours() * 60 + d.getMinutes();
}

/** Satu linimasa urut jam. Jeda istirahat hanya disisipkan bila hari itu ada jadwal. */
export function buildAgenda<O extends AgendaSlot, T extends { dueAt: number }>(
  occurrences: O[],
  tasks: T[],
  breakSlot: { startMin: number; endMin: number; label: string } | null,
): AgendaItem<O, T>[] {
  const items: AgendaItem<O, T>[] = [
    ...occurrences.map((occurrence) => ({ type: 'event' as const, startMin: occurrence.startMin, occurrence })),
    ...tasks.map((task) => ({ type: 'task' as const, startMin: localMinutes(task.dueAt), task })),
  ];
  if (breakSlot && occurrences.length > 0) items.push({ type: 'break', ...breakSlot });
  return items.sort((a, b) => a.startMin - b.startMin);
}

/** Pindah bulan dengan tanggal yang sama; dibatasi hari terakhir bulan tujuan. */
export function shiftMonth(date: string, offset: number): string {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number];
  const last = new Date(Date.UTC(year, month - 1 + offset + 1, 0));
  last.setUTCDate(Math.min(day, last.getUTCDate()));
  return last.toISOString().slice(0, 10);
}

/** Potong sel bulan menjadi minggu, tanpa minggu yang seluruhnya milik bulan lain. */
export function monthWeeks<C extends { isCurrentMonth: boolean }>(cells: C[]): C[][] {
  const weeks: C[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    const week = cells.slice(i, i + 7);
    if (week.some((c) => c.isCurrentMonth)) weeks.push(week);
  }
  return weeks;
}
