import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import {
  buildCourseMeetings,
  extraMeetingId,
  fileState,
  fileTypeLabel,
  latestMeetings,
  linkSource,
  normalizeLink,
  pickableMeetings,
  slotMeetingId,
} from '../../src/domain/meetings.ts';
import { pruneOrphanBackupRows, validateBackupEnvelope, createBackupEnvelope, type BackupData } from '../../src/domain/backup.ts';
import { CREATE_TABLES_SQL, CREATE_MEETING_TABLES_SQL } from '../../src/data/db/init.ts';
import type { Event, EventException, Meeting } from '../../src/domain/types.ts';

const event = (patch: Partial<Event> = {}): Event => ({
  id: 'ev1',
  semesterId: 's1',
  courseId: 'c1',
  kind: 'LECTURE',
  title: 'Struktur Data',
  repeat: 'WEEKLY',
  weekday: 1,
  intervalWeeks: 1,
  validFrom: '2026-11-23',
  validUntil: '2027-02-22',
  startMin: 450,
  endMin: 550,
  createdAt: 0,
  updatedAt: 0,
  ...patch,
});

const meeting = (patch: Partial<Meeting> = {}): Meeting => ({
  id: slotMeetingId('ev1', '2026-12-21'),
  courseId: 'c1',
  eventId: 'ev1',
  date: '2026-12-21',
  isImportant: false,
  createdAt: 0,
  updatedAt: 0,
  ...patch,
});

const exception = (patch: Partial<EventException>): EventException => ({
  id: 'x1',
  eventId: 'ev1',
  date: '2026-12-07',
  type: 'CANCELLED',
  createdAt: 0,
  ...patch,
});

const build = (patch: Partial<Parameters<typeof buildCourseMeetings>[0]> = {}) =>
  buildCourseMeetings({
    courseId: 'c1',
    events: [event()],
    exceptions: [],
    meetings: [],
    today: '2026-12-24',
    nowMinutes: 600,
    semesterEnd: '2027-02-22',
    ...patch,
  });

test('pertemuan: nomor dari jadwal, total sampai akhir periode, mendatang hanya dua', () => {
  const { items, total } = build();
  assert.equal(total, 14);
  assert.deepEqual(items.map((i) => [i.number, i.date]), [
    [7, '2027-01-04'],
    [6, '2026-12-28'],
    [5, '2026-12-21'],
    [4, '2026-12-14'],
    [3, '2026-12-07'],
    [2, '2026-11-30'],
    [1, '2026-11-23'],
  ]);
  assert.deepEqual(items.filter((i) => i.isNext).map((i) => i.number), [6]);
  assert.deepEqual(latestMeetings(items, '2026-12-24').map((i) => i.number), [5, 4]);
});

test('pertemuan: yang dibatalkan tidak dihitung, yang dipindah tetap nomornya', () => {
  const { items, total } = build({
    exceptions: [
      exception({}),
      exception({ id: 'x2', date: '2026-12-14', type: 'MOVED', newDate: '2026-12-23', newStartMin: 600, newEndMin: 700 }),
    ],
  });
  assert.equal(total, 13);
  const byDate = Object.fromEntries(items.map((i) => [i.date, i.number]));
  assert.equal(byDate['2026-12-07'], undefined);
  assert.equal(byDate['2026-12-23'], 3);
  assert.equal(byDate['2026-12-21'], 4);
  assert.equal(items.find((i) => i.number === 3)?.slotDate, '2026-12-14');
});

test('pertemuan: kuliah dan praktikum dinomori terpisah, ujian tidak ikut', () => {
  const { items } = build({
    events: [
      event(),
      event({ id: 'ev2', kind: 'PRACTICUM', weekday: 3 }),
      event({ id: 'ev3', kind: 'EXAM', repeat: 'NONE', date: '2026-12-22' }),
    ],
  });
  const at = (date: string) => items.find((i) => i.date === date);
  assert.deepEqual([at('2026-12-21')?.number, at('2026-12-23')?.number], [5, 5]);
  assert.equal(at('2026-12-23')?.kind, 'PRACTICUM');
  assert.equal(at('2026-12-22'), undefined);
});

test('pertemuan: nomor dan isi bertahan setelah jadwal diubah', () => {
  const { items } = build({
    events: [
      event({ validUntil: '2026-12-23' }),
      event({ id: 'ev1@2026-12-24', validFrom: '2026-12-24', startMin: 600, endMin: 700 }),
    ],
    meetings: [
      meeting({ title: 'Stack' }),
      meeting({ id: slotMeetingId('ev1', '2026-12-28'), date: '2026-12-28', title: 'Tree' }),
    ],
  });
  const next = items.find((i) => i.isNext);
  assert.equal(next?.number, 6);
  assert.equal(next?.meeting?.title, 'Tree');
  assert.equal(items.find((i) => i.number === 5)?.meeting?.title, 'Stack');
  assert.equal(items.filter((i) => i.date === '2026-12-28').length, 1);
});

