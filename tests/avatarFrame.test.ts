import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FRAME_IDS,
  FRAME_RULES,
  RING_IDS,
  countFilledMeetings,
  countFinishedSemesters,
  countPassedExams,
  countTasks,
  earnedFrames,
  mergeRewards,
  nextStreak,
  parseRing,
  visibleFrames,
} from '../src/domain/avatarFrame.ts';
import { FRAME_ART, FRAME_BOUNDS, fitFrame, frameReach, frameSvg, ringSwatchSvg } from '../src/theme/frameArt.ts';
import { resources } from '../src/i18n/index.ts';

test('hitungan harian: sama hari tetap, besoknya naik, terlewat mulai lagi', () => {
  const first = nextStreak(undefined, '2026-12-31');
  assert.equal(first.count, 1);
  assert.equal(nextStreak(first, '2026-12-31'), first);
  assert.equal(nextStreak(first, '2027-01-01').count, 2);
  assert.equal(nextStreak(first, '2027-01-02').count, 1);
});

test('tugas tepat waktu dan semester selesai', () => {
  const task = { status: 'DONE', dueAt: 100, completedAt: 100 } as any;
  assert.equal(countTasks([task, { ...task, completedAt: 101 }, { ...task, deletedAt: 1 }, { ...task, status: 'TODO' }]).onTime, 1);
  const semesters = [{ id: 'a', endDate: '2026-06-30' }, { id: 'b', endDate: '2026-06-30' }, { id: 'c', endDate: '2027-06-30' }] as any;
  assert.equal(countFinishedSemesters(semesters, [{ semesterId: 'a' }, { semesterId: 'c' }] as any, '2026-12-25'), 1);
});

test('bingkai terbuka sesuai syarat', () => {
  const none = { streak: 0, days: 0, semesters: 0, onTime: 0, early: 0, morning: 0, exams: 0, done: 0, graduated: 0, mission: 0, settled: 0, week: 0, run: 0, photos: 0, notes: 0 };
  assert.deepEqual(earnedFrames(none, 'college'), ['plain']);
  // Selesai satu semester membuka Puncak, bukan toga.
  assert.deepEqual(earnedFrames({ ...none, streak: 7, semesters: 1, onTime: 19 }, 'college'), ['plain', 'sprout', 'cat', 'summit']);
  assert.deepEqual(earnedFrames({ ...none, done: 10 }, 'college'), ['plain']);
  assert.deepEqual(earnedFrames({ ...none, done: 10 }, 'smp'), ['plain', 'plane']);
  assert.deepEqual(earnedFrames({ ...none, mission: 3, week: 10, notes: 19 }, 'college'), ['plain', 'peek', 'magnifier']);
});

test('tugas lebih awal, tugas pagi, dan ujian lewat', () => {
  const due = new Date(2026, 11, 25, 23, 59).getTime();
  const done = (day: number, hour: number) => ({ status: 'DONE', dueAt: due, completedAt: new Date(2026, 11, day, hour).getTime() }) as any;
  assert.deepEqual(countTasks([done(23, 7), done(24, 2), done(25, 8), done(26, 4)]), { onTime: 3, early: 1, morning: 2, done: 4 });
  const exam = { kind: 'EXAM', date: '2026-12-24' } as any;
  assert.equal(countPassedExams([exam, { ...exam, date: '2026-12-25' }, { ...exam, kind: 'LECTURE' }, { ...exam, deletedAt: 1 }], '2026-12-25'), 1);
});

test('urutan dari ringan ke besar, bingkai jenjang lain tersembunyi kecuali sudah terbuka', () => {
  const school = visibleFrames('sma', ['plain', 'plane']);
  assert.deepEqual(school.slice(0, 5), ['plain', 'peek', 'plane', 'headphone', 'sprout']);
  assert.equal(school.at(-1), 'summit');
  assert.deepEqual(visibleFrames('college', ['plain']).slice(-2), ['summit', 'toga']);
  assert.ok(school.includes('plane') && !school.includes('rocket') && !school.includes('toga'));
  assert.equal(visibleFrames('college', ['plain']).length, 19);
});

