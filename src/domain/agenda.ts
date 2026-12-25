import { isoWeekday } from './time.ts';

export interface AgendaSlot {
  startMin: number;
}

export type AgendaItem<O extends AgendaSlot, T> =
  | { type: 'event'; startMin: number; occurrence: O }
  | { type: 'task'; startMin: number; task: T }
  | { type: 'break'; startMin: number; endMin: number; label: string };

export type TimelineItem<O extends AgendaSlot, T> =
  | AgendaItem<O, T>
  | { type: 'conflict'; startMin: number; endMin: number; occurrences: O[] };

/** Jadwal dan tugas yang mulai sebelum jam ini dilipat ke baris "Dini hari". */
export const EARLY_END_HOUR = 7;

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

/**
 * Kumpulkan jadwal bentrok yang jamnya saling tumpang tindih ke satu kelompok, di posisi
 * anggota pertamanya. Jadwal bentrok yang sendirian (pasangannya tersaring) tetap baris biasa.
 */
export function groupConflicts<
  O extends AgendaSlot & { endMin: number; isConflicted?: boolean; isCancelled?: boolean },
  T,
>(items: AgendaItem<O, T>[]): TimelineItem<O, T>[] {
  type Group = { type: 'conflict'; startMin: number; endMin: number; occurrences: O[] };
  const out: (AgendaItem<O, T> | Group)[] = [];
  let group: Group | null = null;

  for (const item of items) {
    if (item.type !== 'event' || !item.occurrence.isConflicted || item.occurrence.isCancelled) {
      out.push(item);
      continue;
    }
    const occ = item.occurrence;
    if (group && occ.startMin < group.endMin) {
      group.occurrences.push(occ);
      group.endMin = Math.max(group.endMin, occ.endMin);
    } else {
      group = { type: 'conflict', startMin: occ.startMin, endMin: occ.endMin, occurrences: [occ] };
      out.push(group);
    }
  }

  return out.map((item) =>
    item.type === 'conflict' && item.occurrences.length === 1
      ? { type: 'event', startMin: item.startMin, occurrence: item.occurrences[0]! }
      : item,
  );
}

/** Pisahkan isi dini hari. Jeda istirahat tidak pernah dilipat. */
export function splitEarly<I extends { type: string; startMin: number }>(items: I[]): { early: I[]; rest: I[] } {
  const isEarly = (item: I) => item.type !== 'break' && item.startMin < EARLY_END_HOUR * 60;
  return { early: items.filter(isEarly), rest: items.filter((item) => !isEarly(item)) };
}

/** Posisi garis jam sekarang: sebelum isi pertama yang belum mulai. */
export function nowLineIndex(items: { startMin: number }[], nowMinutes: number): number {
  const next = items.findIndex((item) => item.startMin > nowMinutes);
  return next === -1 ? items.length : next;
}

export interface MonthFold {
  /** Jarak gulir dari terbuka penuh sampai tinggal satu minggu. */
  range: number;
  /** Tinggi bagian minggu saat menyusut, termasuk pegangan. */
  closed: number;
  /** Sejauh ini minggu terpilih naik ke baris pertama. */
  lift: number;
}

export function monthFold(
  weekCount: number,
  selectedWeek: number,
  size: { day: number; gap: number; handle: number },
): MonthFold {
  const step = size.day + size.gap;
  const closed = step + size.handle;
  return { range: weekCount * step - size.gap - closed, closed, lift: Math.max(0, selectedWeek) * step };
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
