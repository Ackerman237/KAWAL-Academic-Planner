import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SOUND_PACK, SOUND_PACK_IDS, isSoundPackId } from '../src/domain/sound.ts';
import { getSoundPackPreference, setSoundPackPreference } from '../src/data/repositories/soundRepo.ts';
import { playSound, playSoundFromPack } from '../src/features/sound/soundEngine.ts';
import { resources } from '../src/i18n/index.ts';

test('sound: default pack is digital and ids are validated', () => {
  assert.equal(DEFAULT_SOUND_PACK, 'digital');
  assert.deepEqual(SOUND_PACK_IDS, ['marimba', 'digital', 'kaca', 'main', 'soft', 'bubble', 'off']);
  assert.equal(isSoundPackId('kaca'), true);
  assert.equal(isSoundPackId('nope'), false);
});

test('soundRepo: stores and retrieves the chosen pack, falls back to default', () => {
  setSoundPackPreference('soft');
  assert.equal(getSoundPackPreference(), 'soft');
  setSoundPackPreference('off');
  assert.equal(getSoundPackPreference(), 'off');
  setSoundPackPreference(DEFAULT_SOUND_PACK);
});

test('soundEngine: never throws when the audio module is unavailable', () => {
  assert.doesNotThrow(() => {
    playSound('tap');
    playSoundFromPack('kaca', 'done');
    playSoundFromPack('off', 'warn');
  });
});

test('sound: every pack has labels in id and en', () => {
  for (const id of SOUND_PACK_IDS) {
    for (const lang of ['id', 'en'] as const) {
      const s = resources[lang].translation.sound as Record<string, string>;
      assert.ok(s[id], `${lang}.sound.${id}`);
      assert.ok(s[`${id}Sub`], `${lang}.sound.${id}Sub`);
    }
  }
});
