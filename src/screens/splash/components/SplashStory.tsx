import React, { useRef, useState } from 'react';
import { Pressable, Text, View, type ViewStyle } from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { BRAND } from '../../../config/brand.ts';
import {
  ARROW_SPOTS,
  ARROW_Y,
  BUTTON_IN,
  CAPTIONS,
  CAPTION_SCENES,
  HOURS,
  HOURS_FADE,
  HOURS_X,
  HOURS_Y,
  LATE_MARKS,
  LATE_SLOT,
  PULL_ARROWS,
  RING_GHOSTS,
  RING_GHOST_BOXES,
  SCENE_STARTS,
  STORY_END,
  STORY_LAYOUT as L,
  TAGLINE_IN,
} from '../../../domain/splashStory.ts';
import { SPLASH_FRAME, sample, type Key } from '../../../domain/splashTimeline.ts';
import { KAWAL_ALARM, KAWAL_SPACE, KAWAL_STORY as S } from '../../../theme/tokens.ts';
import { storyStyles as styles } from '../story.styles.ts';
import { useHideNativeSplash } from '../useHideNativeSplash.ts';
import { useSplashSize } from '../useSplashSize.ts';
import { useStoryClock } from '../useStoryClock.ts';
import { SplashLayer } from './SplashLayer.tsx';
import { StoryExit } from './StoryExit.tsx';
import { StoryLine } from './StoryLine.tsx';
import { StoryLogo } from './StoryLogo.tsx';
import { StoryTags } from './StoryTags.tsx';
import type { SplashVariantProps } from './types.ts';

const CAPTION_KEYS = ['splash.capBusy', 'splash.capLate', 'splash.capKnot', 'splash.capSplit', 'splash.capPlan'] as const;

const Segment: React.FC<{ time: SharedValue<number>; index: number }> = ({ time, index }) => {
  const from = SCENE_STARTS[index]!;
  const to = SCENE_STARTS[index + 1] ?? STORY_END;
  const fill = useAnimatedStyle(() => ({
    width: `${Math.min(1, Math.max(0, (time.value - from) / (to - from))) * 100}%`,
  }));
  return (
    <View style={styles.segment}>
      <View style={styles.segmentTrack} />
      <Animated.View style={[styles.segmentFill, fill]} />
    </View>
  );
};

