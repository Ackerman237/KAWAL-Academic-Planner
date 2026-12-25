import React from 'react';
import { View, type ViewStyle } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Line } from 'react-native-svg';
import { CLOCK_GONE, clockAngle, clockShow } from '../../../domain/splashStory.ts';
import { KAWAL_STORY as S } from '../../../theme/tokens.ts';
import { stageStyles as styles } from '../story.styles.ts';
import { SplashLayer, useClip } from './SplashLayer.tsx';

const TICKS = Array.from({ length: 12 }, (_, i) => {
  const a = (i * Math.PI) / 6;
  const inner = 156 - (i % 3 ? 8 : 18);
  return { x1: Math.sin(a) * 156, y1: -Math.cos(a) * 156, x2: Math.sin(a) * inner, y2: -Math.cos(a) * inner, w: i % 3 ? 4 : 6 };
});

const Hand: React.FC<{ time: SharedValue<number>; angle: (t: number) => number; length: number; width: number }> = ({
  time,
  angle,
  length,
  width,
}) => {
  const frame = (t: number): ViewStyle => {
    'worklet';
    return { transform: [{ rotate: `${angle(t).toFixed(1)}deg` }] };
  };
  return (
    <SplashLayer time={time} frame={frame} style={styles.fill}>
      <View style={[styles.hand, { width, height: length, marginLeft: -width / 2, borderRadius: width / 2 }]} />
    </SplashLayer>
  );
};

const minute = (t: number): number => {
  'worklet';
  return clockAngle(t);
};
const hour = (t: number): number => {
  'worklet';
  return clockAngle(t) / 12 + 215;
};

/** Jam besar di belakang Kayo: berputar panik, berhenti saat meledak, lalu mengikuti rencana. */
export const StoryClockFace: React.FC<{ time: SharedValue<number> }> = ({ time }) => {
  const clock = useClip(time, 0, CLOCK_GONE);
  const show = (t: number): ViewStyle => {
    'worklet';
    const p = clockShow(t);
    return { opacity: p[1], transform: [{ scale: p[0] }] };
  };
  return (
    <SplashLayer time={clock} frame={show} style={styles.clock}>
      <Svg width={352} height={352} viewBox="-176 -176 352 352">
        <Circle r={176} fill={S.clock.face} />
        {TICKS.map((k, i) => (
          <Line key={i} x1={k.x1} y1={k.y1} x2={k.x2} y2={k.y2} stroke={S.clock.mark} strokeWidth={k.w} strokeLinecap="round" />
        ))}
        <Circle r={11} fill={S.clock.mark} />
      </Svg>
      <Hand time={clock} angle={hour} length={88} width={11} />
      <Hand time={clock} angle={minute} length={126} width={7} />
    </SplashLayer>
  );
};
