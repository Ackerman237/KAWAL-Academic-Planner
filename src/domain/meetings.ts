import { addDays } from './homeSummary.ts';
import { expandOccurrences } from './occurrences.ts';
import { seriesRootId } from './scheduleEdit.ts';
import type { Event, EventException, Meeting, MeetingFile } from './types.ts';

export type MeetingKind = 'LECTURE' | 'PRACTICUM';

/** Satu baris daftar pertemuan: dari jadwal, atau ditambah sendiri oleh pengguna. */
export interface MeetingItem {
  id: string;
  courseId: string;
  /** Kosong pada pertemuan yang ditambah sendiri. */
  eventId?: string;
  kind: MeetingKind;
  /** Tanggal asli menurut jadwal; ini yang disimpan. */
  slotDate: string;
  /** Tanggal yang tampil (berbeda bila dipindah). */
  date: string;
  /** Tidak ada pada pertemuan yang dibatalkan atau jadwalnya sudah tidak ada. */
  number?: number;
  isNext: boolean;
  /** Isi yang tersimpan; belum ada kalau pertemuan belum pernah diisi. */
  meeting?: Meeting;
}

export interface CourseMeetings {
  /** Terbaru di atas. Pertemuan mendatang dibatasi: berikutnya dan satu sesudahnya. */
  items: MeetingItem[];
  total: number;
  doneCount: number;
}

const ID_PREFIX = 'meet-';
const EXTRA_PREFIX = 'meet-extra-';
/** Tanpa akhir periode, jadwal mingguan tidak punya ujung. */
const OPEN_HORIZON_DAYS = 60;
const FUTURE_SHOWN = 2;

/** Id tetap per jadwal dan tanggal, jadi sama sebelum dan sesudah isinya disimpan. */
export function slotMeetingId(eventId: string, slotDate: string): string {
  return `${ID_PREFIX}${seriesRootId(eventId)}-${slotDate}`;
}

export function extraMeetingId(unique: string): string {
  return `${EXTRA_PREFIX}${unique}`;
}

export function isExtraMeeting(id: string): boolean {
  return id.startsWith(EXTRA_PREFIX);
}

const isClass = (event: Event) => event.kind === 'LECTURE' || event.kind === 'PRACTICUM';

export function buildCourseMeetings(params: {
  courseId: string;
  events: Event[];
  exceptions: EventException[];
  meetings: Meeting[];
  today: string;
  nowMinutes: number;
  semesterEnd?: string;
  /** Pertemuan pada tanggal ini selalu disertakan (dipakai Kalender). */
  include?: string;
}): CourseMeetings {
  const { courseId, today, nowMinutes, semesterEnd } = params;
  const events = params.events.filter((e) => e.courseId === courseId && !e.deletedAt && isClass(e));
  const eventById = new Map(events.map((e) => [e.id, e]));
  const stored = new Map(params.meetings.filter((m) => m.courseId === courseId).map((m) => [m.id, m]));
  const exceptions = new Map(params.exceptions.map((x) => [`${x.eventId}|${x.date}`, x]));

  const starts = events.map((e) => (e.repeat === 'WEEKLY' ? e.validFrom : e.date)).filter((d): d is string => !!d);
  const horizon = [params.include ?? '', semesterEnd ?? addDays(today, OPEN_HORIZON_DAYS), ...[...stored.values()].map((m) => m.date)]
    .concat(events.map((e) => (e.repeat === 'NONE' ? e.date ?? '' : '')))
    .sort()
    .at(-1)!;

  // Nomor mengikuti urutan jadwal asli: yang dibatalkan dilewati, yang dipindah tetap di urutannya.
  const slots =
    starts.length === 0 ? [] : expandOccurrences(events, [], starts.sort()[0]!, horizon);
  const rows: (MeetingItem & { startMin: number; endMin: number })[] = [];
  const seen = new Set<string>();

  for (const slot of slots) {
    const id = slotMeetingId(slot.eventId, slot.date);
    if (seen.has(id)) continue;
    const exception = exceptions.get(`${slot.eventId}|${slot.date}`);
    if (exception?.type === 'CANCELLED' || exception?.type === 'DELETED') continue;
    seen.add(id);
    rows.push({
      id,
      courseId,
      eventId: slot.eventId,
      kind: eventById.get(slot.eventId)!.kind as MeetingKind,
      slotDate: slot.date,
      date: exception?.newDate ?? slot.date,
      number: 0,
      isNext: false,
      startMin: exception?.newStartMin ?? slot.startMin,
      endMin: exception?.newEndMin ?? slot.endMin,
      meeting: stored.get(id),
    });
  }

  for (const meeting of stored.values()) {
    if (seen.has(meeting.id)) continue;
    // Isi pada jadwal yang dibatalkan atau dihapus tetap terlihat, tetapi tanpa nomor.
    rows.push({
      id: meeting.id,
      courseId,
      eventId: meeting.eventId,
      kind: (meeting.eventId && eventById.get(meeting.eventId)?.kind === 'PRACTICUM' ? 'PRACTICUM' : 'LECTURE'),
      slotDate: meeting.date,
      date: meeting.date,
      number: isExtraMeeting(meeting.id) ? 0 : undefined,
      isNext: false,
      // Tidak punya jam: diurutkan sesudah kelas terjadwal di tanggal itu, dan tidak pernah jadi "berikutnya" di hari yang sama.
      startMin: 24 * 60,
      endMin: 0,
      meeting,
    });
  }

  rows.sort((a, b) => a.slotDate.localeCompare(b.slotDate) || a.startMin - b.startMin);
  const counters: Record<MeetingKind, number> = { LECTURE: 0, PRACTICUM: 0 };
  for (const row of rows) {
    if (row.number !== undefined) row.number = ++counters[row.kind];
  }

  rows.sort((a, b) => a.date.localeCompare(b.date) || a.startMin - b.startMin);
  const upcoming = rows.filter(
    (row) => row.number !== undefined && (row.date > today || (row.date === today && row.endMin > nowMinutes))
  );
  if (upcoming[0]) upcoming[0].isNext = true;
  const hidden = new Set(upcoming.slice(FUTURE_SHOWN).filter((row) => !row.meeting && row.date !== params.include).map((row) => row.id));
  const visible = rows.filter((row) => !hidden.has(row.id));

  const counted = semesterEnd ? rows : visible;
  return {
    items: visible.reverse().map(({ startMin: _start, endMin: _end, ...item }) => item),
    total: counted.filter((row) => row.number !== undefined).length,
    doneCount: rows.filter((row) => row.meeting?.doneAt).length,
  };
}

