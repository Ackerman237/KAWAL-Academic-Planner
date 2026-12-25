import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FLAME_NEED_MS,
  flameLook,
  flameView,
  mergeFlames,
  parseFlame,
  restDays,
  startFlame,
  updateFlame,
  type Flame,
  type FlameSource,
} from '../src/domain/flame.ts';

// Senin 7 Desember 2026.
const day = (n: number) => `2026-12-${String(n).padStart(2, '0')}`;
const at = (n: number, hour = 12, minute = 0) => new Date(2026, 11, n, hour, minute).getTime();
const semester = { id: 's', startDate: '2026-09-01', endDate: '2027-01-31' } as any;
const lecture = (weekday: number) =>
  ({ id: `e${weekday}`, kind: 'LECTURE', repeat: 'WEEKLY', weekday, intervalWeeks: 1, validFrom: '2026-09-07', startMin: 480, endMin: 580 }) as any;
let n = 0;
const task = (created: number, completed: number | null, due: number, extra = {}) =>
  ({ id: `t${n++}`, status: completed === null ? 'TODO' : 'DONE', createdAt: created, completedAt: completed ?? undefined, dueAt: due, ...extra }) as any;
/** Kelas Senin sampai Jumat; Sabtu dan Minggu libur. */
const src = (extra: Partial<FlameSource> = {}): FlameSource =>
  ({ semesters: [semester], events: [1, 2, 3, 4, 5].map(lecture), exceptions: [], tasks: [], meetings: [], ...extra });
const used = (flame: Flame): Flame => ({ ...flame, usedMs: FLAME_NEED_MS });
const run = (base: number, shields: number, from = 8): Flame => ({ ...startFlame(day(from)), base, best: base, shields });

test('Menyala lewat satu tugas atau dua menit, dan padam lagi bila centangnya dibatalkan', () => {
  const flame = run(4, 0);
  assert.equal(flameView(flame, src()).lit, false);
  assert.equal(flameView({ ...flame, usedMs: FLAME_NEED_MS - 1 }, src()).lit, false);
  assert.deepEqual([flameView(used(flame), src())].map((v) => [v.lit, v.count, v.celebrate]), [[true, 5, true]]);
  const done = task(at(8, 9), at(8, 10), at(9));
  assert.equal(flameView(flame, src({ tasks: [done] })).count, 5);
  const undone = flameView({ ...flame, seen: 1 }, src({ tasks: [{ ...done, status: 'TODO', completedAt: undefined }] }));
  assert.deepEqual([undone.count, undone.note, undone.celebrate], [4, 'dimmed', false]);
});

test('Hari menyala bersambung; terlewat memakai Pelindung, lalu putus tanpa menghapus rekor', () => {
  const next = updateFlame(used(run(4, 1)), day(9), src());
  assert.deepEqual([next.base, next.usedMs, next.marks[day(8)]], [5, 0, 'lit']);
  const saved = updateFlame(next, day(10), src());
  assert.deepEqual([saved.base, saved.shields, saved.marks[day(9)]], [5, 0, 'shield']);
  assert.equal(flameView(saved, src()).note, 'shield');
  const out = updateFlame(saved, day(11), src());
  assert.deepEqual([out.base, out.best, flameView(out, src()).note], [0, 5, 'out']);
});

test('Hari libur tidak memutus dan tidak menambah; "Cek besok" menambah', () => {
  // Jumat 11 menyala, Sabtu dan Minggu tidak dibuka.
  const monday = updateFlame(used(run(3, 0, 11)), day(14), src());
  assert.deepEqual([monday.base, monday.marks[day(12)], monday.marks[day(13)]], [4, 'rest', 'rest']);
  assert.equal(monday.shields, 1, 'jatah Senin');
  const saturday = updateFlame(used(run(3, 0, 11)), day(12), src());
  assert.equal(flameView(saturday, src()).rest, true);
  const checked = { ...saturday, checked: true };
  assert.deepEqual([flameView(checked, src()).count, flameView(checked, src()).note], [5, 'tomorrow']);
  assert.equal(updateFlame(checked, day(13), src()).base, 5);
});

test('Libur hanya dikenali bila sudah punya jadwal, dan tenggat membuatnya bukan libur', () => {
  assert.deepEqual([...restDays(src(), day(11), day(14))], [day(12), day(13)]);
  assert.equal(restDays(src({ events: [] }), day(11), day(14)).size, 0);
  assert.deepEqual([...restDays(src({ tasks: [task(at(1), null, at(12))] }), day(11), day(14))], [day(13)]);
});

