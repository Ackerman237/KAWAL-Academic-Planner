import React from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { ROPE_DRAW, ROPE_POINTS, ROPE_WIDTH } from '../../../domain/splashStory.ts';
import { sample } from '../../../domain/splashTimeline.ts';
import { storyStyles as styles } from '../story.styles.ts';

/** Panjang dasar satu ruas sebelum diskalakan. */
const BASE = 20;

interface SegmentProps {
  index: number;
  time: SharedValue<number>;
  line: SharedValue<number[]>;
  u: number;
  frameTop: number;
}

/** Satu ruas benang: hanya transform, supaya digambar GPU tanpa melukis ulang. */
const Segment: React.FC<SegmentProps> = ({ index, time, line, u, frameTop }) => {
  const thick = ROPE_WIDTH * u;
  const style = useAnimatedStyle(() => {
    const p = line.value;
    const x1 = p[index * 2]! * u;
    const y1 = frameTop + p[index * 2 + 1]! * u;
    const x2 = p[index * 2 + 2]! * u;
    const y2 = frameTop + p[index * 2 + 3]! * u;
    const look = sample(time.value, ROPE_DRAW);
    const drawn = index / (ROPE_POINTS - 1) < look[0]!;
    return {
      // Menipis, bukan memudar: ruas tembus pandang yang bertumpuk tampak putus-putus.
      opacity: drawn && look[1]! > 0.02 ? 1 : 0,
      transform: [
        { translateX: (x1 + x2) / 2 - BASE / 2 },
        { translateY: (y1 + y2) / 2 - thick / 2 },
        { rotate: `${Math.atan2(y2 - y1, x2 - x1)}rad` },
        // Sedikit lebih panjang agar sambungan antar ruas tidak bercelah.
        { scaleX: (Math.hypot(x2 - x1, y2 - y1) + thick * 0.8) / BASE },
        { scaleY: look[1]! },
      ],
    };
  });
  return <Animated.View style={[styles.segment, { width: BASE, height: thick, borderRadius: thick / 2 }, style]} />;
};

export interface StoryRopeProps {
  time: SharedValue<number>;
  line: SharedValue<number[]>;
  u: number;
  frameTop: number;
}

export const StoryRope: React.FC<StoryRopeProps> = (props) => (
  <View pointerEvents="none" style={styles.fill}>
    {Array.from({ length: ROPE_POINTS - 1 }, (_, i) => (
      <Segment key={i} index={i} {...props} />
    ))}
  </View>
);
