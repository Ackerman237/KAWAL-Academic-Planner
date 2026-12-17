import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bezierEase,
  seg,
  dotDrop,
  dotTick,
  ringPulse,
  FIRST_TIMINGS,
  LAUNCH_TIMINGS,
  EASE_EXPO,
  splashVariantFor,
  timingsFor,
} from '../src/domain/splashTimeline.ts';

test('bezierEase: ujung 0 dan 1, monoton untuk kurva ease-out', () => {
  assert.equal(bezierEase(0, 0.19, 1, 0.22, 1), 0);
  assert.equal(bezierEase(1, 0.19, 1, 0.22, 1), 1);
  let prev = 0;
  for (let i = 1; i <= 20; i++) {
    const v = bezierEase(i / 20, 0.19, 1, 0.22, 1);
    assert.ok(v >= prev - 1e-9, 'harus naik terus');
    prev = v;
  }
  // ease-out cepat di awal
  assert.ok(bezierEase(0.1, 0.19, 1, 0.22, 1) > 0.4);
});

test('bezierEase: linear mengembalikan p', () => {
  assert.equal(bezierEase(0.37, 0, 0, 1, 1), 0.37);
});

test('seg: sebelum mulai 0, sesudah selesai 1', () => {
  assert.equal(seg(0.5, [1, 2]), 0);
  assert.equal(seg(3.5, [1, 2]), 1);
  assert.equal(seg(2, [1, 2]), 0.5);
  assert.ok(seg(1.5, [1, 1], EASE_EXPO) > 0.5);
});

test('dotDrop: mulai di atas dan transparan, berakhir di posisi 1:1', () => {
  const start = dotDrop(0);
  assert.equal(start[0], -820);
  assert.equal(start[3], 0);
  const end = dotDrop(1);
  assert.deepEqual(end, [0, 1, 1, 1]);
  const hit = dotDrop(0.6);
  assert.equal(hit[0], 0);
  assert.ok(hit[1] > 1 && hit[2] < 1, 'gepeng saat menumbuk');
  for (let i = 0; i <= 100; i++) {
    const v = dotDrop(i / 100);
    assert.ok(v.every(Number.isFinite));
  }
});

test('dotTick dan ringPulse: nilai terbatas dan kembali netral', () => {
  assert.deepEqual(dotTick(0), [1, 1]);
  assert.deepEqual(dotTick(1), [1, 1]);
  const mid = dotTick(0.35);
  assert.ok(mid[0] > 1);
  assert.deepEqual(ringPulse(0, 3), [0, 1]);
  assert.deepEqual(ringPulse(1, 3), [0, 1]);
  const peak = ringPulse(0.15, 3);
  assert.ok(Math.abs(peak[0] - 0.72) < 0.02);
  const end = ringPulse(0.99, 3.1);
  assert.ok(end[0] < 0.05 && end[1] > 2.5);
});

test('garis waktu: total sesuai desain dan balok terakhir terangkat di total', () => {
  for (const tl of [FIRST_TIMINGS, LAUNCH_TIMINGS]) {
    const liftEnd = Math.max(...tl.bandLift.map(([start, dur]) => start + dur));
    assert.ok(Math.abs(liftEnd - tl.total) < 0.05);
    const coverEnd = Math.max(...tl.bandCover.map(([start, dur]) => start + dur));
    assert.ok(coverEnd <= Math.min(...tl.bandLift.map(([start]) => start)) + 0.1);
    assert.ok(tl.settled < tl.bandCover[0]![0]);
    assert.equal(tl.letters.length, 5);
    assert.equal(tl.bandCover.length, 2);
    assert.equal(tl.bandLift.length, 2);
  }
  assert.equal(FIRST_TIMINGS.total, 8.55);
  assert.equal(LAUNCH_TIMINGS.total, 2.95);
});
test('varian: onboarding belum selesai memakai splash pertama kali', () => {
  assert.equal(splashVariantFor(true), 'first');
  assert.equal(splashVariantFor(false), 'launch');
  assert.equal(timingsFor('first'), FIRST_TIMINGS);
  assert.equal(timingsFor('launch'), LAUNCH_TIMINGS);
});
