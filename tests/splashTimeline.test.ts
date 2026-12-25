import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bezierEase,
  seg,
  sample,
  track,
  points,
  EASE_LINEAR,
  skipsSplash,
  splashVariantFor,
  type Key,
} from '../src/domain/splashTimeline.ts';
import { DAILY, dailyBulge, dailyCard, dailyDrop, dailyFlip, dailyLeap, dailyPush, dailyRings } from '../src/domain/splashDaily.ts';
import * as STORY from '../src/domain/splashStory.ts';
import * as OPEN from '../src/domain/splashOpening.ts';
import { FLOOR_Y, KAYO_IDLE, kayoEyes, letterPose, type KayoPose } from '../src/domain/kayo.ts';
import { kPath } from '../src/domain/kMorph.ts';
import { WORD } from '../src/domain/logoMark.ts';

const near = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) < eps;

test('bezierEase: ujung 0 dan 1, monoton untuk kurva ease-out', () => {
  assert.equal(bezierEase(0, 0.19, 1, 0.22, 1), 0);
  assert.equal(bezierEase(1, 0.19, 1, 0.22, 1), 1);
  let prev = 0;
  for (let i = 1; i <= 20; i++) {
    const v = bezierEase(i / 20, 0.19, 1, 0.22, 1);
    assert.ok(v >= prev - 1e-9, 'harus naik terus');
    prev = v;
  }
  assert.ok(bezierEase(0.1, 0.19, 1, 0.22, 1) > 0.4);
});

test('bezierEase: linear mengembalikan p, kurva pantul boleh lewat 1', () => {
  assert.equal(bezierEase(0.37, 0, 0, 1, 1), 0.37);
  assert.ok(bezierEase(0.7, 0.34, 1.56, 0.64, 1) > 1);
});

test('seg: sebelum mulai 0, sesudah selesai 1', () => {
  assert.equal(seg(0.5, [1, 2]), 0);
  assert.equal(seg(3.5, [1, 2]), 1);
  assert.equal(seg(2, [1, 2]), 0.5);
});

test('track: persen keyframe menjadi detik absolut, kurva bawaan CSS ease', () => {
  const keys = track(2, 4, [
    [0, [0]],
    [25, [1], EASE_LINEAR],
    [100, [3]],
  ]);
  assert.deepEqual(
    keys.map((k) => k.t),
    [2, 3, 6]
  );
  assert.deepEqual(keys[0]!.e, [0.25, 0.1, 0.25, 1]);
  assert.deepEqual(keys[1]!.e, EASE_LINEAR);
});

test('sample: fill both, interpolasi per segmen dengan kurvanya sendiri', () => {
  const keys = points(
    [
      [1, [0, 10], EASE_LINEAR],
      [2, [1, 20], EASE_LINEAR],
      [3, [1, 0]],
    ]
  );
  assert.deepEqual(sample(0, keys), [0, 10]);
  assert.deepEqual(sample(9, keys), [1, 0]);
  assert.deepEqual(sample(1.5, keys), [0.5, 15]);
  assert.deepEqual(sample(2, keys), [1, 20]);
  const mid = sample(2.5, keys);
  assert.equal(mid[0], 1);
  assert.ok(mid[1]! > 0 && mid[1]! < 20);
});

function allTracks(o: Record<string, unknown>): Key[][] {
  const out: Key[][] = [];
  const visit = (v: unknown) => {
    if (Array.isArray(v) && v.length > 0 && typeof v[0] === 'object' && v[0] !== null && 't' in v[0]) {
      out.push(v as Key[]);
    } else if (Array.isArray(v)) v.forEach(visit);
  };
  Object.values(o).forEach(visit);
  return out;
}

