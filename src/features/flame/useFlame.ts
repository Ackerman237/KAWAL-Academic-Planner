import { useSyncExternalStore } from 'react';
import { getFlameView, subscribeFlame } from '../../data/repositories/flameRepo.ts';
import type { FlameView } from '../../domain/flame.ts';

/** Keadaan Api Kayo hari ini. */
export const useFlame = (): FlameView => useSyncExternalStore(subscribeFlame, getFlameView);
