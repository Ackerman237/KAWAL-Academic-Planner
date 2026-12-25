import React from 'react';
import { Text, type ViewStyle } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { clamp01, springUp } from '../../../domain/kayo.ts';
import { ARRIVE, BLOCKS, HOPS, RAIL_GONE, railPose, rowY } from '../../../domain/splashStory.ts';
import { KAWAL_STORY as S } from '../../../theme/tokens.ts';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStoryTextStyles, stageStyles as styles } from '../story.styles.ts';
import { SplashLayer, useClip } from './SplashLayer.tsx';

/** Rel waktu di kiri baris hari: jam muncul bersama barisnya, menguning sesudah tuntas. */
export const StoryRail: React.FC<{ time: SharedValue<number> }> = ({ time }) => {
  const textStyles = useThemedStyles(createStoryTextStyles);
  const clock = useClip(time, ARRIVE[0] - 0.4, RAIL_GONE);
  const show = (t: number): ViewStyle => {
    'worklet';
    return { opacity: railPose(t)[0] };
  };
  const track = (t: number): ViewStyle => {
    'worklet';
    return { transform: [{ scaleY: Math.max(0.001, railPose(t)[1]) }] };
  };
  const done = (t: number): ViewStyle => {
    'worklet';
    return { transform: [{ scaleY: Math.max(0.001, railPose(t)[2]) }] };
  };
  const dot = (i: number) => (t: number): ViewStyle => {
    'worklet';
    const p = springUp((t - ARRIVE[i]!) / 0.45);
    if (p <= 0) return { opacity: 0 };
    return {
      opacity: 1,
      backgroundColor: t > HOPS[i]! ? S.line : S.railDot,
      transform: [{ scale: ((6 + 3 * springUp((t - HOPS[i]!) / 0.4)) * p) / 9 }],
    };
  };
  const hour = (i: number) => (t: number): ViewStyle => {
    'worklet';
    const p = springUp((t - ARRIVE[i]!) / 0.45);
    return { opacity: clamp01(p), transform: [{ translateY: 14 * (1 - p) }] };
  };
  return (
    <SplashLayer time={clock} frame={show} style={styles.fill}>
      <SplashLayer time={clock} frame={track} style={[styles.rail, styles.railTrack]} />
      <SplashLayer time={clock} frame={done} style={[styles.rail, styles.railDone]} />
      {BLOCKS.map((block, i) => (
        <React.Fragment key={block.kind}>
          <SplashLayer time={clock} frame={dot(i)} style={[styles.railDot, { top: rowY(i) - 9 }]} />
          <SplashLayer time={clock} frame={hour(i)} style={[styles.railTime, { top: rowY(i) - 12 }]}>
            <Text style={textStyles.time} allowFontScaling={false}>
              {block.time}
            </Text>
          </SplashLayer>
        </React.Fragment>
      ))}
    </SplashLayer>
  );
};
