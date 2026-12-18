import { useCallback, useEffect, useState } from 'react';
import { TUTORIAL_STEPS } from '../domain/tutorial.ts';
import { tutorialRepo } from '../data/repositories/tutorialRepo.ts';
import { onboardingRepo } from '../data/repositories/onboardingRepo.ts';

const START_DELAY_MS = 700;

/**
 * Pengendali tutorial pertama kali. Mulai otomatis sekali, setelah onboarding selesai
 * dan layar utama tampil. Langkah bertipe `route`/`menuOpen` maju sendiri begitu
 * pengguna menekan elemen yang disorot.
 */
export function useAppTutorial(pathname: string, menuOpen: boolean) {
  const [index, setIndex] = useState<number | null>(null);
  const step = index === null ? null : TUTORIAL_STEPS[index];

  useEffect(() => {
    if (index !== null) return;
    if (tutorialRepo.hasSeenTutorial()) return;
    if (!onboardingRepo.hasCompletedOnboarding()) return;
    if (pathname.startsWith('/onboarding')) return;
    const timer = setTimeout(() => setIndex(0), START_DELAY_MS);
    return () => clearTimeout(timer);
  }, [pathname, index]);

  const finish = useCallback(() => {
    tutorialRepo.setTutorialSeen(true);
    setIndex(null);
  }, []);

  const next = useCallback(() => {
    if (index === null) return;
    if (index >= TUTORIAL_STEPS.length - 1) {
      finish();
      return;
    }
    setIndex(index + 1);
  }, [index, finish]);

  const goTo = useCallback((i: number) => {
    if (i >= 0 && i < TUTORIAL_STEPS.length) setIndex(i);
  }, []);

  // Maju otomatis saat pengguna melakukan aksi yang diminta.
  useEffect(() => {
    if (!step) return;
    const a = step.advance;
    if (a.type === 'route' && pathname.endsWith(a.match)) next();
    else if (a.type === 'menuOpen' && menuOpen) next();
  }, [step, pathname, menuOpen, next]);

  return {
    index,
    step,
    total: TUTORIAL_STEPS.length,
    next,
    goTo,
    skip: finish,
  };
}