/** Dua baris di detail mata kuliah: yang terakhir berlangsung, atau yang akan datang bila belum ada. */
export function latestMeetings(items: MeetingItem[], today: string): MeetingItem[] {
  const held = items.filter((item) => item.date <= today);
  return held.length > 0 ? held.slice(0, 2) : items.slice(-1);
}

/**
 * Pilihan pertemuan asal tugas: yang terakhir berlangsung di atas, yang akan datang di bawah.
 * Yang batal tidak ditawarkan, kecuali memang sudah dipilih (`currentId`).
 */
export function pickableMeetings(items: MeetingItem[], today: string, currentId?: string): MeetingItem[] {
  const numbered = items.filter((item) => item.number !== undefined || item.id === currentId);
  return [
    ...numbered.filter((item) => item.date <= today),
    ...numbered.filter((item) => item.date > today).reverse(),
  ];
}

export type LinkKind = 'youtube' | 'drive' | 'docs' | 'sheets' | 'slides' | 'forms' | 'google' | 'web';

export interface LinkSource {
  kind: LinkKind;
  label: string;
}

/** Melengkapi `https://` dan menolak yang bukan alamat web. */
export function normalizeLink(input: string): string | null {
  const text = input.trim();
  if (!text || /\s/.test(text)) return null;
  const scheme = /^([a-z][a-z0-9+.-]*):\/\//i.exec(text)?.[1]?.toLowerCase();
  if (scheme && scheme !== 'http' && scheme !== 'https') return null;
  const url = scheme ? text : `https://${text}`;
  return linkHost(url) ? url : null;
}

/** Nama host tanpa `www.`; `null` bila alamatnya bukan domain. */
export function linkHost(url: string): string | null {
  // Peramban memperlakukan `\` seperti `/`, dan bagian sebelum `@` bukan domain.
  const authority = /^https?:\/\/([^/?#\\]*)/i.exec(url)?.[1];
  const host = authority?.split('@').at(-1)?.replace(/:\d+$/, '').toLowerCase();
  if (!host || !/^([a-z0-9\u00a1-\uffff]([a-z0-9\u00a1-\uffff_-]*[a-z0-9\u00a1-\uffff])?\.)+[a-z0-9\u00a1-\uffff-]{2,}$/.test(host)) {
    return null;
  }
  return host.replace(/^www\./, '');
}

const DOCS: Record<string, LinkSource> = {
  document: { kind: 'docs', label: 'Google Docs' },
  spreadsheets: { kind: 'sheets', label: 'Google Sheets' },
  presentation: { kind: 'slides', label: 'Google Slides' },
  forms: { kind: 'forms', label: 'Google Forms' },
};

/** Sumber tautan dari domain persis atau subdomainnya, tanpa internet. */
export function linkSource(url: string): LinkSource {
  const host = linkHost(url) ?? url;
  const under = (domain: string) => host === domain || host.endsWith(`.${domain}`);
  if (under('youtube.com') || under('youtu.be')) return { kind: 'youtube', label: 'YouTube' };
  if (under('drive.google.com')) return { kind: 'drive', label: 'Google Drive' };
  if (under('docs.google.com')) {
    const section = /^https?:\/\/[^/?#\\]+\/([a-z]+)/i.exec(url)?.[1]?.toLowerCase();
    const doc = section ? DOCS[section] : undefined;
    if (doc) return doc;
  }
  if (under('google.com')) return { kind: 'google', label: 'Google' };
  return { kind: 'web', label: host };
}

const FILE_TYPES: Record<string, string> = {
  pdf: 'PDF',
  ppt: 'PPT',
  pptx: 'PPT',
  doc: 'Word',
  docx: 'Word',
  xls: 'Excel',
  xlsx: 'Excel',
};

export function fileExtension(name: string): string {
  return /\.([a-z0-9]{1,8})$/i.exec(name)?.[1]?.toLowerCase() ?? '';
}

export function isPhoto(file: Pick<MeetingFile, 'mime'>): boolean {
  return !!file.mime?.startsWith('image/');
}

/** "PDF", "Word", dst.; `null` bila jenisnya tidak dikenal. */
export function fileTypeLabel(file: Pick<MeetingFile, 'name' | 'mime'>): string | null {
  const extension = fileExtension(file.name);
  return FILE_TYPES[extension] ?? (file.mime === 'application/pdf' ? 'PDF' : extension.toUpperCase() || null);
}

/** Status `COPYING` tanpa penyalinan yang berjalan berarti app ditutup di tengah jalan. */
export function fileState(file: Pick<MeetingFile, 'id' | 'status'>, isCopying: boolean): MeetingFile['status'] {
  return file.status === 'COPYING' && !isCopying ? 'FAILED' : file.status;
}
