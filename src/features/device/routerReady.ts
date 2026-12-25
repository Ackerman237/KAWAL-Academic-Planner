import { useEffect, useState } from 'react';
import { useNavigationContainerRef } from 'expo-router';

const CHECK_MS = 16;

type NavigationRef = Pick<ReturnType<typeof useNavigationContainerRef>, 'isReady'>;

/**
 * Jalankan [action] begitu navigasi siap. Saat app dihidupkan lewat widget atau notifikasi, efek layar pertama berjalan
 * sebelum navigasi terpasang, dan expo-router melempar galat bila dipakai saat itu. Mengembalikan pembatalnya.
 */
export function whenRouterReady(ref: NavigationRef, action: () => void): () => void {
  if (ref.isReady()) {
    action();
    return () => undefined;
  }
  const timer = setInterval(() => {
    if (!ref.isReady()) return;
    clearInterval(timer);
    action();
  }, CHECK_MS);
  return () => clearInterval(timer);
}

/** Wajib ditunggu oleh efek yang memanggil `router` saat layar baru dipasang. */
export function useRouterReady(): boolean {
  const ref = useNavigationContainerRef();
  const [ready, setReady] = useState(() => ref.isReady());
  useEffect(() => (ready ? undefined : whenRouterReady(ref, () => setReady(true))), [ready, ref]);
  return ready;
}
