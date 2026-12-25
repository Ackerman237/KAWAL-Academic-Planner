import React from 'react';
import { Text, View, type ViewStyle } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { bubblePose, clamp01, easeOut, springUp } from '../../../domain/kayo.ts';
import { SPLASH_FRAME } from '../../../domain/splashTimeline.ts';
import { KAWAL_STORY as S } from '../../../theme/tokens.ts';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStoryTextStyles, stageStyles as styles } from '../story.styles.ts';
import { SplashLayer, useClip } from './SplashLayer.tsx';

export interface KayoBubbleProps {
  time: SharedValue<number>;
  from: number;
  to: number;
  /** Kata di antara tanda bintang disorot kuning. */
  text: string;
  /** Ujung ekornya, satuan bingkai. */
  x?: number;
  y?: number;
  scale?: number;
}

const HEIGHT = 76;
const PIVOT = HEIGHT / 2;

/** Balon kata Kayo: tumbuh dari ekornya, katanya muncul bergiliran. */
export const KayoBubble: React.FC<KayoBubbleProps> = ({ time, from, to, text, x = 195, y = 470, scale = 1 }) => {
  const textStyles = useThemedStyles(createStoryTextStyles);
  const clock = useClip(time, from - 0.01, to + 0.2);
  const frame = (t: number): ViewStyle => {
    'worklet';
    const p = bubblePose(t, from, to);
    if (p[0] <= 0.01) return { opacity: 0 };
    return {
      opacity: 1,
      transform: [{ translateY: PIVOT }, { scale: p[0] * scale }, { rotate: `${p[1]}rad` }, { translateY: -PIVOT }],
    };
  };
  const wordFrame = (i: number) => (t: number): ViewStyle => {
    'worklet';
    const p = springUp((t - from - 0.1 - i * 0.1) / 0.4);
    return { opacity: clamp01(p * 2), transform: [{ translateY: 12 * (1 - p) }, { scale: 0.7 + 0.3 * p }] };
  };
  const markFrame = (t: number): ViewStyle => {
    'worklet';
    return { transform: [{ scaleX: Math.max(0.001, easeOut((t - from - 0.35) / 0.25)) }] };
  };
  return (
    <SplashLayer
      time={clock}
      frame={frame}
      style={[styles.bubble, { left: x - SPLASH_FRAME.w / 2, top: y - HEIGHT, height: HEIGHT }]}
    >
      <View style={styles.bubbleShade}>
        <View style={styles.bubbleFace}>
          {text.split(' ').map((word, i) => {
            const marked = word.startsWith('*');
            return (
              <SplashLayer key={i} time={clock} frame={wordFrame(i)}>
                {marked && <SplashLayer time={clock} frame={markFrame} style={styles.bubbleMark} />}
                <Text style={textStyles.bubble} allowFontScaling={false}>
                  {marked ? word.replace(/\*/g, '') : word}
                </Text>
              </SplashLayer>
            );
          })}
        </View>
      </View>
      <View style={styles.bubbleTail}>
        <Svg width={30} height={28} viewBox="-15 -25 30 28">
          <Path d="M-13 -24Q-3 -10 -1 1Q9 -8 14 -24Z" fill={S.paper} />
        </Svg>
      </View>
    </SplashLayer>
  );
};
