import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  Easing,
  cancelAnimation,
  runOnJS,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { LOOP, LOOP_FROM, SCENE_STARTS, STORY_EXIT_MS, STORY_STILL, sceneAt } from '../../domain/splashStory.ts';
import { useDeviceTier } from '../../features/device/useDeviceTier.ts';
import { createKayoSound, type KayoSound } from '../../features/sound/kayoSound.ts';

const LINEAR = Easing.linear;

/**
 * Jam cerita bersama suaranya: bisa dijeda dan dilompati per adegan, lalu keluar dengan menarik
 * halaman. Di ujungnya Kayo menyapa berulang sampai tombolnya ditekan.
 */
export function useStoryClock(onReveal: (() => void) | undefined, onFinish: () => void) {
  const { capabilities } = useDeviceTier();
  const reduceMotion = useReducedMotion();
  const animate = capabilities.enableAnimations && !reduceMotion;
  const time = useSharedValue(animate ? 0 : STORY_STILL);
  const exit = useSharedValue(0);
  const [exiting, setExiting] = useState(false);
  const leaving = useRef(false);
  const held = useRef(false);
  const started = useRef(false);
  const sound = useRef<KayoSound | null>(null);

  const run = useCallback(
    (from: number) => {
      const end = LOOP_FROM + LOOP;
      const greetAgain = () => {
        'worklet';
        time.value = LOOP_FROM;
        time.value = withRepeat(withTiming(end, { duration: LOOP * 1000, easing: LINEAR }), -1, false);
      };
      const to = from < LOOP_FROM ? LOOP_FROM : end;
      cancelAnimation(time);
      time.value = from;
      time.value = withTiming(to, { duration: (to - from) * 1000, easing: LINEAR }, (done) => {
        if (done) greetAgain();
      });
    },
    [time]
  );
  const seek = useCallback(
    (from: number) => {
      run(from);
      // Sapaan pertama masih bersuara; putaran sesudahnya sengaja diam.
      sound.current?.play(from);
    },
    [run]
  );
  const hold = useCallback(() => {
    cancelAnimation(time);
    sound.current?.pause();
  }, [time]);

  useEffect(() => {
    if (!animate) {
      time.value = STORY_STILL;
      return undefined;
    }
    let alive = true;
    const track = createKayoSound('story');
    sound.current = track;
    void track.begin().then(() => {
      if (!alive || leaving.current) return;
      started.current = true;
      run(0);
    });
    return () => {
      alive = false;
      cancelAnimation(time);
      track.release();
      sound.current = null;
    };
  }, [animate, run, time]);

  const pause = useCallback(() => {
    held.current = true;
    hold();
  }, [hold]);
  const resume = useCallback(() => {
    held.current = false;
    if (animate && started.current && !leaving.current) seek(time.value);
  }, [animate, seek, time]);
  const restart = useCallback(() => {
    if (animate && !leaving.current) seek(0);
  }, [animate, seek]);

  // Suara tidak boleh jalan terus saat app ditinggalkan.
  useEffect(() => {
    if (!animate) return undefined;
    let away = false;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        if (away && !held.current) resume();
        away = false;
      } else if (!away && started.current && !leaving.current) {
        away = true;
        hold();
      }
    });
    return () => sub.remove();
  }, [animate, hold, resume]);

  const step = useCallback(
    (direction: 1 | -1) => {
      if (!animate || !started.current || leaving.current) return;
      const next = sceneAt(time.value) + direction;
      if (next >= SCENE_STARTS.length) return;
      seek(SCENE_STARTS[Math.max(0, next)]!);
    },
    [animate, seek, time]
  );

  const leave = () => {
    if (leaving.current) return;
    leaving.current = true;
    // Layar tujuan harus sudah tergambar sebelum halaman hijau ditarik.
    onReveal?.();
    if (!animate) {
      onFinish();
      return;
    }
    hold();
    setExiting(true);
    exit.value = withTiming(1, { duration: STORY_EXIT_MS, easing: Easing.inOut(Easing.cubic) }, (done) => {
      if (done) runOnJS(onFinish)();
    });
  };

  return { animate, time, exit, exiting, pause, resume, restart, step, leave };
}
