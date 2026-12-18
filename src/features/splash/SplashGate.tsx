import { createContext, useContext } from 'react';

/**
 * True setelah splash animasi selesai. Layar yang punya animasi masuk (mis. onboarding)
 * menunggu nilai ini supaya animasinya tidak berjalan tersembunyi di bawah splash.
 * Default true agar layar tetap normal di luar root layout (mis. tes).
 */
export const SplashGateContext = createContext<boolean>(true);

export function useSplashDone(): boolean {
  return useContext(SplashGateContext);
}
