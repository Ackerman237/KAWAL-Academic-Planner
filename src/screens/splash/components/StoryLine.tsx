import React from 'react';
import Animated, { useAnimatedProps, type SharedValue } from 'react-native-reanimated';
import Svg, { Line, Path } from 'react-native-svg';
import { polylinePath } from '../../../domain/pathMorph.ts';
import {
  CARD_STUB,
  LATE_MARKS,
  LATE_TRAIL,
  LINE_DASH,
  LINE_DRAW,
  LINE_SHAPES,
  LINE_STYLE,
  STUB_FADE,
} from '../../../domain/splashStory.ts';
import { SPLASH_FRAME, sample } from '../../../domain/splashTimeline.ts';
import { KAWAL_STORY as S } from '../../../theme/tokens.ts';
import { storyStyles as styles } from '../story.styles.ts';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedLine = Animated.createAnimatedComponent(Line);

export interface StoryLineProps {
  time: SharedValue<number>;
  top: number;
  width: number;
  height: number;
}

/** Satu garis kuning yang berubah bentuk sepanjang cerita. */
export const StoryLine: React.FC<StoryLineProps> = ({ time, top, width, height }) => {
  const lineProps = useAnimatedProps(() => {
    const t = time.value;
    const look = sample(t, LINE_STYLE);
    return {
      d: polylinePath(sample(t, LINE_SHAPES), sample(t, LINE_DRAW)[0]!),
      strokeWidth: look[0]!,
      strokeDasharray: [LINE_DASH, look[1]!],
      opacity: look[2]!,
    };
  });
  const trailProps = useAnimatedProps(() => ({
    opacity: sample(time.value, LATE_MARKS)[0]! * S.lineFaded,
  }));
  const stubProps = useAnimatedProps(() => ({
    opacity: sample(time.value, STUB_FADE)[0]! * S.lineFaded,
  }));

  return (
    <Svg
      style={[styles.absolute, { top }]}
      pointerEvents="none"
      width={width}
      height={height}
      viewBox={`0 0 ${SPLASH_FRAME.w} ${SPLASH_FRAME.h}`}
    >
      <AnimatedPath animatedProps={lineProps} stroke={S.line} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <AnimatedPath
        animatedProps={trailProps}
        d={LATE_TRAIL.d}
        stroke={S.line}
        strokeWidth={LATE_TRAIL.width}
        strokeDasharray={[LATE_TRAIL.dash, LATE_TRAIL.dash]}
        strokeLinecap="round"
        fill="none"
      />
      <AnimatedLine
        animatedProps={stubProps}
        x1={CARD_STUB.x1}
        x2={CARD_STUB.x2}
        y1={CARD_STUB.y}
        y2={CARD_STUB.y}
        stroke={S.line}
        strokeWidth={CARD_STUB.width}
        strokeLinecap="round"
      />
    </Svg>
  );
};
