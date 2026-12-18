import type { Event, EventException, Occurrence } from './types.ts';
import { eachDate, isoWeekday, mondayOf, weeksSince } from './time.ts';

/**
 * Mengekspansi jadwal perkuliahan berulang dan kejadian sekali ke dalam daftar kemunculan (occurrences)
 * pada rentang tanggal yang diminta [from, to] (inklusif).
 *
 * Mendukung:
 * - Event sekali jalan (repeat = 'NONE')
 * - Event mingguan (repeat = 'WEEKLY') dengan interval minggu (misal: 1 mingguan, 2 mingguan)
 * - Pengecualian CANCELLED (kelas dibatalkan)
 * - Pengecualian MOVED (kelas dipindah ke tanggal/jam/ruang baru)
 */
export function expandOccurrences(
  events: Event[],
  exceptions: EventException[],
  from: string,
  to: string,
  options?: { includeCancelled?: boolean }
): Occurrence[] {
  const exMap = new Map<string, EventException>();
  for (const x of exceptions) {
    exMap.set(`${x.eventId}|${x.date}`, x);
  }

  const eventMap = new Map<string, Event>();
  for (const e of events) {
    eventMap.set(e.id, e);
  }

  const out: Occurrence[] = [];

  for (const e of events) {
    // 1. Jadwal Sekali Jalan (NONE)
    if (e.repeat === 'NONE') {
      if (e.date && e.date >= from && e.date <= to) {
        const ex = exMap.get(`${e.id}|${e.date}`);
        if (ex) {
          // CANCELLED: tampilkan bila diminta; MOVED: skip slot asli
          // (slot baru di-push di bagian 3)
          if (ex.type === 'CANCELLED' && options?.includeCancelled) {
            out.push({
              eventId: e.id,
              date: e.date,
              startMin: e.startMin,
              endMin: e.endMin,
              room: e.room,
              isCancelled: true,
            });
          }
          continue;
        }

        out.push({
          eventId: e.id,
          date: e.date,
          startMin: e.startMin,
          endMin: e.endMin,
          room: e.room,
        });
      }
      continue;
    }

    // 2. Jadwal Mingguan (WEEKLY)
    if (!e.weekday || !e.validFrom) continue;

    const baseMonday = mondayOf(e.validFrom);
    const interval = Math.max(1, e.intervalWeeks || 1);

    for (const d of eachDate(from, to)) {
      if (isoWeekday(d) !== e.weekday) continue;
      if (d < e.validFrom) continue;
      if (e.validUntil && d > e.validUntil) continue;

      // Cek apakah jatuh pada minggu aktif sesuai interval
      const weekDiff = weeksSince(baseMonday, d);
      if (weekDiff < 0 || weekDiff % interval !== 0) continue;

      // Cek apakah ada pengecualian (CANCELLED atau MOVED) pada tanggal ini
      const ex = exMap.get(`${e.id}|${d}`);
      if (ex) {
        if (ex.type === 'CANCELLED' && options?.includeCancelled) {
          out.push({
            eventId: e.id,
            date: d,
            startMin: e.startMin,
            endMin: e.endMin,
            room: e.room,
            isCancelled: true,
          });
        }
        continue;
      }

      out.push({
        eventId: e.id,
        date: d,
        startMin: e.startMin,
        endMin: e.endMin,
        room: e.room,
      });
    }
  }

  // 3. Masukkan kemunculan yang dipindahkan (MOVED) jika tanggal barunya masuk rentang
  for (const x of exceptions) {
    if (x.type !== 'MOVED' || !x.newDate) continue;
    if (x.newDate < from || x.newDate > to) continue;

    const parentEvent = eventMap.get(x.eventId);
    if (!parentEvent) continue;

    out.push({
      eventId: parentEvent.id,
      date: x.newDate,
      startMin: x.newStartMin ?? parentEvent.startMin,
      endMin: x.newEndMin ?? parentEvent.endMin,
      room: x.newRoom ?? parentEvent.room,
      isMoved: true,
    });
  }

  // Urutkan secara kronologis: tanggal ASC, jam mulai ASC
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.startMin - b.startMin);
}
