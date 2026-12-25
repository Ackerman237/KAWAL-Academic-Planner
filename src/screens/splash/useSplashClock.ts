import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Easing,
  cancelAnimation,
  runOnJS,
  useAnimatedReaction,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useDeviceTier } from '../../features/device/useDeviceTier.ts';

export interface SplashClockOptions {
  total: number;
  reveal: number;
  settled: number;
  darkUntil: number;
  staticHoldMs: number;
  /** Latar frame diam masih gelap (status bar tetap terang). */
  staticDarkBar?: boolean;
  ready: boolean;
  onReveal?: () => void;
  onFinish: () => void;
}

export interface SplashClock {
  time: SharedValue<number>;
  darkBar: boolean;
  /** false = mode hemat gerak, hanya tampilan diam. */
  animate: boolean;
  finish: () => void;
  /** Lompat ke detik ini lalu lanjut sampai selesai (tombol Lewati). */
  jump: (to: number) => void;
}

export function useSplashClock(o: SplashClockOptions): SplashClock {
  const { capabilities } = useDeviceTier();
  const reduceMotion = useReducedMotion();
  const animate = capabilities.enableAnimations && !reduceMotion;
  const time = useSharedValue(animate ? 0 : o.settled);
  const [darkBar, setDarkBar] = useState(animate || (o.staticDarkBar ?? false));

  const onRevealRef = useRef(o.onReveal);
  const onFinishRef = useRef(o.onFinish);
  onRevealRef.current = o.onReveal;
  onFinishRef.current = o.onFinish;
  const revealed = useRef(false);
  const finished = useRef(false);

  const reveal = useCallback(() => {
    if (revealed.current) return;
    revealed.current = true;
    onRevealRef.current?.();
  }, []);
  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    reveal();
    onFinishRef.current();
  }, [reveal]);
  const lightenBar = useCallback(() => setDarkBar(false), []);

  const { ready, total, settled, staticHoldMs, staticDarkBar = false } = o;
  useEffect(() => {
    if (!ready) return undefined;
    if (!animate) {
      time.value = settled;
      setDarkBar(staticDarkBar);
      const id = setTimeout(finish, staticHoldMs);
      return () => clearTimeout(id);
    }
    time.value = 0;
    time.value = withTiming(total, { duration: total * 1000, easing: Easing.linear }, (done) => {
      if (done) runOnJS(finish)();
    });
    return () => cancelAnimation(time);
  }, [ready, animate, finish, settled, staticHoldMs, staticDarkBar, time, total]);

  const jump = useCallback(
    (to: number) => {
      if (!animate) return;
      cancelAnimation(time);
      time.value = to;
      time.value = withTiming(total, { duration: (total - to) * 1000, easing: Easing.linear }, (done) => {
        if (done) runOnJS(finish)();
      });
    },
    [animate, finish, time, total]
  );

  const revealAt = o.reveal;
  const darkUntil = o.darkUntil;
  useAnimatedReaction(
    () => time.value >= revealAt,
    (now, prev) => {
      if (now && prev === false) runOnJS(reveal)();
    }
  );
  useAnimatedReaction(
    () => time.value >= darkUntil,
    (now, prev) => {
      if (now && prev === false) runOnJS(lightenBar)();
    }
  );

  return { time, darkBar, animate, finish, jump };
}
