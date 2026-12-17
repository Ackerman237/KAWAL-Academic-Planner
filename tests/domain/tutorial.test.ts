import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TUTORIAL_STEPS, isTapStep } from '../../src/domain/tutorial.ts';
import {
  inflateRect,
  measureTutorialTarget,
  registerTutorialTarget,
  type MeasurableTarget,
} from '../../src/features/tutorial/tutorialTargets.ts';
import { tutorialRepo } from '../../src/data/repositories/tutorialRepo.ts';
import { resources } from '../../src/i18n/index.ts';

test('tutorial: urutan langkah mencakup semua tab, tombol tambah, dan menunya', () => {
  assert.deepEqual(
    TUTORIAL_STEPS.map((s) => s.id),
    ['home', 'header', 'agenda', 'add', 'menu', 'tasks', 'courses']
  );
});

test('tutorial: langkah tekan-elemen wajib punya sasaran terukur dan pemicu', () => {
  for (const s of TUTORIAL_STEPS) {
    if (isTapStep(s)) assert.ok(s.target, `${s.id} harus punya sasaran`);
    if (s.arrowX !== null) assert.ok(s.arrowX >= 0 && s.arrowX <= 1);
  }
  assert.deepEqual(
    TUTORIAL_STEPS.filter((s) => s.advance.type === 'route').map((s) => s.advance),
    [
      { type: 'route', match: '/calendar' },
      { type: 'route', match: '/tasks' },
      { type: 'route', match: '/courses' },
    ]
  );
  assert.deepEqual(TUTORIAL_STEPS.find((s) => s.id === 'add')?.advance, { type: 'menuOpen' });
});

function fakeNode(x: number, y: number, w: number, h: number): MeasurableTarget {
  return { measureInWindow: (cb) => cb(x, y, w, h) };
}

test('measureTutorialTarget: posisi dihitung dari ukuran asli, relatif terhadap induk overlay', async () => {
  // Induk overlay di (0, 24) pada layar; elemen di (216, 2215) -> relatif (216, 2191).
  const unregister = registerTutorialTarget('tab-agenda', { current: fakeNode(216, 2215, 216, 125) });
  const rect = await measureTutorialTarget('tab-agenda', fakeNode(0, 24, 1080, 2300));
  assert.deepEqual(rect, { x: 216, y: 2191, width: 216, height: 125 });
  unregister();
  assert.equal(await measureTutorialTarget('tab-agenda', fakeNode(0, 0, 10, 10)), null);
});

test('measureTutorialTarget: elemen tak terukur (ukuran 0) tidak dipakai', async () => {
  const unregister = registerTutorialTarget('fab', { current: fakeNode(0, 0, 0, 0) });
  assert.equal(await measureTutorialTarget('fab', fakeNode(0, 0, 100, 100)), null);
  unregister();
});

test('inflateRect: melebarkan ke semua sisi', () => {
  assert.deepEqual(inflateRect({ x: 10, y: 20, width: 30, height: 40 }, 6), {
    x: 4,
    y: 14,
    width: 42,
    height: 52,
  });
});

test('tutorial: teks singkat tersedia di id dan en untuk setiap langkah', () => {
  for (const lang of ['id', 'en'] as const) {
    const tr = resources[lang].translation.tutorial as unknown as Record<
      string,
      { title: string; body: string }
    >;
    for (const s of TUTORIAL_STEPS) {
      const entry = tr[s.id];
      assert.ok(entry?.title && entry?.body, `${lang}.${s.id} kosong`);
      assert.ok(entry.body.length <= 80, `${lang}.${s.id} terlalu panjang`);
    }
    const locked = (tr.menu as unknown as { bodyLocked: string }).bodyLocked;
    assert.ok(locked && locked.length <= 80);
  }
});

test('tutorialRepo: status sekali-lihat tersimpan dan bisa direset', () => {
  tutorialRepo.resetTutorial();
  assert.equal(tutorialRepo.hasSeenTutorial(), false);
  tutorialRepo.setTutorialSeen();
  assert.equal(tutorialRepo.hasSeenTutorial(), true);
  tutorialRepo.resetTutorial();
  assert.equal(tutorialRepo.hasSeenTutorial(), false);
});
