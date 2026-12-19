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
import { DAILY, DAILY_LAYOUT } from '../src/domain/splashDaily.ts';
import { STORY } from '../src/domain/splashStory.ts';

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
  const tracks = [...allTracks(DAILY), ...allTracks(STORY), ...[0, 1, 2, 3, 4].map((i) => STORY.wordAt(i))];
  assert.ok(tracks.length > 20);
  for (const keys of tracks) {
    for (let i = 1; i < keys.length; i++) {
      assert.ok(keys[i]!.t >= keys[i - 1]!.t, 'waktu keyframe harus urut');
      assert.equal(keys[i]!.v.length, keys[0]!.v.length);
    }
  }
});

test('buka harian G: awal gelap, akhir KAWAL utuh tanpa titik merah, lingkaran selesai di total', () => {
  assert.equal(sample(0, DAILY.stem)[0], 0);
  assert.equal(sample(0, DAILY.arms)[0], 0);
  assert.equal(sample(0, DAILY.darkHole)[0], 0, 'awal layar gelap penuh');
  assert.deepEqual(sample(0, DAILY.kPlace), [DAILY_LAYOUT.kStage, 1], 'K besar di tengah');
  const s = DAILY.settled;
  assert.equal(sample(s, DAILY.darkHole)[0], 1, 'latar gelap tergusur habis');
  assert.deepEqual(sample(s, DAILY.stem), [1, 0], 'batang K di tempatnya');
  assert.deepEqual(sample(s, DAILY.arms), [1, 1], 'lengan K utuh di tempatnya');
  assert.deepEqual(sample(s, DAILY.dotDrop), [0, 1, 1], 'titik merah sudah mendarat');
  assert.equal(sample(s, DAILY.inkFill)[0], 1, 'K logo sudah hitam');
  assert.equal(sample(s, DAILY.dot)[1], 0, 'titik merah hilang');
  assert.deepEqual(sample(s, DAILY.kPlace), [1, 0], 'K di ukuran dan tempat akhir');
  for (const l of DAILY.letters) assert.deepEqual(sample(s, l), [1, 0, 1, 1], 'huruf tegak tanpa penyet');
  assert.deepEqual(sample(s, DAILY.kOut), [1, 0], 'K belum keluar');
  for (const h of DAILY.holes) assert.equal(sample(s, h)[0], 0, 'penyingkap belum membuka');
  // Titik merah sudah hilang sebelum huruf muncul, supaya tidak menimpa huruf A.
  const dotEnd = DAILY.dot[DAILY.dot.length - 1]!.t;
  assert.ok(dotEnd <= DAILY.letters[0]![0]!.t, 'titik hilang sebelum huruf muncul');
  // Lima titik pertama tiap huruf adalah masuknya; sisanya keluar. Masuk selesai sebelum tampilan akhir.
  const lastLetter = DAILY.letters[DAILY.letters.length - 1]!;
  assert.ok(lastLetter[4]!.t <= DAILY.settled, 'semua huruf selesai masuk sebelum tampilan akhir');
  for (const l of DAILY.letters) assert.ok(l[5]!.t > DAILY.settled, 'huruf keluar sesudah tampilan akhir');
  assert.ok(DAILY.kOut[0]!.t > DAILY.settled, 'K keluar sesudah tampilan akhir');
  // Penyingkap mulai bergiliran; yang terakhir selesai tepat di total dan beranda mulai terlihat saat ia membuka.
  const starts = DAILY.holes.map((h) => h[0]!.t);
  assert.ok(starts[0]! < starts[1]! && starts[1]! < starts[2]!, 'lapisan membuka bergiliran');
  const lastHole = DAILY.holes[DAILY.holes.length - 1]!;
  assert.ok(near(lastHole[lastHole.length - 1]!.t, DAILY.total));
  assert.ok(near(lastHole[0]!.t, DAILY.reveal));
  for (const h of DAILY.holes) assert.ok(near(sample(DAILY.total, h)[0]!, 1), 'semua lubang menutupi layar di akhir');
});

test('cerita E: adegan selesai sebelum akhir, balok menutup sebelum isi disembunyikan', () => {
  const s = STORY.settled;
  for (const c of STORY.captions) assert.equal(sample(s, c)[0], 0);
  for (const c of STORY.cards) assert.equal(sample(s, c)[0], 0);
  for (const b of STORY.blocks) assert.equal(sample(s, b)[0], 0);
  assert.equal(sample(s, STORY.rulerOpacity)[0], 0);
  for (const l of STORY.letters) assert.deepEqual(sample(s, l), [1, 0, 0, 1]);
  for (let i = 0; i < 5; i++) assert.deepEqual(sample(s, STORY.wordAt(i)), [1, 0]);
  assert.deepEqual(sample(s, STORY.dot), [0, 1, 1]);
  assert.deepEqual(sample(s, STORY.base), [1, 0]);
  assert.equal(sample(s, STORY.dark)[0], 0);
  const [first, second] = STORY.bands;
  const coverAt = first![1]!.t;
  assert.ok(STORY.reveal >= coverAt, 'isi disembunyikan setelah balok pertama menutup');
  assert.ok(STORY.reveal < first![2]!.t, 'sebelum balok mulai terangkat');
  assert.ok(near(second![second!.length - 1]!.t, STORY.total));
  assert.deepEqual(sample(STORY.total, second!), [-1.05, -2]);
});

test('varian: onboarding belum selesai memakai cerita pertama kali', () => {
  assert.equal(splashVariantFor(true), 'first');
  assert.equal(splashVariantFor(false), 'launch');
});
