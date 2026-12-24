import React, { useRef, useState } from 'react';
import { Pressable, Text, View, type ViewStyle } from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { BRAND } from '../../../config/brand.ts';
import { getProfile } from '../../../data/repositories/profileRepo.ts';
import {
  BUTTON_IN,
  CAPTIONS,
  CAPTION_SCENES,
  HOURS,
  HOURS_IN,
  HOURS_Y,
  STORY_LAYOUT as L,
  TAGLINE_IN,
  TAG_KINDS,
  TAG_X,
  ropeAt,
  tagPose,
} from '../../../domain/splashStory.ts';
import { SPLASH_FRAME, sample, type Key } from '../../../domain/splashTimeline.ts';
import { KAWAL_ALARM, KAWAL_SPACE, KAWAL_STORY as S } from '../../../theme/tokens.ts';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStoryTextStyles, storyStyles as styles } from '../story.styles.ts';
import { useHideNativeSplash } from '../useHideNativeSplash.ts';
import { useSplashSize } from '../useSplashSize.ts';
import { useStoryClock } from '../useStoryClock.ts';
import { SplashLayer } from './SplashLayer.tsx';
import { StoryExit } from './StoryExit.tsx';
import { StoryLogo } from './StoryLogo.tsx';
import { StoryRope } from './StoryRope.tsx';
import { StoryTags } from './StoryTags.tsx';
import { StoryRuler, StoryTools } from './StoryTools.tsx';
import type { SplashVariantProps } from './types.ts';

const CAPTION_KEYS = ['splash.capBusy', 'splash.capLate', 'splash.capKnot', 'splash.capSplit', 'splash.capPlan'] as const;

export interface SplashStoryProps extends SplashVariantProps {
  /** Diputar ulang dari Tentang: tombolnya "Tutup" dan "Putar lagi", bukan "Lewati" dan "Mulai". */
  replay?: boolean;
}

