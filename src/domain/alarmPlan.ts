import type {
  Reminder,
  Event,
  EventException,
  Task,
  AlarmDraft,
} from './types.ts';
import { expandOccurrences } from './occurrences.ts';
import { BRAND } from '../config/brand.ts';

const MS_PER_MINUTE = 60_000;
const MS_PER_DAY = 86_400_000;

/**
 * Epoch midnight LOKAL (perangkat) untuk tanggal 'YYYY-MM-DD'.
 * startMin adalah jam-dinding lokal (mis. 420 = 07:00 WIB), sehingga epoch
 * occurrence harus dihitung dari midnight lokal, bukan UTC.
 */
function localMidnightEpoch(dateStr: string): number {
  const y = Number(dateStr.split('-')[0]);
  const m = Number(dateStr.split('-')[1]);
  const d = Number(dateStr.split('-')[2]);
  return new Date(y, m - 1, d).getTime();
}

export interface PlanAlarmsParams {
  reminders: Reminder[];
  events: Event[];
  exceptions: EventException[];
  tasks: Task[];
  now: number; // epoch ms
  todayStr: string; // 'YYYY-MM-DD'
  horizonDays?: number; // default: 14 hari
  cap?: number; // default: 60 alarm terdekat
}

/**
 * Perencanaan Antrean Alarm Murni (Rolling Window Alarm Planner).
 * Master Plan §7.4 & §8.2:
 * - Menghitung kemunculan target di masa depan (jadwal mingguan diekspansi, tugas dikurangi offsetMin).
 * - Membuang alarm yang sudah lewat dari `now`.
 * - Membatasi antrean sesuai jendela bergulir (horizon 14 hari) dan batas kapasitas Android (CAP 60 alarm).
 * - Menghasilkan daftar AlarmDraft yang siap ditulis ke database alarm_queue dan disinkronkan ke OS.
 */
export function planAlarms(params: PlanAlarmsParams): AlarmDraft[] {
  const {
    reminders,
    events,
    exceptions,
    tasks,
    now,
    todayStr,
    horizonDays = 14,
    cap = 60,
  } = params;

  const horizonEndEpoch = Date.parse(`${todayStr}T00:00:00Z`) + horizonDays * MS_PER_DAY;
  const horizonEndStr = new Date(horizonEndEpoch).toISOString().split('T')[0]!;

  const taskMap = new Map<string, Task>();
  for (const t of tasks) {
    taskMap.set(t.id, t);
  }

  const eventMap = new Map<string, Event>();
  for (const e of events) {
    eventMap.set(e.id, e);
  }

  const drafts: AlarmDraft[] = [];

  for (const reminder of reminders) {
    if (!reminder.isEnabled || reminder.deletedAt) continue;

    // 1. Pengingat untuk TUGAS (TASK)
    if (reminder.targetType === 'TASK' && reminder.taskId) {
      const task = taskMap.get(reminder.taskId);
      if (!task || task.status === 'DONE' || task.deletedAt) continue;

      const fireAt = task.dueAt - reminder.offsetMin * MS_PER_MINUTE;
      if (fireAt > now) {
        drafts.push({
          reminderId: reminder.id,
          // Kunci ikut dueAt: tenggat yang diundur menghasilkan baris antrean baru,
          // tidak tertahan oleh baris lama yang sudah fired (INSERT OR IGNORE).
          occurrenceKey: `due:${task.dueAt}`,
          fireAt,
          channel: reminder.channel,
          title: task.title,
          body: reminder.channel === 'ALARM' ? 'Alarm tugas' : 'Tenggat tugas mendekat',
          deepLink: `${BRAND.urlScheme}://task/${task.id}`,
        });
      }
      continue;
    }

    // 2. Pengingat untuk JADWAL KULIAH (EVENT)
    if (reminder.targetType === 'EVENT' && reminder.eventId) {
      const event = eventMap.get(reminder.eventId);
      if (!event || event.deletedAt) continue;

      const occurrences = expandOccurrences([event], exceptions, todayStr, horizonEndStr);

      for (const occ of occurrences) {
        const targetStartEpoch = localMidnightEpoch(occ.date) + occ.startMin * MS_PER_MINUTE;
        const fireAt = targetStartEpoch - reminder.offsetMin * MS_PER_MINUTE;

        if (fireAt > now) {
          drafts.push({
            reminderId: reminder.id,
            // Pertemuan pindahan bisa jatuh di tanggal pertemuan rutin event yang sama
            occurrenceKey: occ.isMoved ? `${occ.date}@moved` : occ.date,
            fireAt,
            channel: reminder.channel,
            title: event.title,
            body: occ.room ? `Ruang: ${occ.room}` : 'Jadwal perkuliahan',
            deepLink: `${BRAND.urlScheme}://event/${event.id}`,
          });
        }
      }
    }
  }

  // Urutkan berdasarkan waktu bunyi terdekat (fireAt ASC) lalu batasi sesuai CAP
  return drafts
    .sort((a, b) => a.fireAt - b.fireAt)
    .slice(0, cap);
}