test('semua track: waktu tidak mundur dan jumlah nilai sama di tiap titik', () => {
  const tracks = [...allTracks(DAILY)];
  assert.ok(tracks.length > 5);
  for (const keys of tracks) {
    for (let i = 1; i < keys.length; i++) {
      assert.ok(keys[i]!.t >= keys[i - 1]!.t, 'waktu keyframe harus urut');
      assert.equal(keys[i]!.v.length, keys[0]!.v.length);
    }
  }
});

test('buka harian: kartu mulai di luar layar, mengendap utuh, lalu berakhir sebagai kata KAWAL', () => {
  assert.ok(dailyCard(0)[0] <= -560, 'kartu mulai di atas layar');
  const still = dailyCard(DAILY.flipAt);
  assert.ok(near(still[0], 0) && near(still[1], 1, 0.01) && near(still[2], 1, 0.01) && near(still[3], 0), 'kartu diam di lantai');
  assert.ok(dailyCard(DAILY.landed)[3] < -5, 'mendarat miring, sudutnya kena lebih dulu');
  assert.equal(dailyRings(DAILY.flipAt), 0);
  let last = dailyCard(0)[0];
  for (let t = 0; t < 1.3; t += 1 / 60) {
    const now = dailyCard(t)[0];
    assert.ok(now <= 1e-6 && Math.abs(now - last) < 60, 'kartu tidak menembus lantai dan tidak meloncat');
    last = now;
  }
  const before = dailyFlip(DAILY.flipAt);
  assert.ok(before.front && before.p === 0 && before.face === 1 && before.tall === 1, 'kartu utuh sebelum melompat');
  let side = before;
  for (let t = DAILY.flipAt; t < 1.6; t += 1 / 240) {
    const now = dailyFlip(t);
    if (now.front !== side.front) assert.ok(now.face < 0.05 && side.face < 0.05, 'bertukar sisi hanya saat tepat menyamping');
    assert.ok(Math.abs(now.rise - side.rise) < 6 && now.p >= side.p, 'lompatannya tidak putus');
    side = now;
  }
  const s = DAILY.settled;
  const landed = dailyFlip(s);
  assert.ok(!landed.front && landed.p === 1 && landed.face === 1 && near(landed.rise, 0) && near(landed.tall, 1, 0.01), 'K di tempatnya dalam kata');
  for (const l of DAILY.letters) assert.deepEqual(sample(s, l), [1, 0, 1, 1], 'huruf tegak tanpa penyet');
  assert.deepEqual(sample(s, DAILY.lift), [0], 'halaman belum terangkat');
  assert.deepEqual(dailyLeap(0, s), [0, 1, 1]);
  assert.equal(sample(DAILY.total, DAILY.lift)[0], 1, 'halaman hijau berhenti setinggi kepala Beranda');
  assert.equal(sample(DAILY.total, DAILY.merge)[0], 0, 'lalu menyatu dengannya');
  assert.equal(dailyBulge(DAILY.total), Math.sin(Math.PI));
  assert.ok(DAILY.dropAt >= DAILY.lift[DAILY.lift.length - 1]!.t - 0.1, 'sapaan turun sesudah halaman tersambung');
  for (const row of [0, 1, 2]) {
    assert.equal(dailyDrop(row, 0), -1, 'isi sapaan menunggu di atas layar');
    assert.ok(near(dailyDrop(row, DAILY.dropTime), 0), 'lalu tepat di tempatnya');
    for (let t = 0; t < DAILY.dropTime; t += 1 / 120) assert.ok(dailyDrop(row, t) <= 1e-9, 'tidak pernah turun melewati tempatnya');
  }
  assert.ok(Math.abs(dailyPush(DAILY.dropTime + 0.25)) < 0.05, 'Beranda diam lagi');
  for (let i = 0; i < 5; i++) assert.ok(dailyLeap(i, DAILY.merge[0]!.t)[0] <= -600, 'huruf sudah keluar lewat atas');
  assert.ok(DAILY.reveal <= DAILY.lift[0]!.t, 'Beranda sudah ada sebelum halaman ditarik');
  assert.ok(DAILY.lift[DAILY.lift.length - 1]!.t <= DAILY.total);
});

