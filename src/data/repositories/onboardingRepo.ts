import { appStorage } from '../storage/appStorage.ts';
import { parseDraft, type OnboardingDraft } from '../../domain/onboarding.ts';

const ONBOARDING_COMPLETED_KEY = 'app_has_completed_onboarding_v1';
const DRAFT_KEY = 'onboarding_draft';
const STORY_SEEN_KEY = 'splash_story_seen';
const STORY_DUE_KEY = 'splash_story_due';

export const onboardingRepo = {
  hasCompletedOnboarding(): boolean {
    return appStorage.getBoolean(ONBOARDING_COMPLETED_KEY) ?? false;
  },

  setOnboardingCompleted(completed: boolean = true): void {
    appStorage.setBoolean(ONBOARDING_COMPLETED_KEY, completed);
  },

  resetOnboarding(): void {
    appStorage.delete(ONBOARDING_COMPLETED_KEY);
    appStorage.delete(DRAFT_KEY);
    appStorage.delete(STORY_SEEN_KEY);
    appStorage.delete(STORY_DUE_KEY);
  },

  /** Onboarding sudah selesai tetapi ceritanya belum tuntas. */
  isStoryDue(): boolean {
    return appStorage.getBoolean(STORY_DUE_KEY) ?? false;
  },

  setStoryDue(due: boolean): void {
    appStorage.setBoolean(STORY_DUE_KEY, due);
  },

  /** Cerita pembuka tampil sekali; bisa diputar ulang dari Tentang. */
  hasSeenStory(): boolean {
    return appStorage.getBoolean(STORY_SEEN_KEY) ?? false;
  },

  markStorySeen(): void {
    appStorage.setBoolean(STORY_SEEN_KEY, true);
  },

  /** Jawaban sementara, supaya onboarding lanjut dari langkah terakhir. */
  getDraft(): OnboardingDraft {
    return parseDraft(appStorage.getString(DRAFT_KEY));
  },

  saveDraft(draft: OnboardingDraft): void {
    appStorage.setString(DRAFT_KEY, JSON.stringify(draft));
  },

  clearDraft(): void {
    appStorage.delete(DRAFT_KEY);
  },
};
