import { useEffect } from 'react';
import { AppState } from 'react-native';
import { addFlameTime, refreshFlame } from '../../data/repositories/flameRepo.ts';
import { FLAME_IDLE_MS } from '../../domain/flame.ts';
import { syncFlameReminder } from '../../services/flameReminder.ts';
import { useFlame } from './useFlame.ts';

const TICK_MS = 5000;
let lastTouch = Date.now();

/** Dipasang di akar app: mencatat sentuhan tanpa mengambilnya dari layar di bawahnya. */
export function noteTouch(): boolean {
  lastTouch = Date.now();
  return false;
}

/**
 * Menjumlah waktu memakai app sampai api hari ini menyala. Berhenti saat app di latar belakang, atau
 * layar tidak disentuh 30 detik. Juga menjaga jadwal pengingatnya.
 */
export function useFlameKeeper(ready: boolean): void {
  const flame = useFlame();
  const { lit, remindDays } = flame;

  useEffect(() => {
    if (!ready || lit) return undefined;
    let last = Date.now();
    lastTouch = last;
    let timer: ReturnType<typeof setInterval> | undefined;
    const tick = () => {
      const now = Date.now();
      const until = Math.min(now, lastTouch + FLAME_IDLE_MS);
      if (until > last) addFlameTime(until - last);
      last = now;
    };
    const start = () => {
      if (timer) return;
      last = lastTouch = Date.now();
      timer = setInterval(tick, TICK_MS);
    };
    const stop = () => {
      if (!timer) return;
      clearInterval(timer);
      timer = undefined;
      tick();
    };
    if (AppState.currentState === 'active') start();
    const sub = AppState.addEventListener('change', (state) => (state === 'active' ? start() : stop()));
    return () => {
      if (timer) clearInterval(timer);
      sub.remove();
    };
  }, [ready, lit]);

  // Tugas bisa dicentang di layar lain; dihitung ulang juga saat app ditinggalkan atau dibuka lagi.
  useEffect(() => {
    if (!ready) return undefined;
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'inactive') refreshFlame();
    });
    return () => sub.remove();
  }, [ready]);

  const remind = remindDays.join();
  useEffect(() => {
    if (ready) void syncFlameReminder();
  }, [ready, remind]);
}
