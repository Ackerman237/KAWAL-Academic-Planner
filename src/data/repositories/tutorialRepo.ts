import { appStorage } from '../storage/appStorage.ts';
import { TIPS, type TipId } from '../../domain/tips.ts';

const TUTORIAL_SEEN_KEY = 'app_has_seen_tutorial_v1';
const MISSION_CLOSED_KEY = 'mission_closed';
const tipKey = (id: TipId) => `tutorial_seen_${id}`;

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

  hasSeenTip(id: TipId): boolean {
    return appStorage.getBoolean(tipKey(id)) ?? false;
  },

  markTipSeen(id: TipId): void {
    appStorage.setBoolean(tipKey(id), true);
  },

  resetTips(): void {
    for (const tip of TIPS) appStorage.delete(tipKey(tip.id));
  },

  /** Ditutup pengguna, atau ketiga langkahnya sudah pernah selesai. */
  isMissionClosed(): boolean {
    return appStorage.getBoolean(MISSION_CLOSED_KEY) ?? false;
  },

  closeMission(): void {
    appStorage.setBoolean(MISSION_CLOSED_KEY, true);
  },
};