const FRAME = 1 / 60;
/** Tidak ada yang berpindah tempat mendadak di antara dua bingkai. */
function smoothMoves(pose: (t: number) => KayoPose, from: number, to: number) {
  let last = pose(from);
  for (let t = from; t < to; t += FRAME) {
    const now = pose(t);
    assert.ok(Math.abs(now.x - last.x) < 45 && Math.abs(now.y - last.y) < 60, `meloncat di ${t.toFixed(2)}`);
    assert.ok(now.sx > 0.4 && now.sy > 0.4 && now.scale > 0.3, `terlalu penyet di ${t.toFixed(2)}`);
    assert.ok(now.y <= FLOOR_Y + 15 || t >= STORY.PEEK_AT, 'tidak menembus lantai');
    last = now;
  }
}

test('pembuka: Kayo jatuh terbalik, pusing, menyapa, lalu jadi kata KAWAL', () => {
  const F = OPEN.OPENING;
  smoothMoves(OPEN.openingKayo, 0, OPEN.OPENING_LEAP.leap - FRAME);
  assert.ok(near(OPEN.openingKayo(F.crash).angle, 180, 1), 'mendarat terbalik');
  assert.equal(OPEN.openingKayo(F.up + 0.3).dizzy, 1);
  assert.equal(OPEN.openingKayo(F.hello + 0.2).happy, 1);
  assert.equal(OPEN.openingKayo(OPEN.OPENING_LEAP.leap - 0.01).k, 1, 'matanya sudah jadi K sebelum melompat');
  assert.equal(OPEN.openingKayo(OPEN.OPENING_LEAP.edge).visible, false);
  assert.ok(F.reveal <= F.lift && F.lift + F.liftTime <= F.total, 'layar isian siap sebelum halaman terangkat');
  for (let i = 0; i < 5; i++) {
    const p = letterPose(i, F.lift, OPEN.OPENING_LEAP);
    [0, 0, 0, 1, 1, 1].forEach((v, j) => assert.ok(near(p[j]!, v, 0.01), 'huruf diam sebelum naik'));
  }
});

test('cerita: jadwal menimbun Kayo, tertata menurut jam, lalu habis ditelan', () => {
  smoothMoves(STORY.storyKayo, 0, STORY.STORY_LEAP.leap - FRAME);
  assert.equal(STORY.sceneAt(0), 0);
  assert.equal(STORY.sceneAt(STORY.LOOP_FROM), STORY.SCENE_STARTS.length - 1);
  const times = STORY.BLOCKS.map((b) => b.time);
  assert.deepEqual(times, [...times].sort());
  STORY.BLOCKS.forEach((b, i) => {
    assert.equal(STORY.blockPose(i, STORY.LANDS[b.land]! - 0.6).visible, false);
    const row = STORY.blockPose(i, STORY.HOPS[0] - 0.05);
    assert.ok(row.visible && near(row.x, STORY.ROW.x, 0.5) && near(row.y, STORY.rowY(i), 0.5) && near(row.angle, 0, 0.5));
    assert.equal(row.row, 1);
    assert.ok(STORY.blockPose(i, STORY.HOPS[i]!).y >= STORY.storyKayo(STORY.HOPS[i]!).y - 1, 'Kayo berdiri di barisnya');
    assert.equal(STORY.blockPose(i, STORY.FULL + 0.12).visible, false, 'sudah ditelan');
    let last = STORY.blockPose(i, STORY.LANDS[b.land]!);
    for (let t = STORY.LANDS[b.land]!; t < STORY.SUCK; t += FRAME) {
      const now = STORY.blockPose(i, t);
      assert.ok(Math.abs(now.x - last.x) < 45 && Math.abs(now.y - last.y) < 45, `jadwal ${i} meloncat di ${t.toFixed(2)}`);
      last = now;
    }
  });
  assert.equal(STORY.storyKayo(STORY.STORY_LEAP.leap - 0.01).k, 1);
});

