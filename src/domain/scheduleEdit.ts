import type { Event, EventException } from './types.ts';
import { overlaps } from './conflicts.ts';
import { sessionExceptionId } from './session.ts';
import { mondayOf, weeksSince } from './time.ts';

// "Ubah jadwal" berlaku mulai hari ini: jadwal lama ditutup kemarin dan penggantinya
// memakai id `<akar>@<tanggal ubah>`, sehingga riwayat tetap seperti aslinya.
const MARK = '@';

export function seriesRootId(id: string): string {
  return id.split(MARK)[0]!;
}

const revision = (id: string) => id.split(MARK)[1] ?? '';

/** Buang versi lama yang sudah diganti, untuk daftar jadwal dan cek bentrok. */
export function currentEvents<T extends { id: string; deletedAt?: number }>(events: T[]): T[] {
  const latest = new Map<string, string>();
  for (const event of events) {
    if (event.deletedAt) continue;
    const root = seriesRootId(event.id);
    const seen = latest.get(root);
    if (seen === undefined || revision(event.id) > seen) latest.set(root, revision(event.id));
  }
  return events.filter((event) => !event.deletedAt && latest.get(seriesRootId(event.id)) === revision(event.id));
}

/** Jadwal mingguan lain yang jamnya bertabrakan. */
export function findWeeklyConflict(
  events: Event[],
  target: { weekday: number; startMin: number; endMin: number },
  today: string,
  editedId?: string
): Event | null {
  if (target.endMin <= target.startMin) return null;
  const root = editedId === undefined ? undefined : seriesRootId(editedId);
  return (
    currentEvents(events).find(
      (event) =>
        event.repeat === 'WEEKLY' &&
        event.weekday === target.weekday &&
        seriesRootId(event.id) !== root &&
        !(event.validUntil && event.validUntil < today) &&
        overlaps(target, event)
    ) ?? null
  );
}

function shiftDate(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year!, month! - 1, day! + days)).toISOString().slice(0, 10);
}

export interface ScheduleEditPlan {
  /** Disimpan menimpa jadwal yang ada. */
  update?: Event;
  /** Jadwal lama yang ditutup, bila riwayatnya harus dipertahankan. */
  end?: Event;
  insert?: Event;
  removeExceptions: EventException[];
  addExceptions: EventException[];
}

/** `next` berisi isian form dengan id jadwal lama. */
export function planScheduleEdit(
  old: Event,
  next: Event,
  exceptions: EventException[],
  today: string
): ScheduleEditPlan {
  const samePattern =
    old.repeat === next.repeat &&
    old.weekday === next.weekday &&
    old.intervalWeeks === next.intervalWeeks &&
    old.date === next.date;
  const upcoming = exceptions.filter((x) => x.eventId === old.id && x.date >= today);
  const hasHistory =
    old.repeat === 'WEEKLY' &&
    !!old.validFrom &&
    old.validFrom < today &&
    !(old.validUntil && old.validUntil < today);

  if (!hasHistory) {
    return { update: next, removeExceptions: samePattern ? [] : upcoming, addExceptions: [] };
  }

  let validFrom: string | undefined;
  if (next.repeat === 'WEEKLY') {
    validFrom = today;
    // Jaga giliran "tiap 2 minggu" supaya tidak bergeser ke minggu yang salah.
    const interval = Math.max(1, next.intervalWeeks);
    if (interval === old.intervalWeeks && weeksSince(mondayOf(old.validFrom!), today) % interval !== 0) {
      validFrom = shiftDate(mondayOf(today), 7);
    }
  }
  const id = `${seriesRootId(old.id)}${MARK}${today}`;

  return {
    end: { ...old, validUntil: shiftDate(today, -1), updatedAt: next.updatedAt },
    insert: { ...next, id, validFrom, createdAt: next.updatedAt },
    removeExceptions: upcoming,
    // Pertemuan yang sudah dibatalkan atau dipindah tetap berlaku selama polanya sama.
    addExceptions: samePattern
      ? upcoming.map((x) => ({ ...x, id: sessionExceptionId(id, x.date), eventId: id }))
      : [],
  };
}
