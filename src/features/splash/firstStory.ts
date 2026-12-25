import { onboardingRepo } from '../../data/repositories/onboardingRepo.ts';

/**
 * Cerita pembuka tampil sekali, sesudah onboarding. Akar app yang menggambarnya,
 * jadi status "harus tampil" perlu bisa dipantau dari layar mana pun.
 */
const listeners = new Set<() => void>();
const publish = () => listeners.forEach((listener) => listener());

export function requestFirstStory(): void {
  if (onboardingRepo.hasSeenStory()) return;
  onboardingRepo.setStoryDue(true);
  publish();
}

export function finishFirstStory(): void {
  onboardingRepo.markStorySeen();
  onboardingRepo.setStoryDue(false);
  publish();
}

/** Tersimpan, jadi app yang ditutup di tengah cerita memutarnya lagi saat dibuka. */
export function isFirstStoryDue(): boolean {
  return onboardingRepo.isStoryDue();
}

export function subscribeFirstStory(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
