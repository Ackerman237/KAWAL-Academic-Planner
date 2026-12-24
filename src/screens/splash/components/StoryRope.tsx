import React from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedProps, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { ROPE_BAND, ROPE_DRAW, ROPE_POINTS, ROPE_WIDTH, type TagPose } from '../../../domain/splashStory.ts';
import { sample } from '../../../domain/splashTimeline.ts';
import { KAWAL_STORY as S } from '../../../theme/tokens.ts';
import { storyStyles as styles } from '../story.styles.ts';

const AnimatedPath = Animated.createAnimatedComponent(Path);
/** Kanvas digambar lebih kecil lalu diperbesar: gambar yang dikirim ke GPU tiap bingkai jauh lebih ringan. */
const DETAIL = 0.6;

export interface StoryRopeProps {
  time: SharedValue<number>;
  line: SharedValue<number[]>;
  poses: SharedValue<TagPose[]>;
  u: number;
  frameTop: number;
}

/**
 * Benang dan tali barang dalam satu kanvas. Banyak View kecil terlalu berat (tiap View
 * diperbarui sendiri), dan kanvasnya dibatasi setinggi daerah yang dilalui benang saja.
 */
export const StoryRope: React.FC<StoryRopeProps> = ({ time, line, poses, u, frameTop }) => {
  const threads = useAnimatedProps(() => {
    let d = '';
    for (const p of poses.value) {
      if (p.opacity < 0.3 || p.thread * u <= 1) continue;
      const x = p.x - Math.sin(p.angle) * p.thread;
      const y = p.y + Math.cos(p.angle) * p.thread;
      d += `M${p.x.toFixed(1)} ${p.y.toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    return { d: d || 'M0 0' };
  });
  const props = useAnimatedProps(() => {
    const p = line.value;
    const look = sample(time.value, ROPE_DRAW);
    const count = Math.floor(look[0]! * (ROPE_POINTS - 1)) + 1;
    let d = `M${p[0]!.toFixed(1)} ${p[1]!.toFixed(1)}`;
    for (let i = 1; i < count && i < ROPE_POINTS; i++) d += `L${p[i * 2]!.toFixed(1)} ${p[i * 2 + 1]!.toFixed(1)}`;
    return { d, strokeWidth: ROPE_WIDTH * look[1]!, strokeOpacity: look[1]! > 0.02 ? 1 : 0 };
  });
  const width = 390 * u;
  const height = ROPE_BAND.height * u;
  return (
    <View
      pointerEvents="none"
      style={[
        styles.band,
        {
          left: (width * (1 - DETAIL)) / 2,
          top: frameTop + ROPE_BAND.top * u + (height * (1 - DETAIL)) / 2,
          width: width * DETAIL,
          height: height * DETAIL,
          transform: [{ scale: 1 / DETAIL }],
        },
      ]}
    >
      <Svg width="100%" height="100%" viewBox={`0 ${ROPE_BAND.top} 390 ${ROPE_BAND.height}`}>
        <AnimatedPath animatedProps={threads} stroke={S.line} strokeWidth={2} fill="none" />
        <AnimatedPath animatedProps={props} stroke={S.line} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </Svg>
    </View>
  );
};
