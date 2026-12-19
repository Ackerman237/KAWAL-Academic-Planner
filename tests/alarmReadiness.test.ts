import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildReadinessItems, isAlarmReady } from '../src/domain/alarmReadiness.ts';
import {
  DEV_MODE_TAPS,
  DEV_MODE_TAP_GAP_MS,
  INITIAL_VERSION_TAP,
  registerVersionTap,
  type VersionTapState,
} from '../src/domain/developerMode.ts';
import { enableDeveloperMode, isDeveloperModeEnabled } from '../src/data/repositories/developerModeRepo.ts';
import { appStorage } from '../src/data/storage/appStorage.ts';
import { resources } from '../src/i18n/index.ts';

test('alarmReadiness: ready only when every requirement is met', () => {
  const ok = buildReadinessItems({ notificationsGranted: true, fullScreenAllowed: true });
  assert.deepEqual(ok.map((i) => i.id), ['notifications', 'fullScreen']);
  assert.equal(isAlarmReady(ok), true);
  assert.equal(isAlarmReady(buildReadinessItems({ notificationsGranted: false, fullScreenAllowed: true })), false);
  assert.equal(isAlarmReady(buildReadinessItems({ notificationsGranted: true, fullScreenAllowed: false })), false);
});

test('developerMode: seven quick taps unlock, hint shows from the 4th tap', () => {
  let state: VersionTapState = INITIAL_VERSION_TAP;
  let now = 1000;
  for (let i = 1; i < DEV_MODE_TAPS; i++) {
    const r = registerVersionTap(state, now);
    assert.equal(r.unlocked, false);
    assert.equal(r.hintRemaining, i >= 4 ? DEV_MODE_TAPS - i : null);
    state = r;
    now += 300;
  }
  assert.equal(registerVersionTap(state, now).unlocked, true);
});

test('developerMode: a long pause restarts the count', () => {
  let state: VersionTapState = INITIAL_VERSION_TAP;
  for (let i = 0; i < 5; i++) state = registerVersionTap(state, 1000 + i * 100);
  const after = registerVersionTap(state, 1000 + 400 + DEV_MODE_TAP_GAP_MS + 1);
  assert.equal(after.count, 1);
  assert.equal(after.unlocked, false);
});

test('developerModeRepo: off by default, on after enabling', () => {
  appStorage.delete('developer_mode_v1');
  assert.equal(isDeveloperModeEnabled(), false);
  enableDeveloperMode();
  assert.equal(isDeveloperModeEnabled(), true);
  appStorage.delete('developer_mode_v1');
});

test('alarmReadiness: labels exist in id and en', () => {
  for (const lang of ['id', 'en'] as const) {
    const n = resources[lang].translation.notif as unknown as Record<string, any>;
    for (const id of ['notifications', 'fullScreen']) {
      assert.ok(n.ready[id].label, `${lang}.notif.ready.${id}.label`);
      assert.ok(n.ready[id].hint, `${lang}.notif.ready.${id}.hint`);
    }
    for (const k of ['readyTitle', 'readyDesc', 'readyAllOk', 'readyOn', 'readyOff', 'readyFix', 'devTestTitle']) {
      assert.ok(n[k], `${lang}.notif.${k}`);
    }
  }
});
