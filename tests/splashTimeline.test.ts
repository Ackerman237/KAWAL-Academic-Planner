import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bezierEase,
  seg,
  sample,
  track,
  points,
  EASE_LINEAR,
  splashVariantFor,
  type Key,
} from '../src/domain/splashTimeline.ts';
import { DAILY } from '../src/domain/splashDaily.ts';
import * as STORY from '../src/domain/splashStory.ts';
import { scissorsPose } from '../src/domain/splashTools.ts';
import { K_DONE, kPath } from '../src/domain/kMorph.ts';
import { WORD } from '../src/domain/logoMark.ts';
import { polylinePath, samplePath } from '../src/domain/pathMorph.ts';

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
  const tracks = [...allTracks(DAILY), ...allTracks({ ...STORY })];
  assert.ok(tracks.length > 20);
  for (const keys of tracks) {
    for (let i = 1; i < keys.length; i++) {
      assert.ok(keys[i]!.t >= keys[i - 1]!.t, 'waktu keyframe harus urut');
      assert.equal(keys[i]!.v.length, keys[0]!.v.length);
    }
  }
});

test('buka harian: kartu mulai di luar layar, mengendap utuh, lalu berakhir sebagai kata KAWAL', () => {
  assert.ok(sample(0, DAILY.card)[0]! <= -600, 'kartu mulai di atas layar');
  assert.deepEqual(sample(1.1, DAILY.card), [0, 1, 1, 0], 'kartu diam, tegak, di lantai');
  assert.deepEqual(sample(1.1, DAILY.place), [0], 'K masih di tengah kartu');
  const s = DAILY.settled;
  assert.deepEqual(sample(s, DAILY.swallow), [0], 'kartu dan gantungannya habis bersama');
  assert.deepEqual(sample(s, DAILY.place), [1], 'K di tempatnya dalam kata');
  for (const l of DAILY.letters) assert.deepEqual(sample(s, l), [1, 0, 1, 1], 'huruf tegak tanpa penyet');
  assert.deepEqual(sample(s, DAILY.lift), [0], 'halaman belum terangkat');
  assert.deepEqual(sample(s, DAILY.wordOut), [1, 1, 0]);
  assert.equal(sample(DAILY.total, DAILY.lift)[0], 1, 'halaman hijau habis terangkat di akhir');
  assert.equal(sample(DAILY.total, DAILY.wordOut)[0], 0);
  assert.ok(near(DAILY.lift[0]!.t, DAILY.reveal));
  assert.ok(DAILY.lift[DAILY.lift.length - 1]!.t <= DAILY.total);
});

test('garis: diambil ulang dengan jarak sama, dan bisa digambar sebagian', () => {
  const pts = samplePath('M 0 0 L 10 0', 3, 5, 7, 2);
  assert.deepEqual(pts, [5, 7, 15, 7, 25, 7]);
  assert.equal(polylinePath(pts), 'M5.0 7.0L15.0 7.0L25.0 7.0');
  assert.equal(polylinePath(pts, 0), '');
});