test('pertemuan: isi di jadwal yang dibatalkan tetap terlihat tanpa nomor', () => {
  const { items, total } = build({
    exceptions: [exception({ date: '2026-12-21' })],
    meetings: [meeting({ notes: 'penting' })],
  });
  const row = items.find((i) => i.date === '2026-12-21');
  assert.equal(row?.number, undefined);
  assert.equal(row?.meeting?.notes, 'penting');
  assert.equal(total, 13);
});

test('pertemuan: tambahan sendiri ikut dinomori menurut tanggal', () => {
  const extra = meeting({ id: extraMeetingId('a'), eventId: undefined, date: '2026-12-22', doneAt: 5 });
  const { items, doneCount } = build({ meetings: [extra] });
  assert.equal(items.find((i) => i.id === extra.id)?.number, 6);
  assert.equal(items.find((i) => i.isNext)?.number, 7);
  assert.equal(doneCount, 1);
  assert.deepEqual(build({ events: [], meetings: [] }).items, []);
  assert.equal(build({ events: [], meetings: [extra] }).items[0]?.number, 1);
});

test('pertemuan: tambahan di hari kuliah tidak menggeser kuliah hari itu', () => {
  const extra = meeting({ id: extraMeetingId('a'), eventId: undefined });
  const { items } = build({ meetings: [extra], today: '2026-12-21', nowMinutes: 100 });
  assert.equal(items.find((i) => i.id === slotMeetingId('ev1', '2026-12-21'))?.number, 5);
  assert.equal(items.find((i) => i.isNext)?.number, 5);
  assert.equal(items.find((i) => i.id === extra.id)?.number, 6);
});

test('pertemuan: pilihan tugas baru diawali yang terakhir berlangsung', () => {
  const { items } = build({ today: '2026-12-24', nowMinutes: 0 });
  const numbers = pickableMeetings(items, '2026-12-24').map((i) => i.number);
  assert.deepEqual(numbers, [5, 4, 3, 2, 1, 6, 7]);

  // Pertemuan yang belakangan dibatalkan tetap ada di pilihan tugas yang sudah memakainya.
  const cancelled = build({
    today: '2026-12-24',
    meetings: [meeting({ id: slotMeetingId('ev1', '2026-12-07'), date: '2026-12-07' })],
    exceptions: [exception({})],
  }).items;
  const id = slotMeetingId('ev1', '2026-12-07');
  assert.equal(pickableMeetings(cancelled, '2026-12-24').some((i) => i.id === id), false);
  assert.equal(pickableMeetings(cancelled, '2026-12-24', id).some((i) => i.id === id), true);
});

test('pertemuan: tanpa akhir periode, daftar tetap berujung', () => {
  const { items, total } = build({ events: [event({ validUntil: undefined })], semesterEnd: undefined });
  assert.equal(items.length, 7);
  assert.equal(total, 7);
});

test('pertemuan: hari ini tetap "berikutnya" sampai kelasnya selesai', () => {
  assert.equal(build({ today: '2026-12-21', nowMinutes: 540 }).items.find((i) => i.isNext)?.number, 5);
  assert.equal(build({ today: '2026-12-21', nowMinutes: 550 }).items.find((i) => i.isNext)?.number, 6);
});

test('tautan: sumber dari domain persis, bukan teks yang mirip', () => {
  const label = (url: string) => linkSource(normalizeLink(url)!).label;
  assert.equal(label('https://www.youtube.com/watch?v=1'), 'YouTube');
  assert.equal(label('youtu.be/abc'), 'YouTube');
  assert.equal(label('https://m.youtube.com/x'), 'YouTube');
  assert.equal(label('https://drive.google.com/file/d/1aB9x'), 'Google Drive');
  assert.equal(label('https://docs.google.com/document/d/1'), 'Google Docs');
  assert.equal(label('https://docs.google.com/spreadsheets/d/1'), 'Google Sheets');
  assert.equal(label('https://docs.google.com/presentation/d/1'), 'Google Slides');
  assert.equal(label('https://docs.google.com/forms/d/1'), 'Google Forms');
  assert.equal(label('https://classroom.google.com/c/1'), 'Google');
  assert.equal(label('https://youtube.com.situs-lain.com/a'), 'youtube.com.situs-lain.com');
  assert.equal(label('https://situs.id/?u=youtube.com'), 'situs.id');
  assert.equal(label('https://youtube.com@jahat.com/a'), 'jahat.com');
  assert.equal(label('https://jahat.com\\@youtube.com'), 'jahat.com');
  assert.equal(label('https://bukanyoutube.com'), 'bukanyoutube.com');
});

