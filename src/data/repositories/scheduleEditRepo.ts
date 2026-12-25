import type { Event } from '../../domain/types.ts';
import { planScheduleEdit } from '../../domain/scheduleEdit.ts';
import { runInTransaction } from '../db/client.ts';
import {
  deleteEventExceptionToDb,
  getExceptionsFromDb,
  insertEventExceptionToDb,
  insertEventToDb,
  updateEventInDb,
} from './calendarRepo.ts';
import { getRemindersFromDb, insertReminderToDb } from './remindersRepo.ts';

/** Simpan "Ubah jadwal" mulai `today`, sekaligus memindahkan pengingat dan pengecualiannya. */
export function saveScheduleEdit(old: Event, next: Event, today: string): void {
  const plan = planScheduleEdit(old, next, getExceptionsFromDb(), today);
  const reminders = getRemindersFromDb().filter((r) => r.eventId === old.id);

  runInTransaction(() => {
    plan.removeExceptions.forEach((x) => deleteEventExceptionToDb(x.id));
    if (plan.end) updateEventInDb(plan.end);
    if (plan.update) updateEventInDb(plan.update);
    if (plan.insert) insertEventToDb(plan.insert);
    plan.addExceptions.forEach(insertEventExceptionToDb);

    const target = plan.insert ?? plan.update!;
    reminders.forEach((reminder, index) =>
      insertReminderToDb({
        ...reminder,
        id: plan.insert ? `rem-${target.id}${index === 0 ? '' : `-${index}`}` : reminder.id,
        eventId: target.id,
        title: target.title,
        updatedAt: next.updatedAt,
      })
    );
  });
}
