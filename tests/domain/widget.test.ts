import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import type { FrameStats } from '../../src/domain/avatarFrame.ts';
import type { FlameView } from '../../src/domain/flame.ts';
import { EMPTY_PROFILE } from '../../src/domain/profile.ts';
import { draftDueAt, newTaskDraft, postponedDue } from '../../src/domain/taskForm.ts';
import type { Event, Task } from '../../src/domain/types.ts';
import {
  WIDGET_CELLS,
  WIDGET_SECTIONS,
  doneThisWeek,
  nextFrame,
  widgetClasses,
  widgetTaskToRow,
  widgetTasks,
  widgetWeek,
  type WidgetSource,
} from '../../src/domain/widget.ts';
import { buildWidgetSnapshot, type WidgetInput } from '../../src/features/widget/widgetSnapshot.ts';
import { resources } from '../../src/i18n/index.ts';
import { DEFAULT_KAWAL_LOOK } from '../../src/theme/look.ts';

const TODAY = '2026-12-28'; // Senin
const at = (day: string, time: string) => new Date(`${day}T${time}:00`).getTime();
const STAMP = { createdAt: 0, updatedAt: 0 };

const event = (over: Partial<Event>): Event => ({
  id: 'e1', semesterId: 's1', courseId: 'c1', kind: 'LECTURE', title: 'Statistika Dasar', room: 'Ruang 204',
  repeat: 'WEEKLY', weekday: 1, intervalWeeks: 1, validFrom: '2026-12-01', startMin: 570, endMin: 670, ...STAMP, ...over,
});
const task = (over: Partial<Task>): Task => ({
  id: 't1', semesterId: 's1', title: 'Laporan', type: 'REPORT', dueAt: at(TODAY, '21:00'), dueHasTime: true,
  priority: 1, status: 'TODO', ...STAMP, ...over,
});
const source = (over: Partial<WidgetSource> = {}): WidgetSource => ({
  semesterId: 's1',
  courses: [{ id: 'c1', semesterId: 's1', name: 'Statistika', credits: 3, colorKey: 'sky', sortOrder: 0, ...STAMP }],
  events: [event({})], exceptions: [], tasks: [], reminders: [], ...over,
});
const STATS: FrameStats = {
  streak: 0, days: 0, semesters: 0, onTime: 0, early: 0, morning: 0, exams: 0, done: 0, mission: 0, settled: 0,
  week: 0, run: 0, photos: 0, notes: 0, graduated: 0,
};
const FLAME = {
  day: TODAY, count: 9, best: 12, lit: true, level: 1, week: ['lit', 'future', 'future', 'future', 'future', 'future', 'future'],
} as unknown as FlameView;
const input = (over: Partial<WidgetInput> = {}): WidgetInput => ({
  ...source(), today: TODAY, profile: { ...EMPTY_PROFILE, nickname: 'Raka', semester: 3 }, flame: FLAME, frame: 'plain',
  ring: 'gold', unlocked: ['plain'], stats: STATS, look: DEFAULT_KAWAL_LOOK, preference: 'LIGHT', ...over,
});

test('widget: jadwal dua pekan, hanya semester aktif dan yang belum dihapus', () => {
  const list = widgetClasses(
    source({ events: [event({}), event({ id: 'e2', semesterId: 's2' }), event({ id: 'e3', deletedAt: 1 }), event({ id: 'e4', title: '' })] }),
    TODAY
  );
  assert.deepEqual([...new Set(list.map((c) => c.day))], ['2026-12-28', '2027-01-04', '2027-01-11']);
  assert.equal(list.length, 6);
  assert.ok(list.some((c) => c.title === 'Statistika'), 'jadwal tanpa judul memakai nama mata kuliah');
});

test('widget: tugas diurutkan menurut tenggat dan membawa pengingatnya', () => {
  const due = at(TODAY, '08:00');
  const { list, total } = widgetTasks(source({
    tasks: [task({}), task({ id: 't2', dueAt: due }), task({ id: 't3', status: 'DONE' }), task({ id: 't4', deletedAt: 1 })],
    reminders: [{ id: 'r1', targetType: 'TASK', taskId: 't2', channel: 'ALARM', offsetMin: 60, isEnabled: true, ...STAMP }],
  }));
  assert.deepEqual(list.map((t) => t.id), ['t2', 't1']);
  assert.equal(total, 2);
  assert.deepEqual(list[0]!.reminders, [`r1|due:${due}`]);
});

test('widget: jumlah tugas tetap benar walau daftarnya dipotong', () => {
  const { list, total } = widgetTasks(source({ tasks: Array.from({ length: 30 }, (_, i) => task({ id: `t${i}` })) }));
  assert.equal(total, 30);
  assert.equal(list.length, 12);
});

test('widget: tugas dari jendela kecil memakai bawaan form tugas baru', () => {
  const now = at(TODAY, '10:00');
  const draft = newTaskDraft(now);
  const row = widgetTaskToRow({ id: 'task-1', title: 'laporan kimia', due: draftDueAt(draft), at: now }, 's1');
  assert.deepEqual([row.title, row.priority, row.dueHasTime, row.status], ['Laporan Kimia', draft.priority, !draft.allDay, 'TODO']);
  // Pengingat di WidgetAdded.kt dan jam tenggat di QuickAddActivity.kt disalin dari bawaan ini.
  const kotlin = (name: string) => readFileSync(`android/app/src/main/java/com/syukron/academicplanner/widget/${name}.kt`, 'utf8');
  assert.match(kotlin('WidgetAdded'), new RegExp(`= ${draft.reminders[0]!.offsetMin} \\* 60_000L`));
  assert.equal(draft.dueMinutes, 23 * 60 + 59);
  assert.match(kotlin('QuickAddActivity'), /HOUR_OF_DAY, 23\)\s+set\(Calendar.MINUTE, 59/);
});