/** Cerita pembuka "benang kusut jadi garis lurus" (22:5774). Berhenti di tombol Mulai. */
export const SplashStory: React.FC<SplashVariantProps> = ({ onReveal, onFinish }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width, height, onLayout } = useSplashSize();
  const hideNativeSplash = useHideNativeSplash();
  const { animate, time, exit, opacity, covered, pause, resume, step, leave } = useStoryClock(onReveal, onFinish);
  const held = useRef(false);

  const u = width / SPLASH_FRAME.w;
  const frameTop = (height - SPLASH_FRAME.h * u) / 2;
  const fy = (v: number) => frameTop + v * u;
  const headerTop = insets.top + KAWAL_SPACE.s8;

  const fade = (keys: readonly Key[]) => (tt: number): ViewStyle => {
    'worklet';
    return { opacity: sample(tt, keys)[0]! };
  };
  const rise = (keys: readonly Key[]) => (tt: number): ViewStyle => {
    'worklet';
    const v = sample(tt, keys);
    return { opacity: v[0]!, transform: [{ translateY: v[1]! * u }] };
  };
  const rootFade = useAnimatedStyle(() => ({ opacity: opacity.value }));
  // Tautan "Lewati" di atas hilang begitu tombol Mulai (dengan "Lewati"-nya sendiri) muncul.
  const topSkip = useAnimatedStyle(() => ({ opacity: 1 - sample(time.value, BUTTON_IN)[0]! }));

  const buttonStyle = useAnimatedStyle(() => {
    const v = sample(time.value, BUTTON_IN);
    return { opacity: v[0]!, transform: [{ translateY: v[1]! * u }] };
  });
  const [ready, setReady] = useState(!animate);
  useAnimatedReaction(
    () => time.value >= BUTTON_IN[0]!.t,
    (now, before) => {
      if (now !== before) runOnJS(setReady)(now);
    }
  );
  const text = { allowFontScaling: false } as const;

  return (
    <Animated.View
      style={[styles.root, rootFade]}
      pointerEvents="auto"
      onLayout={(e) => {
        onLayout(e);
        hideNativeSplash();
      }}
    >
      <StatusBar
        style={covered ? 'dark' : 'light'}
        backgroundColor={covered ? S.cream : KAWAL_ALARM.screen.bg}
      />
      {!covered && (
        <>
          <View style={styles.page} />
          <StoryLine time={time} top={frameTop} width={width} height={SPLASH_FRAME.h * u} />

          <SplashLayer
            time={time}
            frame={fade(LATE_MARKS)}
            style={[
              styles.slot,
              {
                left: LATE_SLOT.x * u,
                top: fy(LATE_SLOT.y),
                width: LATE_SLOT.w * u,
                height: LATE_SLOT.h * u,
                borderRadius: LATE_SLOT.r * u,
                borderWidth: Math.max(1, 2.4 * u),
              },
            ]}
          />
          <SplashLayer time={time} frame={fade(RING_GHOSTS)} style={styles.fill}>
            {RING_GHOST_BOXES.map((b) => (
              <View
                key={b.x}
                style={[
                  styles.ghost,
                  { left: b.x * u, top: fy(b.y), width: b.w * u, height: b.h * u, borderRadius: (b.w / 2) * u },
                ]}
              />
            ))}
          </SplashLayer>

          <StoryTags time={time} u={u} frameTop={frameTop} />

          {CAPTION_SCENES.map((scene, i) => (
            <SplashLayer
              key={scene}
              time={time}
              frame={fade(CAPTIONS[i]!)}
              style={[styles.centered, { top: Math.max(fy(L.captionTop), headerTop + S.headerHeight) }]}
            >
              <Text style={[styles.caption, { fontSize: S.captionSize * u }]} {...text}>
                {t(CAPTION_KEYS[i]!)}
              </Text>
            </SplashLayer>
          ))}

          <SplashLayer time={time} frame={fade(PULL_ARROWS)} style={styles.fill}>
            {ARROW_SPOTS.map((x, i) => (
              <Text
                key={x}
                style={[styles.arrow, styles.absolute, { left: x * u, top: fy(ARROW_Y), fontSize: S.arrowSize * u }]}
                {...text}
              >
                {i === 0 ? '<' : '>'}
              </Text>
            ))}
          </SplashLayer>
          <SplashLayer time={time} frame={fade(HOURS_FADE)} style={styles.fill}>
            {HOURS.map((hour, i) => (
              <Text
                key={hour}
                style={[styles.hour, styles.absolute, { left: HOURS_X[i]! * u, top: fy(HOURS_Y), fontSize: S.hourSize * u }]}
                {...text}
              >
                {hour}
              </Text>
            ))}
          </SplashLayer>

          <StoryLogo time={time} width={width} height={height} />

          <SplashLayer time={time} frame={rise(TAGLINE_IN)} style={[styles.centered, { top: fy(L.taglineTop) }]}>
            <Text style={[styles.tagline, { fontSize: S.taglineSize * u }]} {...text}>
              {BRAND.tagline}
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
              <Text style={[styles.buttonText, { fontSize: S.buttonSize * u }]} {...text}>
                {t(animate ? 'splash.start' : 'splash.next')}
              </Text>
            </Pressable>
            {animate && (
              <Pressable
                accessibilityRole="button"
                onPress={leave}
                hitSlop={KAWAL_SPACE.s12}
                style={{ marginTop: (L.skipTop - L.button.top - L.button.height) * u }}
              >
                <Text style={[styles.lowerSkip, { fontSize: S.skipSize * u }]} {...text}>
                  {t('splash.skip')}
                </Text>
              </Pressable>
            )}
          </Animated.View>
          {animate && (
            <View pointerEvents="box-none" style={[styles.header, { top: headerTop }]}>
              <View style={styles.progress}>
                {SCENE_STARTS.map((start, i) => (
                  <Segment key={start} time={time} index={i} />
                ))}
              </View>
              <Animated.View style={topSkip}>
                <Pressable accessibilityRole="button" onPress={leave} style={styles.skip}>
                  <Text style={styles.skipText}>{t('splash.skip')}</Text>
                </Pressable>
              </Animated.View>
            </View>
          )}
        </>
      )}
      <StoryExit exit={exit} u={u} width={width} height={height} />
    </Animated.View>
  );
};