test('cerita pertama: benang lurus di "atur rencana", barang tergantung, berakhir jadi logo', () => {
  assert.equal(STORY.sceneAt(0), 0);
  assert.equal(STORY.sceneAt(STORY.SCENE_STARTS[3]), 3);
  assert.equal(STORY.sceneAt(STORY.STORY_END), STORY.SCENE_STARTS.length - 1);

  const plan = STORY.ropeAt(STORY.SCENE_STARTS[6] - 0.01);
  assert.ok(plan.filter((_, i) => i % 2 === 1).every((y) => Math.abs(y - STORY.LINE_Y) < 3), 'benang lurus');

  // Tiap tali yang putus dipotong gunting: barangnya utuh sebelum, jatuh sesudah.
  for (const cut of STORY.CUTS) {
    const before = STORY.tagPose(cut.tag, cut.at - 0.01);
    assert.equal(before.opacity, 1);
    assert.ok(STORY.tagPose(cut.tag, cut.at + 1.1).y > before.y + 250);
    assert.equal(STORY.tagPose(cut.tag, cut.at + 2.6).opacity, 0, 'sudah keluar layar');
    const blade = scissorsPose(cut.at);
    assert.equal(blade.opacity, 1);
    assert.ok(blade.open < 0.05, 'gunting mengatup tepat saat memotong');
    const reach = Math.abs(blade.x - STORY.TAG_X[cut.tag]);
    assert.ok(reach > 40 && reach < 72, 'tali ada di antara bilah');
  }

  // Benang tidak naik ke teks waktu jadi kusut.
  for (let at = STORY.SCENE_STARTS[1]; at < STORY.SCENE_STARTS[6]; at += 0.2) {
    const ys = STORY.ropeAt(at).filter((_, i) => i % 2 === 1);
    assert.ok(Math.min(...ys) > STORY.ROPE_BAND.top && Math.max(...ys) < STORY.ROPE_BAND.top + STORY.ROPE_BAND.height);
  }
  const end = STORY.STORY_END;
  for (let i = 0; i < STORY.TAG_KINDS.length; i++) assert.equal(STORY.tagPose(i, end).opacity, 0);
  assert.equal(sample(end, STORY.ROPE_DRAW)[1], 0, 'benang sudah jadi logo');
  for (const c of STORY.CAPTIONS) assert.equal(sample(end, c)[0], 0);
  const daily = STORY.wordTime(end);
  assert.deepEqual(sample(daily, DAILY.swallow), [0]);
  for (const l of DAILY.letters) assert.deepEqual(sample(daily, l), [1, 0, 1, 1]);
  assert.deepEqual(sample(end, STORY.BUTTON_IN), [1, 0]);
});

test('cerita pertama: bingkai benang pas dengan kartu logo, centang jadi K', () => {
  const ring = STORY.ropeAt(STORY.SCENE_STARTS[7]);
  const xs = ring.filter((_, i) => i % 2 === 0);
  const ys = ring.filter((_, i) => i % 2 === 1);
  assert.ok(Math.abs(Math.min(...xs) - 125) < 2 && Math.abs(Math.max(...xs) - 265) < 2);
  assert.ok(Math.abs(Math.min(...ys) - 310) < 2 && Math.abs(Math.max(...ys) - 450) < 2);
  assert.deepEqual(sample(STORY.SCENE_STARTS[8] - 0.1, STORY.CHECK_DRAW), [1, 1]);
  assert.equal(STORY.storyK(STORY.SCENE_STARTS[8]).logo, 0);
  assert.deepEqual(STORY.storyK(STORY.STORY_END), K_DONE);
});

test('hentakan benang: mulai 0, sempat lewat, lalu tepat 1', () => {
  assert.equal(STORY.springOut(0), 0);
  assert.equal(STORY.springOut(1), 1);
  assert.ok(STORY.springOut(0.4) > 1);
});
test('varian: onboarding belum selesai memakai cerita pertama kali', () => {
  assert.equal(splashVariantFor(true), 'first');
  assert.equal(splashVariantFor(false), 'launch');
});

test('huruf K: berubah bentuk tanpa putus, berakhir di kotak huruf K kata', () => {
  const numbers = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  const xs = numbers(kPath(K_DONE).d).filter((_, i) => i % 2 === 0);
  const ys = numbers(kPath(K_DONE).d).filter((_, i) => i % 2 === 1);
  assert.ok(Math.min(...xs) === 0 && near(Math.max(...xs), WORD.kInk.w, 1));
  assert.ok(Math.min(...ys) === 0 && near(Math.max(...ys), WORD.kInk.h, 1));
  assert.equal(kPath({ short: 0, long: 0, logo: 0, word: 0 }).d, 'M0 0');
  let prev = numbers(kPath({ short: 1, long: 1, logo: 0.01, word: 0 }).d);
  for (let i = 2; i <= 100; i++) {
    const now = numbers(kPath({ short: 1, long: 1, logo: i / 100, word: 0 }).d);
    assert.equal(now.length, prev.length);
    assert.ok(now.every((v, j) => Math.abs(v - prev[j]!) < 12), 'tidak ada titik yang meloncat');
    prev = now;
  }
});
