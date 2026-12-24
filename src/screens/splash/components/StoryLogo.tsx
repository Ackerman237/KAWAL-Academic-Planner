import React from 'react';
import { Text, View, type ViewStyle } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { LogoCard, LogoLetter, LogoRings } from '../../../components/ui/kawal/AppLogo.tsx';
import { kFlight, letterPivot, logoWordLayout } from '../../../domain/logoWord.ts';
import { DAILY } from '../../../domain/splashDaily.ts';
import { DAILY_OFFSET, DAY_TO_LETTER, LOGO_IN, RINGS_IN, STORY_LAYOUT } from '../../../domain/splashStory.ts';
import { sample } from '../../../domain/splashTimeline.ts';
import { KAWAL_STORY as S } from '../../../theme/tokens.ts';
import { storyStyles as styles } from '../story.styles.ts';
import { SplashLayer, pivot } from './SplashLayer.tsx';
import { WordGlyph } from './WordGlyph.tsx';

export interface StoryLogoProps {
  time: SharedValue<number>;
  width: number;
  height: number;
}

/** Kartu kalender jadi logo (angka hari ini jadi huruf K), lalu jadi kata KAWAL. */
export const StoryLogo: React.FC<StoryLogoProps> = ({ time, width, height }) => {
  const layout = logoWordLayout(width, height, STORY_LAYOUT.wordCenterY);
  const { u, logoBox, logoW, cardCenterDy, k, wordSize, wordBox } = layout;

  const cardFrame = (t: number): ViewStyle => {
    'worklet';
    const enter = sample(t, LOGO_IN);
    const out = sample(t - DAILY_OFFSET, DAILY.cardOut);
    return {
      opacity: enter[1]! * out[1]!,
      transform: pivot(0, cardCenterDy, [{ scale: enter[0]! * out[0]! }]),
    };
  };
  const ringsFrame = (t: number): ViewStyle => {
    'worklet';
    const enter = sample(t, RINGS_IN);
    const v = sample(t - DAILY_OFFSET, DAILY.rings);
    return { opacity: enter[1]! * v[1]!, transform: [{ translateY: (enter[0]! + v[0]!) * u }] };
  };
  const dayFrame = (t: number): ViewStyle => {
    'worklet';
    return { opacity: sample(t, DAY_TO_LETTER)[0]! * sample(t, LOGO_IN)[1]! };
  };
  const inkFrame = (t: number): ViewStyle => {
    'worklet';
    return {
      opacity: sample(t, DAY_TO_LETTER)[1]! * (1 - sample(t - DAILY_OFFSET, DAILY.yellow)[0]!),
      transform: pivot(0, cardCenterDy, [{ scale: sample(t - DAILY_OFFSET, DAILY.stamp)[0]! }]),
    };
  };
  const wordFrame = (t: number): ViewStyle => {
    'worklet';
    return { transform: [{ scale: sample(t - DAILY_OFFSET, DAILY.grow)[0]! }] };
  };
  const kFrame = (t: number): ViewStyle => {
    'worklet';
    const f = kFlight(sample(t - DAILY_OFFSET, DAILY.place)[0]!, k);
    return {
      opacity: sample(t - DAILY_OFFSET, DAILY.yellow)[0]!,
      transform: [
        { translateX: f.x },
        { translateY: f.y },
        ...pivot(k.dx, k.dy, [{ scale: f.scale }]),
      ] as ViewStyle['transform'],
    };
  };
  const letterFrame = (i: number) => {
    const at = letterPivot(i + 1, layout);
    return (t: number): ViewStyle => {
      'worklet';
      const v = sample(t - DAILY_OFFSET, DAILY.letters[i]!);
      return {
        opacity: v[0]!,
        transform: [
          { translateY: v[1]! * wordSize },
          ...pivot(at.dx, at.dy, [{ scaleX: v[2]! }, { scaleY: v[3]! }]),
        ] as ViewStyle['transform'],
      };
    };
  };

  const layer = (frame: (t: number) => ViewStyle, child: React.ReactNode) => (
    <SplashLayer time={time} frame={frame} style={styles.fill}>
      {child}
    </SplashLayer>
  );
  const glyph = (index: number) => (
    <WordGlyph index={index} width={wordBox.width} height={wordBox.height} color={S.line} />
  );

  return (
    <>
      <View pointerEvents="none" style={[styles.absolute, logoBox]}>
        {layer(cardFrame, <LogoCard width={logoW} />)}
        {layer(ringsFrame, <LogoRings width={logoW} />)}
        {layer(
          dayFrame,
          <View style={styles.dayBox}>
            <Text style={[styles.day, { fontSize: S.daySize * u }]} allowFontScaling={false}>
              {new Date().getDate()}
            </Text>
          </View>
        )}
        {layer(inkFrame, <LogoLetter width={logoW} tone="ink" />)}
      </View>
      <SplashLayer time={time} frame={wordFrame} style={[styles.absolute, wordBox]}>
        {layer(kFrame, glyph(0))}
        {[0, 1, 2, 3].map((i) => (
          <React.Fragment key={i}>{layer(letterFrame(i), glyph(i + 1))}</React.Fragment>
        ))}
      </SplashLayer>
    </>
  );
};
