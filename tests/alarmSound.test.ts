import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CUSTOM_SOUND_MAX_BYTES,
  DEFAULT_ALARM_SOUND,
  customSoundErrorKey,
  isCustomSoundSizeOk,
  isSameAlarmSound,
  normalizeAlarmSound,
  soundPreviewAction,
  normalizeCustomSoundPick,
} from '../src/domain/alarmSound.ts';
import { resources } from '../src/i18n/index.ts';
import { getAlarmSoundPreference, setAlarmSoundPreference } from '../src/data/repositories/alarmSoundRepo.ts';

test('alarmSound: default is the phone system alarm', () => {
  assert.deepEqual(DEFAULT_ALARM_SOUND, { source: 'kawal', value: 'dering-santai' });
  assert.deepEqual(normalizeAlarmSound({ source: 'system' }), { source: 'system', value: '' });
});

test('alarmSound: normalize keeps valid choices', () => {
  assert.deepEqual(normalizeAlarmSound({ source: 'kawal', value: 'melodi-kecil' }), { source: 'kawal', value: 'melodi-kecil' });
  assert.deepEqual(normalizeAlarmSound({ source: 'custom', value: 'file:///a.mp3' }), {
    source: 'custom',
    value: 'file:///a.mp3',
  });
  assert.deepEqual(normalizeAlarmSound({ source: 'ringtone', value: 'content://x/1' }), {
    source: 'ringtone',
    value: 'content://x/1',
  });
});

test('alarmSound: normalize falls back to system for invalid data', () => {
  assert.deepEqual(normalizeAlarmSound(null), DEFAULT_ALARM_SOUND);
  assert.deepEqual(normalizeAlarmSound('x'), DEFAULT_ALARM_SOUND);
  assert.deepEqual(normalizeAlarmSound({ source: 'kawal', value: 'bel-kampus' }), { source: 'kawal', value: 'dering-santai' });
  assert.deepEqual(normalizeAlarmSound({ source: 'custom', value: '' }), DEFAULT_ALARM_SOUND);
  assert.deepEqual(normalizeAlarmSound({ source: 'aneh', value: 'x' }), DEFAULT_ALARM_SOUND);
});

test('alarmSound: label is kept for ringtone/custom and dropped elsewhere', () => {
  assert.deepEqual(normalizeAlarmSound({ source: 'ringtone', value: 'content://x/1', label: 'Fresh Start' }), {
    source: 'ringtone',
    value: 'content://x/1',
    label: 'Fresh Start',
  });
  assert.deepEqual(normalizeAlarmSound({ source: 'custom', value: 'file:///a.mp3', label: '' }), {
    source: 'custom',
    value: 'file:///a.mp3',
  });
  assert.deepEqual(normalizeAlarmSound({ source: 'kawal', value: 'melodi-kecil', label: 'x' }), {
    source: 'kawal',
    value: 'melodi-kecil',
  });
});

test('alarmSound: isSameAlarmSound ignores the label', () => {
  assert.equal(
    isSameAlarmSound({ source: 'custom', value: 'a', label: 'X' }, { source: 'custom', value: 'a' }),
    true
  );
  assert.equal(isSameAlarmSound({ source: 'kawal', value: 'melodi-kecil' }, { source: 'kawal', value: 'mars-pagi' }), false);
  assert.equal(isSameAlarmSound(DEFAULT_ALARM_SOUND, { source: 'kawal', value: 'dering-santai' }), true);
});

test('alarmSound: custom size limit', () => {
  assert.equal(isCustomSoundSizeOk(1024), true);
  assert.equal(isCustomSoundSizeOk(CUSTOM_SOUND_MAX_BYTES), true);
  assert.equal(isCustomSoundSizeOk(CUSTOM_SOUND_MAX_BYTES + 1), false);
  assert.equal(isCustomSoundSizeOk(0), false);
  assert.equal(isCustomSoundSizeOk(NaN), false);
});

test('alarmSound: custom pick result is validated', () => {
  assert.deepEqual(normalizeCustomSoundPick({ status: 'ok', uri: 'file:///a.mp3', title: 'A' }), {
    status: 'ok',
    uri: 'file:///a.mp3',
    title: 'A',
  });
  assert.deepEqual(normalizeCustomSoundPick({ status: 'ok', uri: '' }), { status: 'unreadable' });
  assert.deepEqual(normalizeCustomSoundPick({ status: 'ok' }), { status: 'unreadable' });
  assert.deepEqual(normalizeCustomSoundPick({ status: 'too_long', uri: 'x' }), { status: 'too_long' });
  assert.deepEqual(normalizeCustomSoundPick({ status: 'cancelled' }), { status: 'cancelled' });
  assert.deepEqual(normalizeCustomSoundPick({ status: 'aneh' }), { status: 'unreadable' });
  assert.deepEqual(normalizeCustomSoundPick(null), { status: 'cancelled' });
});

test('alarmSound: error keys map to texts that exist in id and en', () => {
  assert.equal(customSoundErrorKey('ok'), null);
  assert.equal(customSoundErrorKey('cancelled'), null);
  for (const status of ['too_large', 'too_long', 'unreadable'] as const) {
    const key = customSoundErrorKey(status);
    assert.ok(key, status);
    const leaf = key!.split('.')[1];
    for (const lang of ['id', 'en'] as const) {
      const n = resources[lang].translation.notif as unknown as Record<string, string>;
      assert.ok(n[leaf], `${lang}.${key}`);
    }
  }
});

test('alarmSoundRepo: stores and retrieves the choice', () => {
  setAlarmSoundPreference({ source: 'kawal', value: 'mars-pagi' });
  assert.deepEqual(getAlarmSoundPreference(), { source: 'kawal', value: 'mars-pagi' });
  setAlarmSoundPreference({ source: 'kawal', value: 'bukan-id' } as never);
  assert.deepEqual(getAlarmSoundPreference(), { source: 'kawal', value: 'dering-santai' });
  setAlarmSoundPreference(DEFAULT_ALARM_SOUND);
});

test('alarmSound: tombol putar menjeda, melanjutkan, atau memutar nada lain', () => {
  const santai = { source: 'kawal', value: 'dering-santai' } as const;
  const mars = { source: 'kawal', value: 'mars-pagi' } as const;
  assert.equal(soundPreviewAction(null, santai), 'play');
  assert.equal(soundPreviewAction({ choice: santai, paused: false }, santai), 'pause');
  assert.equal(soundPreviewAction({ choice: santai, paused: true }, santai), 'resume');
  assert.equal(soundPreviewAction({ choice: santai, paused: true }, mars), 'play');
});
