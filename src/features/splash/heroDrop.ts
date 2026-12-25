import { useSyncExternalStore } from 'react';
import { Animated, Easing as TimingEasing } from 'react-native';
import { Easing, makeMutable, runOnJS, withTiming } from 'react-native-reanimated';
import { DAILY, dailyPush } from '../../domain/splashDaily.ts';

/**
 * Penghubung splash harian dan kepala Beranda. Nilai global karena keduanya tidak seinduk,
 * dan harus sebingkai: begitu halaman hijau tersambung, isi sapaan langsung turun.
 */

/** Detik sejak isi sapaan mulai turun; 0 = masih menunggu di atas layar. */
export const heroDropClock = makeMutable(0);
/** Tinggi kepala Beranda dalam piksel (0 = belum terukur); splash berhenti tepat di sana. */
export const heroHeight = makeMutable(0);

/**
 * Dorongan ke bagian bawah Beranda saat baris sapaan mendarat. Memakai Animated bawaan, bukan
 * Reanimated: View Reanimated yang tertinggal di Beranda membuat isi `Modal` tidak tampil.
 */
const push = new Animated.Value(0);
const PUSH_TIME = DAILY.dropTime + 0.25;
const PUSH_STEPS = Array.from({ length: 41 }, (_, i) => i / 40);
export const heroPush = push.interpolate({
  inputRange: PUSH_STEPS,
  // Ujungnya tepat 0 supaya tata letak kembali persis.
  outputRange: PUSH_STEPS.map((q) => (q === 0 || q === 1 ? 0 : dailyPush(q * PUSH_TIME))),
});
function pushHome() {
  push.setValue(0);
  Animated.timing(push, { toValue: 1, duration: PUSH_TIME * 1000, easing: TimingEasing.linear, useNativeDriver: true }).start();
}

let dropping = false;
const listeners = new Set<() => void>();
function setDropping(next: boolean) {
  if (dropping === next) return;
  dropping = next;
  listeners.forEach((notify) => notify());
}

/** Sembunyikan isi sapaan di atas layar. */
export function holdHero() {
  heroDropClock.value = 0;
  setDropping(true);
}

/** Kembalikan isi sapaan jadi tampilan biasa. */
export function settleHero() {
  setDropping(false);
}

export function dropHero() {
  'worklet';
  runOnJS(pushHome)();
  heroDropClock.value = withTiming(DAILY.dropTime, { duration: DAILY.dropTime * 1000, easing: Easing.linear }, () => {
    runOnJS(settleHero)();
  });
}

/**
 * true hanya selama isi sapaan menunggu atau turun. Sesudahnya kepala Beranda harus memakai
 * View biasa: View beranimasi yang tertinggal di sana membuat isi `Modal` tidak tampil.
 */
export function useHeroDropping(): boolean {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    () => dropping
  );
}
