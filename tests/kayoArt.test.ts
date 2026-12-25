import test from 'node:test';
import assert from 'node:assert/strict';
import { kayoSvg, type KayoItem, type KayoMood } from '../src/theme/kayoArt.ts';

const MOODS: KayoMood[] = ['calm', 'happy', 'eager', 'thinking', 'surprised', 'sleepy'];
const ITEMS: KayoItem[] = [
  'none', 'cap', 'toga', 'books', 'pencil', 'school', 'calendar', 'camera', 'bell', 'flag', 'box',
  'magnifier', 'cup', 'home', 'plus', 'check', 'photo', 'alert',
];

test('Gambar Kayo utuh untuk semua ekspresi dan benda', () => {
  for (const mood of MOODS) {
    for (const item of ITEMS) {
      const svg = kayoSvg({ mood, item, lookX: 0.7, lookY: -0.4, tilt: -4 });
      assert.doesNotMatch(svg, /undefined|NaN|\[object/, `${mood} ${item}`);
      assert.equal(svg.split('<g').length, svg.split('</g>').length, `${mood} ${item}`);
    }
  }
});

test('Topi menutup gantungan kanan saja', () => {
  const loops = (item: KayoItem) => kayoSvg({ item }).split('stroke-width="3.75"').length - 1;
  assert.equal(loops('none'), 2);
  assert.equal(loops('cap'), 1);
  assert.equal(loops('toga'), 1);
});
