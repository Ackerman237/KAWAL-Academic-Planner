import { useCallback, useRef } from 'react';
import { SplashScreen } from 'expo-router';

/**
 * Splash bawaan Android baru dilepas setelah splash animasi tergambar (dua frame sesudah tata letak
 * pertama). Bila dilepas lebih awal, latar jendela terang sempat terlihat sebagai kedipan krem
 * sebelum layar gelap splash animasi muncul.
 */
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
