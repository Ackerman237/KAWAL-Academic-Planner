import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CUSTOM_SOUND_MAX_BYTES,
  DEFAULT_ALARM_SOUND,
  isCustomSoundSizeOk,
  normalizeAlarmSound,
} from '../src/domain/alarmSound.ts';
import { getAlarmSoundPreference, setAlarmSoundPreference } from '../src/data/repositories/alarmSoundRepo.ts';

test('alarmSound: default is the phone system alarm', () => {
  assert.deepEqual(DEFAULT_ALARM_SOUND, { source: 'system', value: '' });
});

test('alarmSound: normalize keeps valid choices', () => {
  assert.deepEqual(normalizeAlarmSound({ source: 'kawal', value: 'kentongan' }), { source: 'kawal', value: 'kentongan' });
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
  assert.deepEqual(normalizeAlarmSound({ source: 'kawal', value: 'tidak-ada' }), DEFAULT_ALARM_SOUND);
  assert.deepEqual(normalizeAlarmSound({ source: 'custom', value: '' }), DEFAULT_ALARM_SOUND);
  assert.deepEqual(normalizeAlarmSound({ source: 'aneh', value: 'x' }), DEFAULT_ALARM_SOUND);
});

test('alarmSound: custom size limit', () => {
  assert.equal(isCustomSoundSizeOk(1024), true);
  assert.equal(isCustomSoundSizeOk(CUSTOM_SOUND_MAX_BYTES), true);
  assert.equal(isCustomSoundSizeOk(CUSTOM_SOUND_MAX_BYTES + 1), false);
  assert.equal(isCustomSoundSizeOk(0), false);
  assert.equal(isCustomSoundSizeOk(NaN), false);
});

test('alarmSoundRepo: stores and retrieves the choice', () => {
  setAlarmSoundPreference({ source: 'kawal', value: 'gong-tegas' });
  assert.deepEqual(getAlarmSoundPreference(), { source: 'kawal', value: 'gong-tegas' });
  setAlarmSoundPreference({ source: 'kawal', value: 'bukan-id' } as never);
  assert.deepEqual(getAlarmSoundPreference(), DEFAULT_ALARM_SOUND);
  setAlarmSoundPreference(DEFAULT_ALARM_SOUND);
});