test('tunda tenggat: jamnya tetap, dan yang terlambat dihitung dari hari ini', () => {
  const now = at('2026-12-28', '10:00');
  assert.equal(postponedDue(at('2026-12-31', '16:00'), 1, now), at('2027-01-01', '16:00'));
  assert.equal(postponedDue(at('2026-12-20', '23:59'), 1, now), at('2026-12-29', '23:59'));
  assert.equal(postponedDue(at('2026-12-28', '08:00'), 7, now), at('2027-01-04', '08:00'));
});

test('widget: tugas beres pekan ini dihitung sejak Senin', () => {
  const done = (id: string, day: string) => task({ id, status: 'DONE', completedAt: at(day, '10:00') });
  assert.equal(doneThisWeek([done('a', '2026-12-27'), done('b', TODAY), done('c', '2027-01-01'), task({})], TODAY), 2);
});

test('widget: bingkai berikutnya yang paling dekat, sesuai jenjang, tanpa toga', () => {
  assert.equal(nextFrame({ ...STATS, streak: 5 }, 'college', ['plain', 'sprout'])?.id, 'cat');
  assert.equal(nextFrame({ ...STATS, done: 9 }, 'sma', ['plain'])?.id, 'headphone');
  assert.notEqual(nextFrame({ ...STATS, done: 9 }, 'college', ['plain'])?.id, 'headphone');
  const all = Object.keys(resources.id.translation.frames.name).filter((id) => id !== 'toga');
  assert.equal(nextFrame(STATS, 'college', all as never), null);
});

test('widget: pekan runtutan membawa tanggalnya', () => {
  const week = widgetWeek(FLAME);
  assert.deepEqual([week[0], week[6]!.day], [{ day: TODAY, cell: 'lit' }, '2027-01-03']);
});

test('widget: potret lengkap, tanpa kunci teks yang belum diterjemahkan', () => {
  const snapshot = buildWidgetSnapshot(input({ tasks: [task({})] }));
  const json = JSON.stringify(snapshot);
  assert.doesNotMatch(json, /"(widget|frames|home|profile)\.[a-zA-Z.]+"/);
  assert.equal(snapshot.counted.tasks!.other, '{n} tugas');
  assert.equal(snapshot.texts.until, 'sampai {t}');
  assert.equal(snapshot.salutes[1]!.text, 'Selamat pagi, Raka');
  assert.ok(snapshot.nextFrame);
  for (const svg of Object.values(snapshot.art).filter((v): v is string => typeof v === 'string')) assert.match(svg, /^<svg viewBox="/);
});

test('widget: tanpa data pun potretnya tetap jadi', () => {
  const snapshot = buildWidgetSnapshot(input({ semesterId: '', courses: [], events: [], profile: EMPTY_PROFILE }));
  assert.equal(snapshot.hasCourses, false);
  assert.deepEqual([snapshot.classes, snapshot.tasks, snapshot.profile.initial], [[], [], '']);
});

test('widget: tiap widget terdaftar di Android dengan ukuran, nama, dan contoh yang sama', () => {
  const res = 'android/app/src/main/res';
  const manifest = readFileSync('android/app/src/main/AndroidManifest.xml', 'utf8');
  const kinds = readFileSync('android/app/src/main/java/com/syukron/academicplanner/widget/WidgetKinds.kt', 'utf8');
  const all = WIDGET_SECTIONS.flatMap((s) => s.kinds.map((kind) => ({ kind, section: s.id })));
  assert.deepEqual(all.map((k) => k.kind).sort(), Object.keys(WIDGET_CELLS).sort());
  for (const { kind, section } of all) {
    const file = `widget_${kind.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)}`;
    assert.match(manifest, new RegExp(`\\.widget\\.${kind[0]!.toUpperCase()}${kind.slice(1)}Widget"[^>]*@string/${file}"`));
    assert.match(kinds, new RegExp(`\\("${kind}",`));
    const xml = readFileSync(`${res}/xml/${file}.xml`, 'utf8');
    const [columns, rows] = WIDGET_CELLS[kind];
    assert.match(xml, new RegExp(`targetCellWidth="${columns}"\\s+android:targetCellHeight="${rows}"`));
    assert.ok(['webp', 'png'].some((ext) => existsSync(`${res}/drawable-nodpi/widget_preview_${file.slice(7)}.${ext}`)), file);
    for (const [lang, dir] of [['id', 'values'], ['en', 'values-en']] as const) {
      const texts = resources[lang].translation.widget;
      const strings = readFileSync(`${res}/${dir}/widget_strings.xml`, 'utf8').replaceAll("\\'", "'");
      assert.ok(strings.includes(`"${file}">${texts.section[section]}: ${texts.kind[kind].name}<`), `${lang} ${kind}`);
      assert.ok(strings.includes(`"${file}_sub">${texts.kind[kind].sub}<`), `${lang} ${kind}`);
    }
  }
});
