import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Easing,
  cancelAnimation,
  runOnJS,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SCENE_STARTS, STORY_END, STORY_EXIT_MS, sceneAt } from '../../domain/splashStory.ts';
import { useDeviceTier } from '../../features/device/useDeviceTier.ts';

const FADE_MS = 250;

/** Jam cerita: bisa dijeda, dilompati per adegan, lalu keluar dengan tirai krem. */
export function useStoryClock(onReveal: (() => void) | undefined, onFinish: () => void) {
  const { capabilities } = useDeviceTier();
  const reduceMotion = useReducedMotion();
  const animate = capabilities.enableAnimations && !reduceMotion;
  const time = useSharedValue(animate ? 0 : STORY_END);
  const exit = useSharedValue(0);
  const opacity = useSharedValue(1);
  const [covered, setCovered] = useState(false);
  const leaving = useRef(false);

  const seek = useCallback(
    (from: number) => {
      cancelAnimation(time);
      time.value = from;
      time.value = withTiming(STORY_END, { duration: (STORY_END - from) * 1000, easing: Easing.linear });
    },
    [time]
  );

  useEffect(() => {
    if (animate) seek(0);
    else time.value = STORY_END;
    return () => cancelAnimation(time);
  }, [animate, seek, time]);

  const pause = useCallback(() => cancelAnimation(time), [time]);
  const resume = useCallback(() => {
    if (animate && !leaving.current) seek(time.value);
  }, [animate, seek, time]);

  const step = useCallback(
    (direction: 1 | -1) => {
      if (!animate || leaving.current) return;
      const next = sceneAt(time.value) + direction;
      if (next >= SCENE_STARTS.length) return;
      seek(SCENE_STARTS[Math.max(0, next)]!);
    },
    [animate, seek, time]
  );

  // Tirai sudah menutup layar: buka aplikasi di bawahnya, lalu pudarkan tirai.
  const finishCover = () => {
    setCovered(true);
    if (!onReveal) {
      onFinish();
      return;
    }
    onReveal();
    opacity.value = withTiming(0, { duration: FADE_MS }, (done) => {
      if (done) runOnJS(onFinish)();
    });
  };

  const leave = () => {
    if (leaving.current) return;
    leaving.current = true;
    if (!animate) {
      onReveal?.();
      onFinish();
      return;
    }
    cancelAnimation(time);
    exit.value = withTiming(1, { duration: STORY_EXIT_MS, easing: Easing.inOut(Easing.cubic) }, (done) => {
      if (done) runOnJS(finishCover)();
    });
  };

  return { animate, time, exit, opacity, covered, pause, resume, step, leave };
}
