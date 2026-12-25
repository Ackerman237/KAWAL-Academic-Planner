import i18n, { getLocaleTag } from '../i18n/index.ts';
import { leadParts, snoozeMinutesFor } from '../domain/alarmOsSync.ts';
import { formatClock } from '../domain/alarmPlan.ts';
import { pickBySeed, voiceMoment } from '../domain/kayoVoice.ts';
import { localTodayStr } from '../domain/time.ts';
import type { AlarmDraft } from '../domain/types.ts';

const MS_PER_DAY = 86_400_000;

/** Isi layar alarm penuh dan notifikasi; dikirim apa adanya ke modul native. */
export interface AlarmTexts {
  title: string;
  body: string;
  chip: string;
  kind: 'event' | 'task';
  kindLabel: string;
  dateLabel: string;
  notifTitle: string;
  notifBody: string;
  deepLink: string;
  stopLabel: string;
  snoozeLabel: string;
  openLabel: string;
  snoozeMinutes: number;
}

function clockOf(epoch: number): string {
  const date = new Date(epoch);
  return formatClock(date.getHours() * 60 + date.getMinutes());
}

export function alarmDateLabel(epoch: number): string {
  return new Date(epoch).toLocaleDateString(getLocaleTag(), { weekday: 'long', day: 'numeric', month: 'long' });
}

function dueText(dueAt: number, fireAt: number): string {
  const time = clockOf(dueAt);
  const dueDay = localTodayStr(dueAt);
  if (dueDay === localTodayStr(fireAt)) return i18n.t('notif.alarm.dueToday', { time });
  if (dueDay === localTodayStr(fireAt + MS_PER_DAY)) return i18n.t('notif.alarm.dueTomorrow', { time });
  const date = new Date(dueAt).toLocaleDateString(getLocaleTag(), { day: 'numeric', month: 'short' });
  return i18n.t('notif.alarm.dueDate', { date, time });
}

/** Judulnya suara Kayo, isinya fakta; sisa waktu ditaruh di depan supaya tidak terpotong. */
function kayoNotif(d: AlarmDraft, offsetMin: number, lead: string, details: (string | undefined)[]) {
  const kind = d.targetType === 'TASK' ? 'task' : 'event';
  const lines = i18n.t(`notif.alarm.voice.${voiceMoment(kind, offsetMin)}`, { returnObjects: true }) as unknown as string[];
  const fact = i18n.t(`notif.alarm.${kind}Line`, { title: d.title, lead });
  return {
    notifTitle: pickBySeed(lines, `${d.reminderId}|${d.occurrenceKey}`),
    notifBody: [fact[0]!.toUpperCase() + fact.slice(1), ...details].filter(Boolean).join(' • '),
  };
}

export function alarmTexts(d: AlarmDraft): AlarmTexts {
  const task = d.targetType === 'TASK';
  const minutes = snoozeMinutesFor(d.targetType);
  const context = d.context;
  const base: AlarmTexts = {
    title: d.title,
    body: d.body ?? '',
    chip: '',
    kind: task ? 'task' : 'event',
    kindLabel: i18n.t(task ? 'notif.alarm.kindTask' : 'notif.alarm.kindEvent'),
    dateLabel: alarmDateLabel(d.fireAt),
    notifTitle: d.title,
    notifBody: d.body ?? '',
    deepLink: d.deepLink ?? '',
    stopLabel: i18n.t('notif.alarmStop'),
    snoozeLabel: i18n.t('notif.actionSnoozeAlarm', { min: minutes }),
    openLabel: i18n.t(task ? 'notif.alarm.openTask' : 'notif.actionOpenSchedule'),
    snoozeMinutes: minutes,
  };
  // Alarm uji coba tidak punya konteks jadwal atau tugas.
  if (!context) return base;

  const { unit, count } = leadParts(context.offsetMin);
  const lead = i18n.t(`notif.alarm.lead.${unit}`, { count });
  const courseName = context.courseName !== d.title ? context.courseName : undefined;

  if (task) {
    const due = context.dueAt ?? d.fireAt;
    return {
      ...base,
      body: [courseName, dueText(due, d.fireAt)].filter(Boolean).join(' · '),
      chip: lead,
      ...kayoNotif(d, context.offsetMin, lead, [clockOf(due), courseName]),
    };
  }

  const start = formatClock(context.startMin ?? 0);
  return {
    ...base,
    body: [courseName, context.room].filter(Boolean).join(' · '),
    chip: i18n.t('notif.alarm.startChip', { time: start, lead }),
    ...kayoNotif(d, context.offsetMin, lead, [start, context.room]),
  };
}
