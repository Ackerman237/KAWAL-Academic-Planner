import { appStorage } from '../storage/appStorage.ts';

const TUTORIAL_SEEN_KEY = 'app_has_seen_tutorial_v1';

export const tutorialRepo = {
  hasSeenTutorial(): boolean {
    return appStorage.getBoolean(TUTORIAL_SEEN_KEY) ?? false;
  },

  setTutorialSeen(seen: boolean = true): void {
    appStorage.setBoolean(TUTORIAL_SEEN_KEY, seen);
  },

  resetTutorial(): void {
    appStorage.delete(TUTORIAL_SEEN_KEY);
  },
};
