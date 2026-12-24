import type { TFunction } from 'i18next';
import type { MeetingContent } from '../../data/repositories/meetingsRepo.ts';
import { linkSource, type MeetingItem } from '../../domain/meetings.ts';
import { monthsAbbr } from '../../i18n/dateNames.ts';
import type { MeetingFile, MeetingLink } from '../../domain/types.ts';

const join = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(' · ');

/** "21 Des". */
export function shortDate(date: string): string {
  const [, month, day] = date.split('-').map(Number);
  return `${day} ${(monthsAbbr()[month! - 1] ?? '').slice(0, 3)}`;
}

/** "Pertemuan 5" atau "Praktikum 5"; tanpa nomor bila pertemuannya batal. */
export function meetingName(t: TFunction, item: Pick<MeetingItem, 'kind' | 'number'>): string {
  const practicum = item.kind === 'PRACTICUM';
  if (item.number === undefined) return t('meetings.cancelled');
  return t(practicum ? 'meetings.practicumNumber' : 'meetings.number', { number: item.number });
}

/** "Pertemuan 5 · 21 Des · Stack dan Queue". */
export function meetingLabel(t: TFunction, item: MeetingItem): string {
  return join(meetingName(t, item), shortDate(item.date), item.meeting?.title);
}

/** File yang gagal disalin tidak ikut dihitung. */
export const savedFiles = (files: MeetingFile[]) => files.filter((file) => file.status === 'READY');

export function meetingSummary(t: TFunction, item: MeetingItem, content: MeetingContent): string {
  const files = savedFiles(content.files).length;
  const { links, tasks } = content;
  const parts = [
    files > 0 && t('meetings.files', { count: files }),
    links.length > 0 && t('meetings.links', { count: links.length }),
    tasks.length > 0 && t('meetings.tasks', { count: tasks.length }),
  ].filter(Boolean) as string[];
  const { meeting } = item;
  const isEmpty = parts.length === 0 && !meeting?.title && !meeting?.notes;
  return join(
    item.isNext && t('courses.next'),
    shortDate(item.date),
    item.kind === 'PRACTICUM' && t('courses.practicumLabel'),
    item.number === undefined && t('meetings.cancelled'),
    ...parts,
    parts.length === 0 && !!meeting?.notes && t('meetings.hasNotes'),
    meeting?.doneAt ? t('meetings.done') : isEmpty && !item.isNext && t('meetings.notFilled')
  );
}

/** Judul tautan, atau nama sumbernya bila tidak diberi judul. */
export function linkTexts(link: MeetingLink): { title: string; subtitle: string } {
  const { label } = linkSource(link.url);
  return link.title
    ? { title: link.title, subtitle: label }
    : { title: label, subtitle: link.url.replace(/^https?:\/\/(www\.)?/i, '') };
}
