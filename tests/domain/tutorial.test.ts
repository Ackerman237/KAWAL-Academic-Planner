import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TUTORIAL_STEPS, getTutorialHole } from '../../src/domain/tutorial.ts';
import { tutorialRepo } from '../../src/data/repositories/tutorialRepo.ts';
import { resources } from '../../src/i18n/index.ts';

test('tutorial: urutan langkah mencakup semua tab, tombol tambah, dan menunya', () => {
  assert.deepEqual(
    TUTORIAL_STEPS.map((s) => s.id),
    ['home', 'header', 'agenda', 'add', 'menu', 'tasks', 'courses']
  );
});

test('tutorial: langkah tekan-elemen punya lubang dan pemicu, langkah info tidak', () => {
  for (const s of TUTORIAL_STEPS) {
    if (s.advance.type === 'button') {
      assert.equal(s.hole, undefined, `${s.id} info tidak boleh punya lubang`);
    } else {
      assert.ok(s.hole, `${s.id} harus punya lubang`);
    }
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

test('getTutorialHole: tab = kolom ke-n dari 5, tombol + di tengah', () => {
  const W = 400;
  const H = 800;
  const agenda = getTutorialHole('tab-agenda', W, H, 64, 48, 68);
  assert.deepEqual(agenda, { x: 80, y: 736, width: 80, height: 64 });
  const tasks = getTutorialHole('tab-tasks', W, H, 64, 48, 68);
  assert.equal(tasks.x, 240);
  const courses = getTutorialHole('tab-courses', W, H, 64, 48, 68);
  assert.equal(courses.x + courses.width, W);
  const fab = getTutorialHole('fab', W, H, 64, 48, 68);
  assert.equal(fab.x + fab.width / 2, W / 2);
  assert.equal(fab.y + fab.height / 2, H - 48);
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
