import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TUTORIAL_STEPS } from '../../src/domain/tutorial.ts';
import { tutorialRepo } from '../../src/data/repositories/tutorialRepo.ts';
import { resources } from '../../src/i18n/index.ts';

test('tutorial: mencakup semua tab utama dan tombol tambah', () => {
  const ids = TUTORIAL_STEPS.map((s) => s.id);
  assert.deepEqual(ids, ['home', 'header', 'agenda', 'add', 'tasks', 'courses']);
  const routes = new Set(TUTORIAL_STEPS.map((s) => s.route).filter(Boolean));
  for (const r of ['/(tabs)', '/(tabs)/calendar', '/(tabs)/tasks', '/(tabs)/courses']) {
    assert.ok(routes.has(r as never), `rute ${r} tidak dicakup`);
  }
});

test('tutorial: posisi panah valid dan hanya tombol tambah yang disorot', () => {
  for (const s of TUTORIAL_STEPS) {
    assert.ok(s.arrowX >= 0 && s.arrowX <= 1);
  }
  assert.deepEqual(
    TUTORIAL_STEPS.filter((s) => s.highlightFab).map((s) => s.id),
    ['add']
  );
});

test('tutorial: teks singkat tersedia di id dan en untuk setiap langkah', () => {
  for (const lang of ['id', 'en'] as const) {
    const tr = resources[lang].translation.tutorial as Record<string, { title: string; body: string }>;
    for (const s of TUTORIAL_STEPS) {
      const entry = tr[s.id];
      assert.ok(entry?.title && entry?.body, `${lang}.${s.id} kosong`);
      assert.ok(entry.body.length <= 80, `${lang}.${s.id} terlalu panjang`);
    }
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