test('cerita: sapaan di atas tombol berulang tanpa sambungan, balonnya hanya saat tersenyum', () => {
  for (let t = STORY.LOOP_FROM; t < STORY.LOOP_FROM + STORY.LOOP; t += 0.05) {
    const a = STORY.storyKayo(t);
    const b = STORY.storyKayo(t + STORY.LOOP);
    for (const key of ['x', 'y', 'sx', 'sy', 'angle', 'lookX', 'lookY', 'open', 'ears', 'happy'] as const) {
      assert.ok(near(a[key], b[key], 1e-6), `${key} berbeda di ${t.toFixed(2)}`);
    }
  }
  for (const g of STORY.GREETINGS) {
    assert.ok(g.from > STORY.LOOP_FROM && g.to + 0.2 < STORY.LOOP_FROM + STORY.LOOP);
    for (let t = g.from; t < g.to - 0.2; t += 0.05) assert.equal(STORY.storyKayo(t).happy, 1);
  }
  assert.equal(STORY.storyKayo(STORY.STORY_STILL).happy, 1, 'tampilan hemat gerak: sedang menyapa');
});

test('cerita: zoom kamera kembali ke ukuran asli sebelum kata KAWAL mendarat', () => {
  const [shake, zoom, drop] = STORY.storyCamera(STORY.CAMERA_REST);
  assert.ok(near(shake, 0, 0.01) && near(zoom, 1, 1e-6) && near(drop, 0, 1e-6));
  assert.ok(STORY.CAMERA_REST < STORY.STORY_LEAP.land);
});

test('mata Kayo: melebur jadi huruf K tanpa putus', () => {
  const numbers = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  let prev = numbers(kayoEyes({ ...KAYO_IDLE, open: 0.5 })[0]);
  for (let i = 1; i <= 60; i++) {
    const now = numbers(kayoEyes({ ...KAYO_IDLE, open: 0.5, k: i / 60 })[0]);
    assert.equal(now.length, prev.length);
    assert.ok(now.every((v, j) => Math.abs(v - prev[j]!) < 6));
    prev = now;
  }
  assert.deepEqual(prev, [37, 43.7, 37, 88.3, 45, 66.5, 66.8, 43.2, 46, 65, 67, 88.8]);
});

test('varian: isi data diri dulu, lalu cerita, lalu splash harian', () => {
  assert.equal(splashVariantFor(false, false), 'opening');
  assert.equal(splashVariantFor(true, true), 'story');
  assert.equal(splashVariantFor(true, false), 'launch');
  // Hanya animasi harian yang dilewati saat dibuka dari widget.
  assert.deepEqual(
    [skipsSplash('launch', 'academicplanner:///tasks'), skipsSplash('launch', null), skipsSplash('story', 'academicplanner:///tasks')],
    [true, false, false]
  );
});

test('huruf K: berubah bentuk tanpa putus, berakhir di kotak huruf K kata', () => {
  const numbers = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  const xs = numbers(kPath(1).d).filter((_, i) => i % 2 === 0);
  const ys = numbers(kPath(1).d).filter((_, i) => i % 2 === 1);
  assert.ok(Math.min(...xs) === 0 && near(Math.max(...xs), WORD.kInk.w, 1));
  assert.ok(Math.min(...ys) === 0 && near(Math.max(...ys), WORD.kInk.h, 1));
  let prev = numbers(kPath(0).d);
  for (let i = 1; i <= 100; i++) {
    const now = numbers(kPath(i / 100).d);
    assert.equal(now.length, prev.length);
    assert.ok(now.every((v, j) => Math.abs(v - prev[j]!) < 12), 'tidak ada titik yang meloncat');
    prev = now;
  }
});
