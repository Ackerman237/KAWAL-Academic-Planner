import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { resolveOnboardingStatus } from '../../src/hooks/useOnboardingStatus.ts';
import { onboardingRepo } from '../../src/data/repositories/onboardingRepo.ts';

beforeEach(() => {
  onboardingRepo.resetOnboarding();
});

test('resolveOnboardingStatus: resolves done and pending correctly', () => {
  assert.equal(resolveOnboardingStatus(true), 'done');
  assert.equal(resolveOnboardingStatus(false), 'pending');
});

test('onboardingRepo: stores and retrieves completed status', () => {
  assert.equal(onboardingRepo.hasCompletedOnboarding(), false);

  onboardingRepo.setOnboardingCompleted(true);
  assert.equal(onboardingRepo.hasCompletedOnboarding(), true);

  onboardingRepo.resetOnboarding();
  assert.equal(onboardingRepo.hasCompletedOnboarding(), false);
});
