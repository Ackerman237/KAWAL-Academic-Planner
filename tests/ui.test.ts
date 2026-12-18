import test from 'node:test';
import assert from 'node:assert/strict';
import { THEME } from '../src/theme/tokens.ts';

test('ui tokens: verify mechanical shadow offsets match neo-brutalist specs', () => {
  assert.equal(THEME.shadows.card.width, 3);
  assert.equal(THEME.shadows.card.height, 3);
  assert.equal(THEME.shadows.button.width, 4);
  assert.equal(THEME.shadows.button.height, 4);
  assert.equal(THEME.shadows.badge.width, 1);
  assert.equal(THEME.shadows.badge.height, 1);
  assert.equal(THEME.shapes.border.width, 2);
  assert.equal(THEME.shapes.border.color, '#171717');
});

test('ui colors: verify functional status color mapping', () => {
  assert.equal(THEME.colors.primary, '#FFD84D'); // Electric Yellow
  assert.equal(THEME.colors.coral, '#FF705D');   // Coral (urgent/overdue)
  assert.equal(THEME.colors.mint, '#A9D9C3');    // Mint (completed)
  assert.equal(THEME.colors.paper, '#F5F0E6');   // Paper canvas
  assert.equal(THEME.colors.ink, '#171717');     // Ink outline
});

test('ui typography: verify typography scale matches specs', () => {
  assert.equal(THEME.typography.sizes.displayLg.fontSize, 26);
  assert.equal(THEME.typography.sizes.headlineMd.fontSize, 20);
  assert.equal(THEME.typography.sizes.titleSm.fontSize, 15);
  assert.equal(THEME.typography.sizes.bodyMd.fontSize, 13);
  assert.equal(THEME.typography.sizes.labelSm.fontSize, 11);
});
