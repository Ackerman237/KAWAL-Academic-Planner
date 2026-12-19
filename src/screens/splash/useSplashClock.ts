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
  /** Detik animasi selesai (splash dilepas). */
  total: number;
  /** Detik layar di bawah mulai tersingkap. */
  reveal: number;
  /** Detik tampilan akhir, dipakai saat animasi mati. */
  settled: number;
  /** Bilah status gelap sampai detik ini. */
  darkUntil: number;
  /** Lama tampilan akhir ditahan saat animasi mati. */
  staticHoldMs: number;
  /** false selama ukuran teks belum terbaca: jam belum berjalan. */
  ready: boolean;
  onReveal?: () => void;
  onFinish: () => void;
}

export interface SplashClock {
  /** Waktu splash dalam detik, satu nilai bersama untuk semua lapisan. */
  time: SharedValue<number>;
  /** Bilah status masih gelap (awal splash di atas latar tinta). */
  darkBar: boolean;
  finish: () => void;
}

/** Jam bersama splash: berjalan linear dari 0 ke total, memanggil reveal lalu finish satu kali. */
export function useSplashClock(o: SplashClockOptions): SplashClock {
  const { capabilities } = useDeviceTier();
  const reduceMotion = useReducedMotion();
  const animate = capabilities.enableAnimations && !reduceMotion;
  const time = useSharedValue(animate ? 0 : o.settled);
  const [darkBar, setDarkBar] = useState(animate);

  // Callback induk disimpan di ref: induk membuat fungsi baru tiap render, dan bila efek di bawah
  // ikut berganti, splash akan mulai lagi dari awal.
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

  const { ready, total, settled, staticHoldMs } = o;
  useEffect(() => {
    if (!ready) return undefined;
    if (!animate) {
      time.value = settled;
      setDarkBar(false);
      const id = setTimeout(finish, staticHoldMs);
      return () => clearTimeout(id);
    }
    time.value = 0;
    time.value = withTiming(total, { duration: total * 1000, easing: Easing.linear }, (done) => {
      if (done) runOnJS(finish)();
    });
    return () => cancelAnimation(time);
  }, [ready, animate, finish, settled, staticHoldMs, time, total]);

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

  return { time, darkBar, finish };
}
