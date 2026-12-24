import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GREETING_PARTS,
  GREETING_ROTATE_MS,
  pickGreeting,
  saluteKey,
  greetingCount,
  greetingState,
  nextVariant,
  splitHighlight,
  type GreetingCounts,
} from '../src/domain/homeGreeting.ts';
import { resources } from '../src/i18n/index.ts';

const base: GreetingCounts = { hasCourses: true, overdue: 0, dueToday: 0, pending: 0, classesLeft: 0 };

test('keadaan sambutan mengikuti prioritas', () => {
  assert.equal(greetingState({ ...base, hasCourses: false, overdue: 2 }), 'noCourse');
  assert.equal(greetingState({ ...base, overdue: 1, dueToday: 1, pending: 2 }), 'overdue');
  assert.equal(greetingState({ ...base, dueToday: 1, pending: 2 }), 'dueToday');
  assert.equal(greetingState({ ...base, pending: 2, classesLeft: 1 }), 'pending');
  assert.equal(greetingState({ ...base, classesLeft: 1 }), 'classesLeft');
  assert.equal(greetingState(base), 'clear');
  assert.equal(greetingCount('pending', { ...base, pending: 12 }), 12);
});

test('kalimat berikutnya tidak mengulang yang terakhir', () => {
  for (const random of [0, 0.34, 0.5, 0.99]) {
    for (const last of [0, 1, 2]) {
      const next = nextVariant(3, last, random);
      assert.notEqual(next, last);
      assert.ok(next >= 0 && next < 3);
    }
    assert.ok(nextVariant(3, undefined, random) < 3);
  }
});

test('bagian berbintang jadi sorotan', () => {
  assert.deepEqual(splitHighlight('Ayo cicil, *2 tugas*.'), [
    { text: 'Ayo cicil, ', highlight: false },
    { text: '2 tugas', highlight: true },
    { text: '.', highlight: false },
  ]);
});

test('kalimat bertahan 3 menit lalu kedua potongannya berganti', () => {
  const first = pickGreeting('overdue', undefined, 1000, () => 0);
  assert.equal(pickGreeting('overdue', first, 1000 + GREETING_ROTATE_MS - 1, () => 0.9), first);
  const next = pickGreeting('overdue', first, 1000 + GREETING_ROTATE_MS, () => 0);
  assert.notEqual(next.a, first.a);
  assert.notEqual(next.b, first.b);
});

test('lewat tengah malam punya sapaan sendiri', () => {
  assert.deepEqual([0, 3, 4, 11, 15, 18].map(saluteKey), ['late', 'late', 'morning', 'noon', 'afternoon', 'night']);
});

test('tiap gabungan kalimat ada di dua bahasa dan muat tiga baris', () => {
  for (const dict of [resources.id.translation, resources.en.translation] as any[]) {
    for (const [state, total] of Object.entries(GREETING_PARTS)) {
      const hello = dict.home.hello[state];
      for (let a = 0; a < total.a; a++) {
        for (let b = 0; b < total.b; b++) {
          const first = hello[`a${a}_other`];
          assert.ok(first && hello[`a${a}_one`] && hello[`b${b}`], `${state} a${a} b${b}`);
          assert.equal(first.split('*').length, 3, `satu sorotan: ${state} a${a}`);
          const shown = `${first} ${hello[`b${b}`]}`.replace('{{count}}', '12').replaceAll('*', '');
          assert.ok(shown.length <= 56, `${shown.length}: ${shown}`);
        }
      }
    }
  }
});
