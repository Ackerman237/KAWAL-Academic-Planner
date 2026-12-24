import type {
  Reminder,
  Event,
  EventException,
  Task,
  Course,
  AlarmDraft,
} from './types.ts';
import { expandOccurrences } from './occurrences.ts';
import { BRAND } from '../config/brand.ts';

const MS_PER_MINUTE = 60_000;
const MS_PER_DAY = 86_400_000;

function localMidnightEpoch(dateStr: string): number {
  const y = Number(dateStr.split('-')[0]);
  const m = Number(dateStr.split('-')[1]);
  const d = Number(dateStr.split('-')[2]);
  return new Date(y, m - 1, d).getTime();
}

export function formatClock(totalMin: number): string {
  const h = Math.floor(totalMin / 60) % 24;
  const m = totalMin % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function buildEventBody(offsetMin: number, startMin: number, room?: string): string {
  const lead =
    offsetMin > 0
      ? `Mulai dalam ${offsetMin} menit (${formatClock(startMin)})`
      : `Mulai sekarang (${formatClock(startMin)})`;
  return room ? `${lead} • Ruang ${room}` : lead;
}

export interface PlanAlarmsParams {
  reminders: Reminder[];
  events: Event[];
  exceptions: EventException[];
  tasks: Task[];
  courses?: Course[];
  now: number;
  todayStr: string;
  horizonDays?: number;
  cap?: number;
}

export function planAlarms(params: PlanAlarmsParams): AlarmDraft[] {
  const {
    reminders,
    events,
    exceptions,
    tasks,
    courses = [],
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

  const courseNames = new Map(courses.map((c) => [c.id, c.name]));
  const courseName = (id?: Course['id']) => (id ? courseNames.get(id) : undefined);

  const drafts: AlarmDraft[] = [];

  for (const reminder of reminders) {
    if (!reminder.isEnabled || reminder.deletedAt) continue;

    if (reminder.targetType === 'TASK' && reminder.taskId) {
      const task = taskMap.get(reminder.taskId);
      if (!task || task.status === 'DONE' || task.deletedAt) continue;

      const fireAt = task.dueAt - reminder.offsetMin * MS_PER_MINUTE;
      if (fireAt > now) {
        drafts.push({
          reminderId: reminder.id,
          occurrenceKey: `due:${task.dueAt}`,
          fireAt,
          channel: reminder.channel,
          title: task.title,
          body: `Tenggat pukul ${formatClock(new Date(task.dueAt).getHours() * 60 + new Date(task.dueAt).getMinutes())}`,
          deepLink: `${BRAND.urlScheme}://task/${task.id}`,
          targetType: 'TASK',
          context: { offsetMin: reminder.offsetMin, dueAt: task.dueAt, courseName: courseName(task.courseId) },
        });
      }
      continue;
    }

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
            occurrenceKey: occ.isMoved ? `${occ.date}@moved` : occ.date,
            fireAt,
            channel: reminder.channel,
            title: event.title,
            body: buildEventBody(reminder.offsetMin, occ.startMin, occ.room),
            deepLink: `${BRAND.urlScheme}://event/${event.id}`,
            targetType: 'EVENT',
            context: {
              offsetMin: reminder.offsetMin,
              startMin: occ.startMin,
              courseName: courseName(event.courseId),
              room: occ.room,
            },
          });
        }
      }
    }
  }

  return drafts
    .sort((a, b) => a.fireAt - b.fireAt)
    .slice(0, cap);
}
