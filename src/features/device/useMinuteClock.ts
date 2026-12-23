import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** Waktu sekarang yang diperbarui tiap pergantian menit dan saat app kembali aktif. */
export function useMinuteClock(): [number, () => void] {
  const [now, setNow] = useState<number>(Date.now);
  const refresh = useCallback(() => setNow(Date.now()), []);

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout> | null = null;
    const schedule = () => {
      if (timeout) clearTimeout(timeout);
      timeout = setTimeout(() => {
        refresh();
        schedule();
      }, 60_000 - (Date.now() % 60_000) + 50);
    };
    schedule();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        refresh();
        schedule();
      } else if (timeout) {
        clearTimeout(timeout);
      }
    });
    return () => {
      if (timeout) clearTimeout(timeout);
      subscription.remove();
    };
  }, [refresh]);

  return [now, refresh];
}