test('Libur semester: api tidur dan hitungannya tidak putus', () => {
  const source = src({ semesters: [{ ...semester, endDate: day(8) }] });
  const later = updateFlame(used(run(6, 0)), '2027-01-20', source);
  assert.deepEqual([later.base, flameView(later, source).note], [7, 'break']);
});

test('Jatah gratis tiap Senin, paling banyak tersimpan tiga', () => {
  let flame = startFlame(day(8));
  assert.equal(flame.shields, 1);
  for (let d = 9; d <= 29; d++) flame = updateFlame(used(flame), day(d), src());
  assert.equal(flame.shields, 3);
});

test('Bonus tugas: minggu lalu tuntas tepat waktu dengan dua tugas sah; dibatalkan dalam 7 hari ditarik', () => {
  const tasks = [task(at(1), at(8), at(9)), task(at(2), at(9), at(10))];
  const before = used(run(5, 0, 13));
  const given = updateFlame(before, day(14), src({ tasks }));
  assert.equal(given.shields, 2, 'jatah Senin dan bonus');
  assert.equal(updateFlame(given, day(14), src({ tasks })).shields, 2, 'hanya sekali');
  const undone = [tasks[0], { ...tasks[1], status: 'TODO', completedAt: undefined }];
  const taken = updateFlame(given, day(15), src({ tasks: undone }));
  assert.equal(taken.shields, 0, 'Senin tidak dibuka memakai satu, bonusnya ditarik');
  assert.equal(updateFlame({ ...given, usedMs: FLAME_NEED_MS, shields: 0 }, day(15), src({ tasks: undone })).debt, 1, 'sudah terpakai');
  // Lewat tujuh hari tidak ditarik lagi.
  assert.equal(updateFlame({ ...given, day: day(22), freeWeek: day(21) }, day(22), src({ tasks: undone })).shields, 2);
  // Ada yang telat, atau dibuat di hari yang sama: tidak ada bonus.
  const late = [...tasks, task(at(1), at(11), at(10))];
  assert.equal(updateFlame(before, day(14), src({ tasks: late })).shields, 1);
  const sameDay = [task(at(8, 8), at(8, 9), at(9)), task(at(9, 8), at(9, 9), at(10))];
  assert.equal(updateFlame(before, day(14), src({ tasks: sameDay })).shields, 1);
});

test('Bonus catatan: tiga pertemuan yang dicatat pada hari kelasnya, diberikan esoknya', () => {
  const note = (d: number, updated = d) => ({ id: `m${d}`, date: day(d), notes: 'isi', updatedAt: at(updated) }) as any;
  const meetings = [note(7), note(8), note(9)];
  const flame = updateFlame({ ...run(2, 0, 9), usedMs: FLAME_NEED_MS }, day(9), src({ meetings }));
  assert.equal(flame.shields, 0);
  const next = updateFlame(flame, day(10), src({ meetings }));
  assert.equal(next.shields, 1);
  // Catatan yang diperbaiki di hari lain tetap terhitung; yang baru diisi belakangan tidak.
  const edited = [note(7, 10), note(8), note(9)];
  assert.equal(updateFlame(flame, day(10), src({ meetings: edited })).shields, 1);
  assert.equal(updateFlame({ ...run(2, 0, 9), usedMs: FLAME_NEED_MS }, day(10), src({ meetings: edited })).shields, 0);
});

test('Warna api dari tugas sah hari itu; yang dibuat dan dicentang beruntun dihitung satu', () => {
  const planned = (count: number) => Array.from({ length: count }, (_, i) => task(at(1 + i), at(8, 9 + i), at(20)));
  const level = (tasks: any[]) => flameView(run(4, 0), src({ tasks })).level;
  assert.deepEqual([planned(1), planned(3), planned(5)].map(level), [1, 2, 3]);
  const burst = Array.from({ length: 6 }, (_, i) => task(at(1, 9, i), at(8, 9, i), at(20)));
  assert.equal(level(burst), 1);
  const view = flameView({ ...run(4, 0), seen: 3 }, src({ tasks: planned(3) }));
  assert.deepEqual([view.note, view.celebrate], ['adjusted', false]);
  assert.deepEqual([flameLook(1, 1).tone, flameLook(100, 1).tone, flameLook(100, 3).tone], ['orange', 'blue', 'purple']);
});