test('pertemuan berfoto dan bercatatan dihitung per pertemuan', () => {
  const meetings = [{ id: 'a', notes: 'isi' }, { id: 'b', notes: '  ' }, { id: 'c' }] as any;
  const photo = { meetingId: 'a', mime: 'image/jpeg', status: 'READY' } as any;
  const files = [photo, photo, { ...photo, meetingId: 'b', status: 'FAILED' }, { ...photo, meetingId: 'c', mime: 'application/pdf' }, { ...photo, meetingId: 'hilang' }];
  assert.deepEqual(countFilledMeetings(meetings, files), { photos: 1, notes: 1 });
});

test('tiap bingkai punya gambar, syarat, dan ucapan', () => {
  for (const id of FRAME_IDS) {
    if (id !== 'plain') assert.ok(FRAME_ART[id].front, id);
    const svg = `${frameSvg(id, 'back') ?? ''}${frameSvg(id, 'front', 'gold') ?? ''}`;
    assert.ok(!/NaN|undefined/.test(svg), id);
    for (const dict of [resources.id.translation, resources.en.translation] as any[]) {
      const { stat } = FRAME_RULES[id];
      if (stat) assert.ok(dict.frames.rule[stat] && dict.frames.reward[id], id);
    }
  }
});

test('jarak mengikuti bingkai: polos rapat, yang besar diberi ruang', () => {
  assert.deepEqual(frameReach('plain', 'none', 56), { left: 0, top: 0, right: 0, bottom: 0 });
  assert.ok(frameReach('plain', 'gold', 56).bottom < 6);
  assert.ok(frameReach('magnifier', 'gold', 56).bottom > 20);
  // Di Beranda cincin polos muat di kotaknya, jadi foto tidak bergeser.
  assert.ok(frameReach('plain', 'gold', 44, true).right < 0.1);
  assert.ok(frameReach('magnifier', 'gold', 44, true).right > 10);
});

test('di etalase semua bingkai utuh di dalam kotak dan tepat di tengah', () => {
  for (const id of FRAME_IDS) {
    const { photo, left, top } = fitFrame(id, 'gold', 100, 64);
    const [l, t, r, b] = FRAME_BOUNDS[id];
    const scale = photo / 72;
    const edges = [left - (24 - l) * scale, top - (24 - t) * scale, 100 - left - photo - (r - 96) * scale, 100 - top - photo - (b - 96) * scale];
    for (const edge of edges) assert.ok(edge >= -0.01, id);
    assert.ok(Math.abs(edges[0]! - edges[2]!) < 0.01 && Math.abs(edges[1]! - edges[3]!) < 0.01, id);
    assert.ok(photo > 55 && photo <= 64, id);
  }
});

test('tiap bingkai punya nama di dua bahasa', () => {
  for (const dict of [resources.id.translation, resources.en.translation] as any[]) {
    for (const id of FRAME_IDS) assert.ok(dict.frames.name[id], id);
    for (const id of RING_IDS) assert.ok(dict.frames.ring[id], id);
  }
});

test('cincin: semua tergambar, pilihan lama pindah ke penggantinya', () => {
  for (const id of RING_IDS) {
    if (id === 'none') assert.equal(frameSvg('plain', 'front', id), null);
    else assert.ok(!/NaN|undefined/.test(ringSwatchSvg(id) + frameSvg('plain', 'front', id)), id);
  }
  assert.deepEqual(['yellow', 'white', 'black', 'green', 'none', 'beads'].map(parseRing), ['gold', 'silver', 'night', 'leaf', 'none', 'beads']);
  assert.equal(parseRing(undefined), undefined);
  assert.equal(parseRing('toString'), undefined);
});

test('pulihkan cadangan: hitungan bersambung dan yang sudah diraih tidak hilang', () => {
  const local = { frame: 'plain', ring: 'gold', unlocked: ['plain', 'toga'], streak: { day: '2026-12-25', count: 1 } } as any;
  const saved = { frame: 'cat', ring: 'green', unlocked: ['plain', 'sprout', 'cat'], streak: { day: '2026-12-24', count: 14 } };
  assert.deepEqual(mergeRewards(local, saved), {
    frame: 'cat',
    ring: 'leaf',
    unlocked: ['plain', 'sprout', 'cat', 'toga'],
    streak: { day: '2026-12-25', count: 15 },
    days: 14,
  });
  // Cadangan lama atau isi rusak tidak mengubah apa pun.
  assert.deepEqual(mergeRewards(local, undefined), local);
  assert.deepEqual(mergeRewards(local, { frame: 'naga', ring: 1, unlocked: 'semua', streak: { day: 'x', count: -1 }, days: 'x' }), { ...local, days: 0 });
});