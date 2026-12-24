import { overlaps } from './conflicts.ts';
import { expandOccurrences } from './occurrences.ts';
import type { Event, EventException, Occurrence } from './types.ts';

// Kelas online disimpan sebagai ruang "Online · <platform>", tanpa kolom data baru.
const ONLINE = 'Online';
const ONLINE_PREFIX = `${ONLINE} · `;

/** Nama mata kuliah untuk ujian yang judulnya belum menyebutnya, supaya dua "UTS" bisa dibedakan. */
export function examCourseName(kind: string | undefined, title: string, courseName?: string): string | undefined {
  if (kind !== 'EXAM' || !courseName) return undefined;
  return title.toLowerCase().includes(courseName.toLowerCase()) ? undefined : courseName;
}

export function isOnlineRoom(room?: string): boolean {
  return room === ONLINE || !!room?.startsWith(ONLINE_PREFIX);
}

export function onlinePlatform(room?: string): string {
  return room?.startsWith(ONLINE_PREFIX) ? room.slice(ONLINE_PREFIX.length) : '';
}

export function onlineRoom(platform: string): string {
  return platform.trim() ? `${ONLINE_PREFIX}${platform.trim()}` : ONLINE;
}

/** Penanda yang tampil di kartu pertemuan, berurutan dari kiri. */
export function sessionBadges(occurrence: Occurrence): ('cancelled' | 'online' | 'moved')[] {
  if (occurrence.isCancelled) return ['cancelled'];
  const badges: ('online' | 'moved')[] = [];
  if (isOnlineRoom(occurrence.room)) badges.push('online');
  if (occurrence.isMoved) badges.push('moved');
  return badges;
}

/** Alasan batal di baris pertama, catatan tambahan (bila ada) di bawahnya. */
export function joinCancelNote(reason: string, extra: string): string {
  return extra.trim() ? `${reason}\n${extra.trim()}` : reason;
}

export function splitCancelNote(note?: string): { reason: string; extra: string } {
  const [reason = '', ...rest] = (note ?? '').split('\n');
  return { reason, extra: rest.join('\n') };
}

export function isPastSession(date: string, today: string): boolean {
  return date < today;
}

/** Tanggal asli pertemuan; pengecualian selalu disimpan pada tanggal ini. */
export function sessionDate(occurrence: Occurrence): string {
  return occurrence.originalDate ?? occurrence.date;
}

export function sessionExceptionId(eventId: string, date: string): string {
  return `exc-${eventId}-${date}`;
}

export interface MoveTarget {
  date: string;
  startMin: number;
  endMin: number;
  room?: string;
  link?: string;
  note?: string;
}

/** Isian layar pindah masih sama dengan pertemuannya sekarang. */
export function isSameSession(
  occurrence: Occurrence & { exceptionNote?: string; exceptionLink?: string },
  target: MoveTarget,
): boolean {
  const text = (value?: string) => value?.trim() ?? '';
  return (
    target.date === occurrence.date &&
    target.startMin === occurrence.startMin &&
    target.endMin === occurrence.endMin &&
    text(target.room) === text(occurrence.room) &&
    text(target.link) === text(occurrence.exceptionLink) &&
    text(target.note) === text(occurrence.isMoved ? occurrence.exceptionNote : undefined)
  );
}

export function buildMoveException(occurrence: Occurrence, target: MoveTarget, now: number): EventException {
  const date = sessionDate(occurrence);
  return {
    id: sessionExceptionId(occurrence.eventId, date),
    eventId: occurrence.eventId,
    date,
    type: 'MOVED',
    newDate: target.date,
    newStartMin: target.startMin,
    newEndMin: target.endMin,
    newRoom: target.room?.trim() || undefined,
    newLink: target.link?.trim() || undefined,
    note: target.note?.trim() || undefined,
    createdAt: now,
  };
}

/** Jadwal lain pada tanggal tujuan yang waktunya bertabrakan dengan pemindahan. */
export function findMoveClashes(
  events: Event[],
  exceptions: EventException[],
  occurrence: Occurrence,
  target: MoveTarget
): Occurrence[] {
  const own = sessionDate(occurrence);
  const others = exceptions.filter((x) => !(x.eventId === occurrence.eventId && x.date === own));
  const active = events.filter((e) => !e.deletedAt);
  return expandOccurrences(active, others, target.date, target.date).filter(
    // Pertemuan yang sedang dipindah muncul lagi di tanggal aslinya karena pengecualiannya dibuang.
    (other) => !(other.eventId === occurrence.eventId && other.date === own && !other.isMoved) && overlaps(target, other)
  );
}
