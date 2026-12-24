import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GREETING_VARIANTS,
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

test('tiap keadaan punya semua kalimat di dua bahasa', () => {
  for (const dict of [resources.id.translation, resources.en.translation] as any[]) {
    for (const [state, total] of Object.entries(GREETING_VARIANTS)) {
      for (let i = 0; i < total; i++) {
        const text = dict.home.hello[state][`v${i}_other`];
        assert.ok(text, `${state} v${i}`);
        assert.equal(text.split('*').length % 2, 1, `bintang berpasangan: ${state} v${i}`);
      }
    }
  }
});
