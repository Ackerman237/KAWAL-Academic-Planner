import React from 'react';
import type { ViewStyle } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import Svg, { Circle, G, Line, Polygon, Rect } from 'react-native-svg';
import { sample } from '../../../domain/splashTimeline.ts';
import { STORY, STORY_LAYOUT } from '../../../domain/splashStory.ts';
import { SPLASH_COLORS as C, styles } from '../splash.styles.ts';
import { SplashLayer, pivot } from './SplashLayer.tsx';
import { K_ARMS, K_DOT, K_STEM, K_TICKS } from './SplashKMark.tsx';

export interface StoryEmblemProps {
  time: SharedValue<number>;
  left: number;
  top: number;
  /** Sisi kotak emblem dalam piksel. */
  size: number;
}

const E = STORY_LAYOUT.emblem;

/**
 * Emblem KAWAL (logo arah 1: K penggaris di kotak biru) yang dirakit di akhir cerita.
 * Tiap bagian satu lapisan sendiri supaya transformnya berjalan di UI thread.
 */
export const StoryEmblem: React.FC<StoryEmblemProps> = ({ time, left, top, size }) => {
  const k = size / E.span;
  // Jarak poros dari pusat kotak emblem, dalam piksel (pusat viewBox = origin + span/2).
  const mid = E.origin + E.span / 2;
  const off = (v: number) => (v - mid) * k;
  const baseX = off(496);
  const armsX = off(360);
  const armsY = off(504.2);
  const dotX = off(K_DOT.cx);
  const ringY = off(K_DOT.cy);
  const dotY = off(K_DOT.cy + K_DOT.r);
  const box = [styles.absolute, { left, top, width: size, height: size }];
  const svg = (children: React.ReactNode) => (
    <Svg width={size} height={size} viewBox={E.viewBox}>
      {children}
    </Svg>
  );

  const shadowFrame = (t: number): ViewStyle => {
    'worklet';
    const v = sample(t, STORY.shadow);
    return { opacity: v[0]!, transform: [{ translateX: v[1]! * k }, { translateY: v[2]! * k }] };
  };
  const baseFrame = (t: number): ViewStyle => {
    'worklet';
    const v = sample(t, STORY.base);
    return { transform: pivot(baseX, baseX, [{ scale: v[0]! }, { rotate: `${v[1]!}deg` }]) };
  };
  const stemFrame = (t: number): ViewStyle => {
    'worklet';
    return { opacity: sample(t, STORY.stem)[0]! };
  };
  const armsFrame = (t: number): ViewStyle => {
    'worklet';
    const v = sample(t, STORY.arms);
    return {
      opacity: v[0]!,
      transform: pivot(armsX, armsY, [{ rotate: `${v[1]!}deg` }, { scale: v[2]! }]),
    };
  };
  const ringFrame = (t: number): ViewStyle => {
    'worklet';
    const v = sample(t, STORY.ring);
    return { opacity: v[0]!, transform: pivot(dotX, ringY, [{ scale: v[1]! }]) };
  };
  const dotFrame = (t: number): ViewStyle => {
    'worklet';
    const v = sample(t, STORY.dot);
    return {
      opacity: sample(t, STORY.dotOpacity)[0]!,
      transform: [
        { translateY: v[0]! * k },
        ...pivot(dotX, dotY, [{ scaleX: v[1]! }, { scaleY: v[2]! }]),
      ] as ViewStyle['transform'],
    };
  };

  return (
    <>
      <SplashLayer time={time} frame={shadowFrame} style={box}>
        {svg(<Rect x={98} y={98} width={844} height={844} rx={182} fill={C.ink} />)}
      </SplashLayer>
      <SplashLayer time={time} frame={baseFrame} style={box}>
        {svg(
          <Rect
            x={74}
            y={74}
            width={844}
            height={844}
            rx={182}
            fill={C.periwinkle}
            stroke={C.ink}
            strokeWidth={20}
          />
        )}
      </SplashLayer>
      <SplashLayer time={time} frame={stemFrame} style={box}>
        {svg(
          <>
            <Rect
              x={K_STEM.x}
              y={K_STEM.y}
              width={K_STEM.w}
              height={K_STEM.h}
              rx={K_STEM.rx}
              fill={C.primary}
              stroke={C.ink}
              strokeWidth={22}
            />
            <G stroke={C.ink} strokeWidth={16} strokeLinecap="round">
              {K_TICKS.map((y) => (
                <Line key={y} x1={242} y1={y} x2={306} y2={y} />
              ))}
            </G>
          </>
        )}
      </SplashLayer>
      <SplashLayer
        time={time}
        frame={armsFrame}
        style={box}
      >
        {svg(
          <Polygon
            points={K_ARMS}
            fill={C.white}
            stroke={C.ink}
            strokeWidth={22}
            strokeLinejoin="round"
          />
        )}
      </SplashLayer>
      <SplashLayer
        time={time}
        frame={ringFrame}
        style={box}
      >
        {svg(<Circle cx={K_DOT.cx} cy={K_DOT.cy} r={K_DOT.r} fill="none" stroke={C.coral} strokeWidth={10} />)}
      </SplashLayer>
      <SplashLayer
        time={time}
        frame={dotFrame}
        style={box}
      >
        {svg(
          <Circle cx={K_DOT.cx} cy={K_DOT.cy} r={K_DOT.r} fill={C.coral} stroke={C.ink} strokeWidth={20} />
        )}
      </SplashLayer>
    </>
  );
};
