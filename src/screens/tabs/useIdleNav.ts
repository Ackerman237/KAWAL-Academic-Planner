import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Navbar melayang dianggap diam setelah layar tidak disentuh selama `delay`; sentuhan atau pindah
 * layar (`screen`) memunculkannya lagi. `handlers` dipasang di akar layout tab.
 */
export function useIdleNav(delay: number, screen: string) {
  const [idle, setIdle] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const show = useCallback(() => {
    clearTimeout(timer.current);
    setIdle(false);
  }, []);

  const restart = useCallback(() => {
    show();
    timer.current = setTimeout(() => setIdle(true), delay);
  }, [show, delay]);

  useEffect(() => {
    restart();
    return () => clearTimeout(timer.current);
  }, [restart, screen]);

  return { idle, handlers: { onTouchStart: show, onTouchEnd: restart, onTouchCancel: restart } };
}
