import React from 'react';
import { Text, View, type ViewStyle } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { TAG_HEIGHT, TAG_KINDS, TAG_TRACKS, type TagKind } from '../../../domain/splashStory.ts';
import { sample } from '../../../domain/splashTimeline.ts';
import { KAWAL_STORY as S } from '../../../theme/tokens.ts';
import { storyStyles as styles } from '../story.styles.ts';
import { SplashLayer, pivot } from './SplashLayer.tsx';

const LABELS = {
  quiz: 'splash.tagQuiz',
  practicum: 'splash.tagPracticum',
  task: 'splash.tagTask',
  meeting: 'splash.tagMeeting',
} as const satisfies Record<TagKind, string>;

export interface StoryTagsProps {
  time: SharedValue<number>;
  u: number;
  frameTop: number;
}

/** Tag jadwal hiasan yang menggantung, terlepas, lalu tertata (bukan data pengguna). */
export const StoryTags: React.FC<StoryTagsProps> = ({ time, u, frameTop }) => {
  const { t } = useTranslation();
  const height = TAG_HEIGHT * u;

  const frame = (index: number) => {
    const keys = TAG_TRACKS[index]!;
    return (tt: number): ViewStyle => {
      'worklet';
      const v = sample(tt, keys);
      const width = v[3]! * u;
      return {
        width,
        opacity: v[4]!,
        // Figma memutar tag pada pojok kiri atasnya.
        transform: [
          { translateX: v[0]! * u },
          { translateY: v[1]! * u },
          ...pivot(-width / 2, -height / 2, [{ rotate: `${v[2]!}deg` }]),
        ] as ViewStyle['transform'],
      };
    };
  };

  return (
    <>
      {TAG_KINDS.map((kind, i) => (
        <SplashLayer
          key={i}
          time={time}
          frame={frame(i)}
          style={[styles.tag, { left: 0, top: frameTop, height, borderRadius: S.tagRadius * u, backgroundColor: S.tag[kind] }]}
        >
          <View
            style={[
              styles.tagDot,
              {
                left: S.tagDotLeft * u,
                width: S.tagDotSize * u,
                height: S.tagDotSize * u,
                borderRadius: (S.tagDotSize * u) / 2,
              },
            ]}
          />
          <Text
            style={[styles.tagText, { marginLeft: S.tagTextLeft * u, fontSize: S.tagTextSize * u }]}
            numberOfLines={1}
            allowFontScaling={false}
          >
            {t(LABELS[kind])}
          </Text>
        </SplashLayer>
      ))}
    </>
  );
};
