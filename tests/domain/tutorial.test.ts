import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TUTORIAL_STEPS, getTargetGeometry, isTapStep } from '../../src/domain/tutorial.ts';
import {
  measureTutorialTarget,
  registerTutorialTarget,
  type MeasurableTarget,
} from '../../src/features/tutorial/tutorialTargets.ts';
import { FAB } from '../../src/theme/tokens.ts';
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
  }
  assert.deepEqual(
    TUTORIAL_STEPS.filter((s) => s.screen).map((s) => s.screen),
    ['/(tabs)', '/(tabs)/calendar', '/(tabs)/tasks', '/(tabs)/courses']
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

test('getTargetGeometry: tombol + = lingkaran tepat di pusatnya', () => {
  const { hole, highlight: ring } = getTargetGeometry('fab', { x: 500, y: 2200, width: 100, height: 100 });
  assert.equal(ring.width, ring.height);
  assert.equal(ring.radius, ring.width / 2);
  // pusat bergeser setengah bayangan keras (kanan-bawah) agar membungkus tombol + bayangannya
  assert.equal(ring.x + ring.width / 2, 550 + FAB.shadowOffset / 2);
  assert.equal(ring.y + ring.height / 2, 2250 + FAB.shadowOffset / 2);
  assert.deepEqual(hole, { x: ring.x, y: ring.y, width: ring.width, height: ring.height });
});

test('getTargetGeometry: tab = sorot lebih sempit dari kolom tapi membungkus tinggi tombol', () => {
  const raw = { x: 216, y: 2230, width: 216, height: 98 };
  const { hole, highlight: ring } = getTargetGeometry('tab-agenda', raw);
  assert.deepEqual(hole, raw);
  assert.ok(ring.x > raw.x && ring.x + ring.width < raw.x + raw.width);
  assert.ok(ring.y <= raw.y && ring.y + ring.height >= raw.y + raw.height);
  assert.equal(ring.x + ring.width / 2, raw.x + raw.width / 2);
});

test('getTargetGeometry: bentuk beragam per elemen', () => {
  const raw = { x: 100, y: 100, width: 200, height: 60 };
  for (const id of ['fab', 'tab-tasks'] as const) {
    const { highlight } = getTargetGeometry(id, raw);
    assert.equal(highlight.radius, Math.min(highlight.width, highlight.height) / 2, id);
  }
  const header = getTargetGeometry('home-actions', raw).highlight;
  assert.ok(header.radius > 0 && header.radius < 20, 'header: agak kotak, sudut kecil');
  assert.ok(getTargetGeometry('add-menu', raw).highlight.radius >= 16);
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
