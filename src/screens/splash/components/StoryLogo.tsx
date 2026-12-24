import React from 'react';
import { View, type ViewStyle } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { logoWordLayout } from '../../../domain/logoWord.ts';
import { DAILY } from '../../../domain/splashDaily.ts';
import { CARD_POP, LOGO_IN, STORY_LAYOUT, STORY_LOGO, storyK, wordTime } from '../../../domain/splashStory.ts';
import { sample } from '../../../domain/splashTimeline.ts';
import { storyStyles as styles } from '../story.styles.ts';
import { LogoCardGroup, WordGroup } from './LogoToWord.tsx';
import { SplashLayer } from './SplashLayer.tsx';

export interface StoryLogoProps {
  time: SharedValue<number>;
  width: number;
  height: number;
}

/** Kartu kalender dengan centang yang jadi huruf K, lalu jadi kata KAWAL. */
export const StoryLogo: React.FC<StoryLogoProps> = ({ time, width, height }) => {
  const layout = logoWordLayout(width, height, STORY_LAYOUT.wordCenterY, STORY_LOGO);
  const card = (t: number) => {
    'worklet';
    const enter = sample(t, LOGO_IN);
    return {
      scale: enter[0]! * sample(t, CARD_POP)[0]! * sample(wordTime(t), DAILY.swallow)[0]!,
      opacity: enter[1]!,
      rings: 0,
      letter: 1,
    };
  };
  const wordFrame = (t: number): ViewStyle => {
    'worklet';
    return { transform: [{ scale: sample(wordTime(t), DAILY.grow)[0]! }] };
  };
  return (
    <>
      <SplashLayer time={time} frame={wordFrame} style={[styles.absolute, layout.wordBox]}>
        <WordGroup time={time} layout={layout} shape={storyK} clock={wordTime} />
      </SplashLayer>
      <View pointerEvents="none" style={[styles.absolute, layout.logoBox]}>
        <LogoCardGroup time={time} layout={layout} shape={storyK} card={card} />
      </View>
    </>
  );
};
