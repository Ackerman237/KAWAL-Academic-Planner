import test from 'node:test';
import assert from 'node:assert/strict';
import { NOT_PETTED, PETTING, countTap, fadeJoy, joyLeftMs, rub, type Petting } from '../src/domain/kayoPetting.ts';

test('Miring mengikuti jari dan ada batasnya', () => {
  assert.ok(rub(NOT_PETTED, 10, 0).lean > 0);
  assert.ok(rub(NOT_PETTED, -10, 0).lean < 0);
  assert.equal(rub(NOT_PETTED, 900, 0).lean, PETTING.leanMax);
  assert.equal(rub(NOT_PETTED, -900, 0).lean, -PETTING.leanMax);
});

test('Hati keluar kalau elusannya diteruskan, bukan dari satu geseran pendek', () => {
  let p: Petting = NOT_PETTED;
  let hearts = 0;
  let first = 0;
  for (let i = 1; i <= 60; i++) {
    const next = rub(p, i % 2 ? 12 : -12, 0.016);
    if (next.heart && !first) first = i;
    hearts += Number(next.heart);
    p = next;
  }
  assert.ok(first * 12 > PETTING.heartAt, `hati pertama di geseran ${first}`);
  assert.ok(hearts >= 3 && hearts <= 8, `${hearts} hati`);
  assert.equal(rub(NOT_PETTED, 40, 0).heart, false);
});

test('Senangnya luntur dan tidak pernah minus', () => {
  assert.equal(fadeJoy(100, 1), 40);
  assert.equal(fadeJoy(10, 5), 0);
  assert.equal(joyLeftMs(PETTING.joyAt), 0);
  assert.equal(joyLeftMs(PETTING.joyAt + 60), 1000);
});

test('Pusing hanya dari ketukan cepat yang beruntun', () => {
  const run = (gap: number) => {
    let taps: number[] = [];
    let dizzy = false;
    for (let i = 0; i < 4; i++) ({ taps, dizzy } = countTap(taps, 1000 + i * gap));
    return { taps, dizzy };
  };
  assert.deepEqual(run(200), { taps: [], dizzy: true });
  assert.equal(run(700).dizzy, false);
});
