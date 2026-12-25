import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TOUR_STEPS,
  placeCard,
  scrimPath,
  spotlightHole,
  tourTextKey,
  tourView,
} from '../../src/domain/tutorial.ts';
import {
  measureTutorialTarget,
  registerTutorialTarget,
  type MeasurableTarget,
} from '../../src/features/tutorial/tutorialTargets.ts';
import { tutorialRepo } from '../../src/data/repositories/tutorialRepo.ts';
import { resources } from '../../src/i18n/index.ts';

const EMPTY = { hasCourses: false, menuOpen: false };
const FILLED = { hasCourses: true, menuOpen: false };
const FILLED_MENU = { hasCourses: true, menuOpen: true };
const sizes = { pad: 6, fabPad: 8, tab: 64, cardRadius: 28 };

test('tur: pengguna baru diajak menambah mata kuliah, yang mengulang tur cukup melihat', () => {
  assert.equal(TOUR_STEPS.length, 6);
  const fresh = tourView('courses', EMPTY);
  assert.equal(fresh.tap, true);
  assert.equal(fresh.path, '/courses');
  const filled = tourView('courses', FILLED);
  assert.equal(filled.tap, undefined);
  assert.deepEqual(filled.targets, ['tab-courses']);
});

test('tur: menu tambah dibuka tur kalau masih terkunci, oleh pengguna kalau sudah ada mata kuliah', () => {
  assert.equal(tourView('add', EMPTY).opensMenu, true);
  assert.deepEqual(tourView('add', FILLED).targets, ['fab']);
  assert.equal(tourView('add', FILLED).touchable, true);
  assert.deepEqual(tourView('add', FILLED_MENU).targets, ['add-menu']);
});

test('tur: teks tiap sasaran ada di dua bahasa dan cukup pendek', () => {
  for (const state of [EMPTY, FILLED, FILLED_MENU]) {
    for (const id of TOUR_STEPS) {
      for (const target of tourView(id, state).targets) {
        const key = tourTextKey(target, state.hasCourses);
        for (const lang of ['id', 'en'] as const) {
          const steps: Record<string, { title: string; body: string }> = resources[lang].translation.tutorial.steps;
          assert.ok(steps[key]?.title, `${lang}: ${key}`);
          assert.ok(steps[key].body.length <= 110, `${lang}: ${key} terlalu panjang`);
        }
      }
    }
  }
});

test('sorotan: lingkaran untuk tombol, kapsul untuk tab terpilih, membulat untuk kartu', () => {
  const fab = spotlightHole('fab', { x: 300, y: 700, width: 64, height: 64 }, sizes);
  assert.deepEqual(fab, { x: 292, y: 692, width: 80, height: 80, radius: 40 });
  const tab = spotlightHole('tab-courses', { x: 100, y: 700, width: 40, height: 40 }, sizes);
  assert.deepEqual(tab, { x: 88, y: 688, width: 64, height: 64, radius: 32 });
  assert.equal(spotlightHole('tab-home', { x: 100, y: 700, width: 90, height: 40 }, sizes).width, 102);
  const button = spotlightHole('courses-add', { x: 98, y: 400, width: 194, height: 50 }, sizes);
  assert.equal(button.radius, button.height / 2);
  assert.equal(spotlightHole('calendar-month', { x: 20, y: 180, width: 350, height: 260 }, sizes).radius, 34);
});

test('kartu tur: di bawah kalau muat, di atas kalau tidak, dan selalu utuh di layar', () => {
  const base = {
    card: { width: 330, height: 226 },
    screen: { width: 390, height: 844 },
    insets: { top: 40, bottom: 40 },
    gap: 26,
    margin: 16,
    tailInset: 28,
  };
  const below = placeCard({ ...base, hole: { x: 14, y: 174, width: 362, height: 217 } });
  assert.equal(below.side, 'below');
  assert.equal(below.top, 417);
  const above = placeCard({ ...base, hole: { x: 298, y: 748, width: 80, height: 80 } });
  assert.deepEqual(above, { side: 'above', top: 496, left: 44, tail: 294 });
  const tall = placeCard({ ...base, hole: { x: 0, y: 60, width: 390, height: 720 } });
  assert.ok(tall.top >= 40 && tall.top + 226 <= 804);
});

test('tirai: tanpa sasaran menutup penuh, dengan sasaran punya satu lubang', () => {
  assert.equal(scrimPath(10, 20), 'M0 0H10V20H0Z');
  const path = scrimPath(390, 844, { x: 10, y: 20, width: 60, height: 60, radius: 30 });
  assert.equal(path.split('M').length - 1, 2);
  assert.equal(path.split('a30 30').length - 1, 4);
});

function fakeNode(x: number, y: number, w: number, h: number): MeasurableTarget {
  return { measureInWindow: (cb) => cb(x, y, w, h) };
}

test('measureTutorialTarget: posisi dihitung dari ukuran asli, relatif terhadap induk overlay', async () => {
  const unregister = registerTutorialTarget('tab-agenda', { current: fakeNode(216, 2215, 216, 125) });
  const rect = await measureTutorialTarget('tab-agenda', fakeNode(0, 24, 1080, 2300));
  assert.deepEqual(rect, { x: 216, y: 2191, width: 216, height: 125 });
  unregister();
  assert.equal(await measureTutorialTarget('tab-agenda', fakeNode(0, 0, 10, 10)), null);
});

test('tutorialRepo: tur, tips, dan misi disimpan terpisah', () => {
  tutorialRepo.setTutorialSeen();
  tutorialRepo.markTipSeen('backup');
  tutorialRepo.closeMission();
  tutorialRepo.resetTips();
  assert.equal(tutorialRepo.hasSeenTip('backup'), false);
  assert.equal(tutorialRepo.hasSeenTutorial(), true);
  tutorialRepo.resetTutorial();
  assert.equal(tutorialRepo.hasSeenTutorial(), false);
  assert.equal(tutorialRepo.isMissionClosed(), true);
});
