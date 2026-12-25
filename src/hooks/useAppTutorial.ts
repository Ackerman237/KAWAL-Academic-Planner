import { useCallback, useEffect, useMemo, useState } from 'react';
import { TOUR_STEPS, tourView } from '../domain/tutorial.ts';
import { tutorialRepo } from '../data/repositories/tutorialRepo.ts';
import { onboardingRepo } from '../data/repositories/onboardingRepo.ts';

const START_DELAY_MS = 700;

/** Tur awal: mulai sendiri di Beranda setelah onboarding, atau saat diulang dari Pusat bantuan. */
export function useAppTutorial(pathname: string, menuOpen: boolean, hasCourses: boolean) {
  const [index, setIndex] = useState<number | null>(null);
  const id = index === null ? undefined : TOUR_STEPS[index];
  const view = useMemo(() => (id ? tourView(id, { hasCourses, menuOpen }) : null), [id, hasCourses, menuOpen]);

  useEffect(() => {
    if (index !== null || pathname !== '/') return;
    if (tutorialRepo.hasSeenTutorial() || !onboardingRepo.hasCompletedOnboarding()) return;
    const timer = setTimeout(() => setIndex(0), START_DELAY_MS);
    return () => clearTimeout(timer);
  }, [pathname, index]);

  const finish = useCallback(() => {
    tutorialRepo.setTutorialSeen(true);
    setIndex(null);
  }, []);

  const goTo = useCallback(
    (next: number) => {
      if (next >= TOUR_STEPS.length) finish();
      else setIndex(Math.max(0, next));
    },
    [finish]
  );

  // Langkah ketuk selesai begitu mata kuliah pertama tersimpan.
  const [waiting, setWaiting] = useState(false);
  useEffect(() => {
    if (view?.tap) setWaiting(true);
    else if (waiting) {
      setWaiting(false);
      if (id === 'courses' && hasCourses && index !== null) goTo(index + 1);
    }
  }, [view, waiting, id, hasCourses, index, goTo]);

  return { index, id, view, total: TOUR_STEPS.length, goTo, finish };
}
