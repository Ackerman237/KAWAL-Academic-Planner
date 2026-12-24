import React from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { LOGO } from '../../../domain/logoMark.ts';
import { CHECK_DRAW, CHECK_POP, CHECK_TO_LETTER } from '../../../domain/splashStory.ts';
import { sample } from '../../../domain/splashTimeline.ts';
import { storyStyles as styles } from '../story.styles.ts';

/** Dua goresan centang, satuan kartu logo (sama dengan `LOGO`). */
const STROKES = [
  { from: [25, 66], to: [45, 86] },
  { from: [45, 86], to: [80, 46] },
] as const;
const THICK = 15;
/** Panjang dasar goresan sebelum diskalakan. */
const BASE = 20;

interface StrokeProps {
  index: 0 | 1;
  time: SharedValue<number>;
  unit: number;
}

const Stroke: React.FC<StrokeProps> = ({ index, time, unit }) => {
  const { from, to } = STROKES[index];
  const thick = THICK * unit;
  const style = useAnimatedStyle(() => {
    const p = sample(time.value, CHECK_DRAW)[index]!;
    const dx = (to[0] - from[0]) * unit * p;
    const dy = (to[1] - from[1]) * unit * p;
    return {
      opacity: p > 0 ? 1 : 0,
      transform: [
        { translateX: from[0] * unit + dx / 2 - BASE / 2 },
        { translateY: from[1] * unit + dy / 2 - thick / 2 },
        { rotate: `${Math.atan2(to[1] - from[1], to[0] - from[0])}rad` },
        { scaleX: (Math.hypot(dx, dy) + thick) / BASE },
      ],
    };
  });
  return <Animated.View style={[styles.checkBar, { width: BASE, height: thick, borderRadius: thick / 4 }, style]} />;
};

/** Centang besar "tuntas" di kartu logo, sebelum menjadi huruf K. */
export const StoryCheck: React.FC<{ time: SharedValue<number>; width: number }> = ({ time, width }) => {
  const unit = width / LOGO.width;
  const style = useAnimatedStyle(() => ({
    opacity: sample(time.value, CHECK_TO_LETTER)[0]!,
    transform: [{ scale: sample(time.value, CHECK_POP)[0]! }],
  }));
  return (
    <Animated.View style={[styles.fill, style]}>
      <View style={styles.fill}>
        <Stroke index={0} time={time} unit={unit} />
        <Stroke index={1} time={time} unit={unit} />
      </View>
    </Animated.View>
  );
};
