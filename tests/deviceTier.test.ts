import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  detectHardwareTier,
  resolveDeviceCapabilities,
} from '../src/domain/deviceTier.ts';
import { deviceTierRepo } from '../src/data/repositories/deviceTierRepo.ts';

test('detectHardwareTier: categorizes by total memory', () => {
  assert.equal(detectHardwareTier({ totalMemoryMb: 2048 }), 'LOW_END');
  assert.equal(detectHardwareTier({ totalMemoryMb: 3072 }), 'LOW_END');


  assert.equal(
    detectHardwareTier({ totalMemoryMb: 4096 }),
    'STANDARD'
  );
  assert.equal(
    detectHardwareTier({ totalMemoryMb: 6000 }),
    'STANDARD'
  );

  assert.equal(
    detectHardwareTier({ totalMemoryMb: 8192 }),
    'HIGH_END'
  );
  assert.equal(
    detectHardwareTier({ totalMemoryMb: 12288 }),
    'HIGH_END'
  );

  assert.equal(detectHardwareTier({}), 'STANDARD');
});

test('resolveDeviceCapabilities: respects user overrides over hardware', () => {
  const batterySaving = resolveDeviceCapabilities(
    { totalMemoryMb: 8192 },
    'LOW_END'
  );
  assert.equal(batterySaving.tier, 'LOW_END');
  assert.equal(batterySaving.enableAnimations, false);
  assert.equal(batterySaving.sheetDuration.in, 0);
  assert.equal(batterySaving.tactilePressEnabled, false);

  const forcedHigh = resolveDeviceCapabilities(
    { totalMemoryMb: 2048 },
    'HIGH_END'
  );
  assert.equal(forcedHigh.tier, 'HIGH_END');
  assert.equal(forcedHigh.enableAnimations, true);
  assert.equal(forcedHigh.sheetDuration.in, 200);
  assert.equal(forcedHigh.tactilePressEnabled, true);

  const autoStandard = resolveDeviceCapabilities(
    { totalMemoryMb: 4096 },
    'AUTO'
  );
  assert.equal(autoStandard.tier, 'STANDARD');
  assert.equal(autoStandard.enableAnimations, true);
  assert.equal(autoStandard.sheetDuration.in, 150);
});

test('resolveDeviceCapabilities: motionScale mengikuti tier (0 = tanpa animasi)', () => {
  assert.equal(resolveDeviceCapabilities({}, 'LOW_END').motionScale, 0);
  assert.equal(resolveDeviceCapabilities({}, 'STANDARD').motionScale, 1);
  assert.equal(resolveDeviceCapabilities({}, 'HIGH_END').motionScale, 1.25);
  assert.equal(resolveDeviceCapabilities({ totalMemoryMb: 2048 }, 'AUTO').motionScale, 0);
  assert.equal(resolveDeviceCapabilities({ totalMemoryMb: 8192 }, 'AUTO').motionScale, 1.25);
});

test('deviceTierRepo: setPreference memperbarui cache kapabilitas dan memberi tahu pendengar', () => {
  let calls = 0;
  const unsubscribe = deviceTierRepo.subscribe(() => {
    calls += 1;
  });

  deviceTierRepo.setPreference('LOW_END');
  assert.equal(deviceTierRepo.getCapabilities().motionScale, 0);
  deviceTierRepo.setPreference('HIGH_END');
  assert.equal(deviceTierRepo.getCapabilities().motionScale, 1.25);
  assert.equal(calls, 2);

  unsubscribe();
  deviceTierRepo.setPreference('AUTO');
  assert.equal(calls, 2);
});

test('deviceTierRepo: stores and retrieves user preference', () => {
  deviceTierRepo.setPreference('LOW_END');
  assert.equal(deviceTierRepo.getPreference(), 'LOW_END');
  assert.equal(deviceTierRepo.getCapabilities().tier, 'LOW_END');

  deviceTierRepo.setPreference('HIGH_END');
  assert.equal(deviceTierRepo.getPreference(), 'HIGH_END');
  assert.equal(deviceTierRepo.getCapabilities().tier, 'HIGH_END');

  deviceTierRepo.setPreference('AUTO');
  assert.equal(deviceTierRepo.getPreference(), 'AUTO');
});