test('Hari 1 dan 2 baru percikan; api lahir di hari ke-3, dan warnanya baru naik sesudah itu', () => {
  const tasks = Array.from({ length: 5 }, (_, i) => task(at(1 + i), at(8, 9 + i), at(20)));
  const seen = [0, 1, 2, 3].map((base) => flameView(run(base, 0), src({ tasks })));
  assert.deepEqual(seen.map((v) => [v.count, v.note, v.level]), [[1, 'spark', 1], [2, 'spark', 1], [3, 'purple', 3], [4, 'purple', 3]]);
  assert.equal(flameView(used(run(2, 0)), src()).note, 'born');
  assert.deepEqual([flameLook(2, 1).spark, flameLook(3, 1).spark], [true, false]);
  const marks = { [day(7)]: 'lit', [day(8)]: 'lit', [day(9)]: 'lit' } as const;
  assert.deepEqual(flameView(used({ ...run(3, 0, 10), marks }), src()).week.slice(0, 5), ['spark', 'spark', 'lit', 'lit', 'future']);
  const broken = { [day(7)]: 'lit', [day(8)]: 'missed', [day(9)]: 'lit' } as const;
  assert.deepEqual(flameView(used({ ...run(1, 0, 10), marks: broken }), src()).week.slice(0, 4), ['lit', 'missed', 'spark', 'spark']);
});

test('Pengguna lama meneruskan hitungannya', () => {
  const same = startFlame(day(8), { day: day(8), count: 12 });
  assert.equal(flameView(same, src()).count, 12);
  const next = updateFlame(startFlame(day(9), { day: day(8), count: 12 }), day(9), src());
  assert.deepEqual([next.base, flameView(next, src()).count], [12, 12]);
});

test('Pulihkan cadangan: hitungan terpanjang dipakai, Pelindung tidak bertambah', () => {
  const phone = startFlame(day(9));
  const backup = used(run(12, 2, 8));
  const merged = mergeFlames(phone, backup, day(9), src());
  assert.deepEqual([merged.base, merged.shields, merged.day], [13, 2, day(9)]);
  assert.equal(mergeFlames(merged, backup, day(9), src()).shields, 2);
  // Cadangan yang sudah lama putus tidak mengalahkan api di HP.
  const old = mergeFlames({ ...run(3, 0, 18), best: 3 }, run(9, 0, 8), day(18), src());
  assert.deepEqual([old.base, old.best], [3, 9]);
  assert.equal(mergeFlames(phone, run(50, 3, 20), day(9), src()).base, 0, 'tanggal masa depan diabaikan');
});

test('Isi rusak diabaikan, dan yang disimpan terbaca sama', () => {
  assert.equal(parseFlame('x'), undefined);
  assert.equal(parseFlame({ day: 'besok' }), undefined);
  const flame = updateFlame(used(run(4, 2)), day(9), src());
  assert.deepEqual(parseFlame(JSON.parse(JSON.stringify(flame))), flame);
  const odd = parseFlame({ day: day(8), base: -3, shields: 99, gifts: [null], marks: { x: 'lit' }, noted: 1 })!;
  assert.deepEqual([odd.base, odd.shields, odd.gifts, odd.marks], [0, 3, [], {}]);
});

test('Tidak dibuka sangat lama dan jam HP mundur tidak merusak hitungan', () => {
  const gone = updateFlame(run(40, 3), '2029-01-01', src());
  assert.deepEqual([gone.day, gone.base, gone.best], ['2029-01-01', 0, 40]);
  assert.equal(updateFlame(run(4, 0), day(7), src()).day, day(8));
  assert.equal(updateFlame(run(4, 0), day(2), src()).day, day(2));
});

test('Pengingat hanya untuk hari ini dan besok, bukan hari libur atau saat apinya padam', () => {
  assert.deepEqual(flameView(run(4, 0, 9), src()).remindDays, [day(9), day(10)]);
  assert.deepEqual(flameView(used(run(4, 0, 9)), src()).remindDays, [day(10)]);
  assert.deepEqual(flameView(used(run(4, 0, 11)), src()).remindDays, []);
  assert.deepEqual(flameView(run(0, 1), src()).remindDays, []);
});
