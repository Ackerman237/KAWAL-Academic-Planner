import { useEffect } from 'react';
import { AppState } from 'react-native';
import { runAutoBackup } from './autoBackup.ts';

/** Coba cadangan otomatis saat aplikasi dibuka dan ditinggalkan; tidak ada proses di latar belakang. */
export function useAutoBackup(ready: boolean): void {
  useEffect(() => {
    if (!ready) return;
    void runAutoBackup();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' || state === 'background') void runAutoBackup();
    });
    return () => subscription.remove();
  }, [ready]);
}
