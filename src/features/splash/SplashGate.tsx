import { createContext, useContext } from 'react';

export const SplashGateContext = createContext<boolean>(true);

export function useSplashDone(): boolean {
  return useContext(SplashGateContext);
}
