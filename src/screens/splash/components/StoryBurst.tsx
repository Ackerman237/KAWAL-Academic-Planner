import React from 'react';
import type { ViewStyle } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { easeOut } from '../../../domain/kayo.ts';
import {
  BLOCKS, BURST, CONFETTI_COUNT, CONFETTI_FROM, CONFETTI_TIME, confettiPose,
} from '../../../domain/splashStory.ts';
import { KAWAL_STORY as S } from '../../../theme/tokens.ts';
import { stageStyles as styles } from '../story.styles.ts';
import { SplashLayer, useClip } from './SplashLayer.tsx';

/** Cincin kejut saat Kayo meledakkan tumpukan jadwal. */
export const StoryBlast: React.FC<{ time: SharedValue<number> }> = ({ time }) => {
  const clock = useClip(time, BURST, BURST + 0.7);
  const frame = (t: number): ViewStyle => {
    'worklet';
    const s = (t - BURST) / 0.7;
    if (s <= 0 || s >= 1) return { opacity: 0 };
    const r = 68 + 250 * easeOut(s);
    return {
      opacity: (1 - s) * 0.9,
      left: 195 - r,
      top: 540 - r,
      width: r * 2,
      height: r * 2,
      borderRadius: r,
      borderWidth: Math.max(0.5, 16 * (1 - s)),
    };
  };
  return <SplashLayer time={clock} frame={frame} style={styles.blast} />;
};

/** Konfeti dari semua jadwal yang tuntas. */
export const StoryConfetti: React.FC<{ time: SharedValue<number> }> = ({ time }) => {
  const clock = useClip(time, CONFETTI_FROM, CONFETTI_FROM + CONFETTI_TIME);
  const frame = (i: number) => (t: number): ViewStyle => {
    'worklet';
    const p = confettiPose(i, t);
    if (p[4] <= 0) return { opacity: 0 };
    return {
      opacity: p[4],
      transform: [{ translateX: p[0] }, { translateY: p[1] }, { rotate: `${p[2]}rad` }, { scaleY: p[3] }],
    };
  };
  return (
    <>
      {Array.from({ length: CONFETTI_COUNT }, (_, i) => {
        const round = i % 3 === 0;
        const color = i % 6 === 5 ? S.line : S.block[BLOCKS[i % 5]!.kind].fill;
        return (
          <SplashLayer
            key={i}
            time={clock}
            frame={frame(i)}
            style={[
              styles.confetti,
              { width: round ? 8 : 10, height: round ? 8 : 6, borderRadius: round ? 4 : 2, backgroundColor: color },
            ]}
          />
        );
      })}
    </>
  );
};
