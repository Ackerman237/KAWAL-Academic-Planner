import React from 'react';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { STORY_LAYOUT } from '../../../domain/splashStory.ts';
import { KAWAL_STORY as S } from '../../../theme/tokens.ts';
import { storyStyles as styles } from '../story.styles.ts';

export interface StoryExitProps {
  exit: SharedValue<number>;
  u: number;
  width: number;
  height: number;
}

/** Keluar: garis kuning menyapu dari kiri dan membuka layar krem (22:6016). */
export const StoryExit: React.FC<StoryExitProps> = ({ exit, u, width, height }) => {
  const wave = STORY_LAYOUT.exitWave;
  const reach = wave.reach * 3 * u;
  const edge = width + reach;
  const total = edge + reach;
  const x = (v: number) => (edge + (v - 6) * 3 * u).toFixed(1);
  const y = (v: number) => ((v / wave.height) * height).toFixed(1);
  const curve =
    `L${x(6.48)} 0` +
    `C${x(-5.52)} ${y(64)} ${x(18.48)} ${y(114)} ${x(4.48)} ${y(164)}` +
    `C${x(-9.52)} ${y(214)} ${x(14.48)} ${y(244)} ${x(6.48)} ${y(286)}`;
  const edgeOnly = curve.replace('L', 'M');

  const style = useAnimatedStyle(() => ({ transform: [{ translateX: (exit.value - 1) * total }] }));

  return (
    <Animated.View pointerEvents="none" style={[styles.absolute, { left: 0, top: 0, width: total, height }, style]}>
      <Svg width={total} height={height}>
        <Path d={`M0 0${curve}L0 ${height}Z`} fill={S.cream} />
        <Path d={edgeOnly} stroke={S.line} strokeWidth={wave.width * u} fill="none" strokeLinecap="round" />
      </Svg>
    </Animated.View>
  );
};
