import type { Event, EventCategory, Reminder } from './types.ts';
import type { ReminderSpec } from './reminderOffsets.ts';
import { localDateStr } from './time.ts';

/** Urutan chip di form (26:11109). */
export const PERSONAL_CATEGORIES: { key: EventCategory; labelKey: string }[] = [
  { key: 'PERSONAL', labelKey: 'personalForm.catPersonal' },
  { key: 'ORGANIZATION', labelKey: 'personalForm.catOrg' },
  { key: 'SELF_STUDY', labelKey: 'personalForm.catSelf' },
  { key: 'COMMITTEE', labelKey: 'personalForm.catCommittee' },
  { key: 'HEALTH', labelKey: 'personalForm.catHealth' },
  { key: 'WORK', labelKey: 'personalForm.catWork' },
  { key: 'OTHER', labelKey: 'personalForm.catOther' },
];

export interface PersonalDraft {
  title: string;
  category: EventCategory;
  date: string;
  startMin: number;
  endMin: number;
  room: string;
  notes: string;
  reminders: ReminderSpec[];
}

export function newPersonalDraft(now: number): PersonalDraft {
  return {
    title: '',
    category: 'PERSONAL',
    date: localDateStr(now),
    startMin: 16 * 60,
    endMin: 18 * 60,
    room: '',
    notes: '',
    reminders: [{ offsetMin: 30, channel: 'NOTIFICATION' }],
  };
}

export function personalToDraft(event: Event, reminders: Reminder[], now: number): PersonalDraft {
  return {
    title: event.title,
    category: event.category ?? 'PERSONAL',
    date: event.date ?? localDateStr(now),
    startMin: event.startMin,
    endMin: event.endMin,
    room: event.room ?? '',
    notes: event.notes ?? '',
    reminders: reminders
      .filter((r) => r.eventId === event.id && r.isEnabled)
      .map((r) => ({ offsetMin: r.offsetMin, channel: r.channel })),
  };
}
