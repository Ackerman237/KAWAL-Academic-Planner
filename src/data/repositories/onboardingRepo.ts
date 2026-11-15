import { appStorage } from '../storage/appStorage.ts';

const ONBOARDING_COMPLETED_KEY = 'app_has_completed_onboarding_v1';

export const onboardingRepo = {
  hasCompletedOnboarding(): boolean {
    return appStorage.getBoolean(ONBOARDING_COMPLETED_KEY) ?? false;
  },

  setOnboardingCompleted(completed: boolean = true): void {
    appStorage.setBoolean(ONBOARDING_COMPLETED_KEY, completed);
  },

  resetOnboarding(): void {
    appStorage.delete(ONBOARDING_COMPLETED_KEY);
  },
};
