import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { TUTORIAL_STEPS, type TutorialStep } from '../domain/tutorial.ts';
import { tutorialRepo } from '../data/repositories/tutorialRepo.ts';
import { onboardingRepo } from '../data/repositories/onboardingRepo.ts';

const START_DELAY_MS = 700;

/**
 * Pengendali tutorial pertama kali. Mulai otomatis sekali, setelah onboarding selesai
 * dan layar utama tampil. Setiap langkah membuka tab yang dijelaskan.
 */
export function useAppTutorial(pathname: string) {
  const router = useRouter();
  const [index, setIndex] = useState<number | null>(null);

  useEffect(() => {
    if (index !== null) return;
    if (tutorialRepo.hasSeenTutorial()) return;
    if (!onboardingRepo.hasCompletedOnboarding()) return;
    if (pathname.startsWith('/onboarding')) return;
    const timer = setTimeout(() => setIndex(0), START_DELAY_MS);
    return () => clearTimeout(timer);
  }, [pathname, index]);

  const open = useCallback(
    (step: TutorialStep | undefined) => {
      if (step?.route) router.navigate(step.route as never);
    },
    [router]
  );

  const finish = useCallback(() => {
    tutorialRepo.setTutorialSeen(true);
    setIndex(null);
    router.navigate('/(tabs)' as never);
  }, [router]);

  const next = useCallback(() => {
    if (index === null) return;
    if (index >= TUTORIAL_STEPS.length - 1) {
      finish();
      return;
    }
    open(TUTORIAL_STEPS[index + 1]);
    setIndex(index + 1);
  }, [index, open, finish]);

  return {
    index,
    step: index === null ? null : TUTORIAL_STEPS[index],
    total: TUTORIAL_STEPS.length,
    next,
    skip: finish,
  };
}
