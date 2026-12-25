import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { FLOOR_Y } from '../../../domain/kayo.ts';
import { SPLASH_FRAME } from '../../../domain/splashTimeline.ts';
import { stageStyles as styles } from '../story.styles.ts';
import { SplashLayer, useClip } from './SplashLayer.tsx';

/** Tinggi yang harus selalu muat, supaya tombol tidak keluar dari layar pendek. */
const SAFE_HEIGHT = 770;

export interface StageBox {
  /** Piksel per satuan bingkai. */
  u: number;
  left: number;
  top: number;
}

export function stageBox(width: number, height: number): StageBox {
  const u = Math.min(width / SPLASH_FRAME.w, height / SAFE_HEIGHT);
  return { u, left: (width - SPLASH_FRAME.w * u) / 2, top: (height - SPLASH_FRAME.h * u) / 2 };
}

export interface SplashStageProps {
  width: number;
  height: number;
  pointerEvents?: 'none' | 'box-none';
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/** Bingkai 390 x 844 yang diskalakan ke layar; isinya cukup memakai satuan bingkai. */
export const SplashStage: React.FC<SplashStageProps> = ({ width, height, pointerEvents = 'none', children }) => (
  <View
    pointerEvents={pointerEvents}
    style={[
      styles.stage,
      {
        left: (width - SPLASH_FRAME.w) / 2,
        top: (height - SPLASH_FRAME.h) / 2,
        transform: [{ scale: stageBox(width, height).u }],
      },
    ]}
  >
    {children}
  </View>
);

export interface StageGroundProps {
  time: SharedValue<number>;
  /** Kapan mulai turun, dan sejauh apa. */
  sinkAt: number;
  sink: (t: number) => number;
}

/** Lantai melengkung; muncul halus di awal, turun keluar layar saat Kayo jadi logo. */
export const StageGround: React.FC<StageGroundProps> = ({ time, sinkAt, sink }) => {
  const appear = (t: number): ViewStyle => {
    'worklet';
    return { opacity: t / 0.2 };
  };
  const frame = (t: number): ViewStyle => {
    'worklet';
    return { top: FLOOR_Y + sink(t) };
  };
  return (
    <SplashLayer time={useClip(time, 0, 0.2)} frame={appear} style={styles.fill}>
      <SplashLayer time={useClip(time, sinkAt, sinkAt + 0.6)} frame={frame} style={styles.ground} />
    </SplashLayer>
  );
};
export interface FloorShadowProps {
  time: SharedValue<number>;
  /** [x, setengah lebar, opacity] */
  frame: (t: number) => [number, number, number];
}

export const FloorShadow: React.FC<FloorShadowProps> = ({ time, frame }) => {
  const layer = (t: number): ViewStyle => {
    'worklet';
    const p = frame(t);
    if (p[2] <= 0) return { opacity: 0 };
    return { opacity: p[2], transform: [{ translateX: p[0] }, { scaleX: Math.max(0.01, p[1] / 7) }] };
  };
  return <SplashLayer time={time} frame={layer} style={styles.floorShadow} />;
};