test('tautan: alamat dilengkapi, yang bukan web ditolak', () => {
  assert.equal(normalizeLink(' situs.id/a '), 'https://situs.id/a');
  for (const bad of ['', 'halo', 'dua kata.com', 'javascript:alert(1)', 'intent://x.com', 'file:///sdcard/a', 'https://']) {
    assert.equal(normalizeLink(bad), null, bad);
  }
});

test('file: jenis dan status', () => {
  assert.equal(fileTypeLabel({ name: 'Slide.PPTX' }), 'PPT');
  assert.equal(fileTypeLabel({ name: 'tanpa akhiran', mime: 'application/pdf' }), 'PDF');
  assert.equal(fileTypeLabel({ name: 'tanpa akhiran' }), null);
  assert.equal(fileState({ id: 'f', status: 'COPYING' }, true), 'COPYING');
  assert.equal(fileState({ id: 'f', status: 'COPYING' }, false), 'FAILED');
  assert.equal(fileState({ id: 'f', status: 'READY' }, false), 'READY');
});

const backup = (patch: Partial<BackupData> = {}): BackupData => ({
  semesters: [],
  courses: [{ id: 'c1' }] as BackupData['courses'],
  events: [],
  eventExceptions: [],
  tasks: [{ id: 't1', meetingId: 'hilang' }] as BackupData['tasks'],
  reminders: [],
  prefs: {},
  ...patch,
});

test('cadangan: catatan dan tautan ikut, yang yatim dibuang, cadangan lama tetap sah', () => {
  const kept = meeting({ eventId: 'jadwal-terhapus' });
  const data = pruneOrphanBackupRows(
    backup({
      meetings: [kept, meeting({ id: 'lain', courseId: 'c2' })],
      meetingLinks: [
        { id: 'l1', meetingId: kept.id, url: 'https://a.id', createdAt: 0 },
        { id: 'l2', meetingId: 'lain', url: 'https://b.id', createdAt: 0 },
      ],
    })
  );
  assert.deepEqual(data.meetings?.map((m) => [m.id, m.eventId]), [[kept.id, undefined]]);
  assert.deepEqual(data.meetingLinks?.map((l) => l.id), ['l1']);
  assert.equal(data.tasks[0]?.meetingId, undefined);

  const old = validateBackupEnvelope(JSON.stringify(createBackupEnvelope(backup())));
  assert.equal(old.isValid, true);
  assert.deepEqual(pruneOrphanBackupRows(backup()).meetings, []);
  const broken = JSON.stringify(createBackupEnvelope({ ...backup(), meetings: 'x' as never }));
  assert.equal(validateBackupEnvelope(broken).isValid, false);
});

test('migrasi 6: tugas lama tidak berubah, hapus pertemuan tidak menghapus tugas', () => {
  const fresh = new DatabaseSync(':memory:');
  fresh.exec(CREATE_TABLES_SQL);
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(CREATE_TABLES_SQL.replace(CREATE_MEETING_TABLES_SQL, '').replace(/\n\s*meeting_id TEXT REFERENCES[^\n]*/, ''));
  db.exec(`INSERT INTO semesters (id, name, created_at, updated_at) VALUES ('s1', 'S', 0, 0);
    INSERT INTO courses (id, semester_id, name, created_at, updated_at) VALUES ('c1', 's1', 'C', 0, 0);
    INSERT INTO tasks (id, semester_id, course_id, title, due_at, created_at, updated_at) VALUES ('t1', 's1', 'c1', 'Lama', 9, 0, 0);`);

  db.exec(CREATE_MEETING_TABLES_SQL);
  db.exec('ALTER TABLE tasks ADD COLUMN meeting_id TEXT REFERENCES meetings(id) ON DELETE SET NULL;');
  const task = () => db.prepare('SELECT title, due_at, meeting_id FROM tasks').get() as Record<string, unknown>;
  assert.deepEqual({ ...task() }, { title: 'Lama', due_at: 9, meeting_id: null });

  db.exec(`INSERT INTO meetings (id, course_id, date, created_at, updated_at) VALUES ('m1', 'c1', '2026-12-21', 0, 0);
    INSERT INTO meeting_links (id, meeting_id, url, created_at) VALUES ('l1', 'm1', 'https://a.id', 0);
    UPDATE tasks SET meeting_id = 'm1';
    DELETE FROM meetings;`);
  assert.equal(task().meeting_id, null);
  assert.equal((db.prepare('SELECT count(*) n FROM meeting_links').get() as { n: number }).n, 0);

  const columns = (source: DatabaseSync) =>
    source.prepare("SELECT name FROM pragma_table_info('tasks') ORDER BY name").all().map((r) => r.name);
  assert.deepEqual(columns(db), columns(fresh));
});