/** Cerita pembuka "benang kusut jadi garis lurus". Berhenti di tombol akhir. */
export const SplashStory: React.FC<SplashStoryProps> = ({ replay = false, onReveal, onFinish }) => {
  const { t } = useTranslation();
  const textStyles = useThemedStyles(createStoryTextStyles);
  const insets = useSafeAreaInsets();
  // Cerita memakai data yang baru diisi: nama panggilan dan jenjang.
  const [{ nickname, stage }] = useState(getProfile);
  const name = nickname.trim();
  const { width, height, onLayout } = useSplashSize();
  const hideNativeSplash = useHideNativeSplash();
  const { animate, time, exit, exiting, pause, resume, restart, step, leave } = useStoryClock(onReveal, onFinish);
  const held = useRef(false);

  const u = width / SPLASH_FRAME.w;
  const frameTop = (height - SPLASH_FRAME.h * u) / 2;
  const fy = (v: number) => frameTop + v * u;

  // Benang dihitung sekali per bingkai, dipakai semua ruas dan barang.
  const line = useDerivedValue(() => ropeAt(time.value));
  const poses = useDerivedValue(() => TAG_KINDS.map((_, i) => tagPose(i, time.value)));

  const rise = (keys: readonly Key[]) => (tt: number): ViewStyle => {
    'worklet';
    const v = sample(tt, keys);
    return { opacity: v[0]!, transform: [{ translateY: v[1]! * u }] };
  };
  const pop = (keys: readonly Key[]) => (tt: number): ViewStyle => {
    'worklet';
    const v = sample(tt, keys);
    return { opacity: v[0]!, transform: [{ scale: v[1]! }] };
  };
  const buttonStyle = useAnimatedStyle(() => {
    const v = sample(time.value, BUTTON_IN);
    return { opacity: v[0]!, transform: [{ translateY: v[1]! * u }] };
  });
  // Tautan di kanan atas hilang begitu tombol akhir muncul.
  const topStyle = useAnimatedStyle(() => ({ opacity: 1 - sample(time.value, BUTTON_IN)[0]! }));
  const pageStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: exit.value * (width + L.exitWave.reach * u * 2) }],
  }));

  const [ready, setReady] = useState(!animate);
  useAnimatedReaction(
    () => time.value >= BUTTON_IN[0]!.t,
    (now, before) => {
      if (now !== before) runOnJS(setReady)(now);
    }
  );
  const text = { allowFontScaling: false } as const;

  return (
    <View
      style={styles.root}
      pointerEvents={exiting ? 'none' : 'auto'}
      onLayout={(e) => {
        onLayout(e);
        hideNativeSplash();
      }}
    >
      <StatusBar style="light" backgroundColor={KAWAL_ALARM.screen.bg} />
      <Animated.View style={[styles.fill, pageStyle]}>
        <View style={styles.page} />
        <StoryExit u={u} />

        <StoryRope time={time} line={line} poses={poses} u={u} frameTop={frameTop} />
        <StoryRuler time={time} u={u} frameTop={frameTop} />
        <StoryTags poses={poses} u={u} frameTop={frameTop} school={stage !== 'college'} />

        {CAPTION_SCENES.map((scene, i) => (
          <SplashLayer key={scene} time={time} frame={rise(CAPTIONS[i]!)} style={[styles.centered, { top: fy(L.captionTop) }]}>
            <Text style={[textStyles.caption, { fontSize: S.captionSize * u }]} {...text}>
              {i === 0 && name ? t('splash.capBusyNamed', { name }) : t(CAPTION_KEYS[i]!)}
            </Text>
          </SplashLayer>
        ))}

        {HOURS.map((hour, i) => (
          <SplashLayer
            key={hour}
            time={time}
            frame={pop(HOURS_IN[i]!)}
            style={[styles.hourBox, { left: (TAG_X[i]! - 40) * u, width: 80 * u, top: fy(HOURS_Y) }]}
          >
            <Text style={[textStyles.hour, { fontSize: S.hourSize * u }]} {...text}>
              {hour}
            </Text>
          </SplashLayer>
        ))}

        <StoryLogo time={time} width={width} height={height} />
        <StoryTools time={time} u={u} frameTop={frameTop} />

        <SplashLayer time={time} frame={rise(TAGLINE_IN)} style={[styles.centered, { top: fy(L.taglineTop) }]}>
          <Text style={[textStyles.tagline, { fontSize: S.taglineSize * u }]} {...text}>
            {name && !replay ? t('splash.ready', { name }) : BRAND.tagline}
          </Text>
        </SplashLayer>

        <Pressable
          style={styles.fill}
          delayLongPress={200}
          onPressIn={() => {
            held.current = false;
          }}
          onLongPress={() => {
            held.current = true;
            pause();
          }}
          onPressOut={() => {
            if (held.current) resume();
          }}
          onPress={(e) => step(e.nativeEvent.pageX < width / 2 ? -1 : 1)}
        />

        <Animated.View
          // Sebelum terlihat, tombol tidak boleh menyerap ketukan.
          pointerEvents={ready ? 'box-none' : 'none'}
          style={[styles.centered, { top: fy(L.button.top) }, buttonStyle]}
        >
          <Pressable
            accessibilityRole="button"
            onPress={leave}
            style={[
              styles.button,
              { width: L.button.width * u, height: L.button.height * u, borderRadius: (L.button.height / 2) * u },
            ]}
          >
            <Text style={[textStyles.buttonText, { fontSize: S.buttonSize * u }]} {...text}>
              {t(replay ? 'splash.done' : 'splash.start')}
            </Text>
          </Pressable>
          {replay && animate && (
            <Pressable
              accessibilityRole="button"
              onPress={restart}
              hitSlop={KAWAL_SPACE.s12}
              style={{ marginTop: L.replayGap * u }}
            >
              <Text style={[textStyles.lowerLink, { fontSize: S.linkSize * u }]} {...text}>
                {t('splash.again')}
              </Text>
            </Pressable>
          )}
        </Animated.View>

        {animate && (
          <Animated.View style={[styles.topLink, { top: insets.top + KAWAL_SPACE.s8 }, topStyle]}>
            <Pressable accessibilityRole="button" onPress={leave} style={styles.skip} hitSlop={KAWAL_SPACE.s12}>
              <Text style={textStyles.skipText}>{t(replay ? 'splash.close' : 'splash.skip')}</Text>
            </Pressable>
          </Animated.View>
        )}
      </Animated.View>
    </View>
  );
};
