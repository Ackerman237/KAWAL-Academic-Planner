import React from 'react';
import type { ViewStyle } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { KAYO_WORD, letterPose, type LeapTimes } from '../../../domain/kayo.ts';
import { WORD } from '../../../domain/logoMark.ts';
import { GLYPH_PAD } from '../../../domain/logoWord.ts';
import { SPLASH_FRAME } from '../../../domain/splashTimeline.ts';
import { KAWAL_STORY as S } from '../../../theme/tokens.ts';
import { stageStyles as styles } from '../story.styles.ts';
import { SplashLayer, pivot, useClip } from './SplashLayer.tsx';
import { WordGlyph } from './WordGlyph.tsx';

const { em, base, cap } = KAYO_WORD;
/** Kotak kata KAWAL di panggung. */
export const WORD_BOX = {
  left: (SPLASH_FRAME.w - WORD.width * em) / 2,
  top: base - (cap + GLYPH_PAD) * em,
  width: WORD.width * em,
  height: (cap + GLYPH_PAD * 2) * em,
} as const;

const Letter: React.FC<{ index: number; clock: SharedValue<number>; leap: LeapTimes }> = ({ index, clock, leap }) => {
  const letter = WORD.letters[index]!;
  const dx = (letter.x + letter.advance / 2) * em - WORD_BOX.width / 2;
  const dy = (cap / 2) * em;
  const frame = (t: number): ViewStyle => {
    'worklet';
    const p = letterPose(index, t, leap);
    if (p[5] <= 0) return { opacity: 0 };
    return {
      opacity: p[5],
      transform: [
        { translateX: p[0] },
        { translateY: p[1] },
        ...pivot(dx, dy, [{ rotate: `${p[2]}deg` }, { scaleX: p[3] }, { scaleY: p[4] }]),
      ] as ViewStyle['transform'],
    };
  };
  return (
    <SplashLayer time={clock} frame={frame} style={styles.fill}>
      <WordGlyph index={index} width={WORD_BOX.width} height={WORD_BOX.height} color={S.line} />
    </SplashLayer>
  );
};

/** Keping logo mendarat jadi huruf K, disusul A, W, A, L. */
export const KawalWord: React.FC<{ time: SharedValue<number>; leap: LeapTimes }> = ({ time, leap }) => {
  const clock = useClip(time, leap.edge - 0.02, leap.land + 1.5);
  return (
    <>
      {WORD.letters.map((_, i) => (
        <Letter key={i} index={i} clock={clock} leap={leap} />
      ))}
    </>
  );
};
