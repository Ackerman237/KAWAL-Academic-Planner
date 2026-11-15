import { useState, useEffect } from 'react';
import { onboardingRepo } from '../data/repositories/onboardingRepo.ts';

export type OnboardingStatus = 'loading' | 'done' | 'pending';

/**
 * Resolver murni status onboarding.
 */
export function resolveOnboardingStatus(hasCompleted: boolean): OnboardingStatus {
  return hasCompleted ? 'done' : 'pending';
}

/**
 * Hook reaktif status onboarding aplikasi.
 */
export function useOnboardingStatus(): {
  status: OnboardingStatus;
  completeOnboarding: () => void;
  resetOnboarding: () => void;
} {
  const [status, setStatus] = useState<OnboardingStatus>('loading');

  useEffect(() => {
    const isCompleted = onboardingRepo.hasCompletedOnboarding();
    setStatus(resolveOnboardingStatus(isCompleted));
  }, []);

  const completeOnboarding = () => {
    onboardingRepo.setOnboardingCompleted(true);
    setStatus('done');
  };

  const resetOnboarding = () => {
    onboardingRepo.resetOnboarding();
    setStatus('pending');
  };

  return { status, completeOnboarding, resetOnboarding };
}
