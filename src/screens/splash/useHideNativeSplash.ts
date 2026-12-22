import { useCallback, useRef } from 'react';
import { SplashScreen } from 'expo-router';

export function useHideNativeSplash(): () => void {
  const done = useRef(false);
  return useCallback(() => {
    if (done.current) return;
    done.current = true;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        SplashScreen.hideAsync().catch(() => undefined);
      });
    });
  }, []);
}
