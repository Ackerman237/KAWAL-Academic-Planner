import React from 'react';
import { Text, View, type ViewStyle } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { clamp01, smooth, springUp } from '../../../domain/kayo.ts';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStoryTextStyles, stageStyles as styles } from '../story.styles.ts';
import { SplashLayer, useClip } from './SplashLayer.tsx';

export interface StoryCaptionProps {
  time: SharedValue<number>;
  from: number;
  to: number;
  text: string;
}

/** Kalimat di atas panggung; katanya melompat masuk satu per satu. */
export const StoryCaption: React.FC<StoryCaptionProps> = ({ time, from, to, text }) => {
  const textStyles = useThemedStyles(createStoryTextStyles);
  const clock = useClip(time, from - 0.01, to + 0.25);
  const frame = (i: number) => (t: number): ViewStyle => {
    'worklet';
    const u = (t - from - i * 0.085) / 0.55;
    const p = springUp(u);
    const out = smooth((t - to) / 0.22);
    return {
      opacity: clamp01(u * 4) * (1 - out),
      transform: [{ translateY: 26 * (1 - p) - 14 * out }, { rotate: `${(1 - p) * 0.12}rad` }],
    };
  };
  return (
    <View pointerEvents="none" style={styles.caption}>
      {text.split(' ').map((word, i) => (
        <SplashLayer key={i} time={clock} frame={frame(i)}>
          <Text style={textStyles.caption} allowFontScaling={false}>
            {word}
          </Text>
        </SplashLayer>
      ))}
    </View>
  );
};
