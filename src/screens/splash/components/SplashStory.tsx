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
import { getProfile } from '../../../data/repositories/profileRepo.ts';
import { clamp01, easeOut, kayoShadow, ring, smooth, springUp } from '../../../domain/kayo.ts';
import {
  BIG_LAND, BLOCKS, BURST, BUTTON_AT, CAMERA_REST, CAPTIONS, GREETINGS, LANDS, PEEK_AT, STORY_DUST, STORY_LAYOUT as L, STORY_LEAP,
  TAGLINE_AT, blockPose, storyCamera, storyKayo, storySink,
} from '../../../domain/splashStory.ts';
import { KAWAL_ALARM, KAWAL_SPACE } from '../../../theme/tokens.ts';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStoryTextStyles, stageStyles, storyStyles as styles } from '../story.styles.ts';
import { useHideNativeSplash } from '../useHideNativeSplash.ts';
import { useSplashSize } from '../useSplashSize.ts';
import { useStoryClock } from '../useStoryClock.ts';
import { KawalWord, WORD_BOX } from './KawalWord.tsx';
import { KayoBubble } from './KayoBubble.tsx';
import { KayoFigure } from './KayoFigure.tsx';
import { SplashDust } from './SplashDust.tsx';
import { SplashLayer, useClip } from './SplashLayer.tsx';
import { FloorShadow, SplashStage, StageGround, stageBox } from './SplashStage.tsx';
import { StoryBlocks } from './StoryBlocks.tsx';
import { StoryBlast, StoryConfetti } from './StoryBurst.tsx';
import { StoryCaption } from './StoryCaption.tsx';
import { StoryClockFace } from './StoryClockFace.tsx';
import { StoryExit } from './StoryExit.tsx';
import { StoryRail } from './StoryRail.tsx';
import type { SplashVariantProps } from './types.ts';

/** Ujung ekor balon di atas kepala Kayo saat berdiri di tombol. */
const GREETING_Y = 601;
const GREETING_SCALE = 0.78;

export interface SplashStoryProps extends SplashVariantProps {
  /** Diputar ulang dari Tentang: tombolnya "Selesai" dan "Putar lagi", bukan "Lewati" dan "Mulai". */
  replay?: boolean;
}

const kayoShade = (t: number): [number, number, number] => {
  'worklet';
  if ((t > 9.4 && t < 13.8) || t > STORY_LEAP.leap + 0.2) return [0, 0, 0];
  const p = kayoShadow(storyKayo(Math.min(t, STORY_LEAP.leap - 0.001)));
  return [p[0], p[1], p[2] * (1 - clamp01((t - STORY_LEAP.leap) / 0.2))];
};
const loomShade = (t: number): [number, number, number] => {
  'worklet';
  return [195, 150 * smooth((t - 1.9) / 0.5), 0.35 * smooth((t - 1.9) / 0.4) * (1 - smooth((t - 2.45) / 0.12))];
};
const blockShade = (index: number) => {
  const { x, w, land } = BLOCKS[index]!;
  const at = LANDS[land]!;
  return (t: number): [number, number, number] => {
    'worklet';
    const p = smooth((t - at + 0.5) / 0.5);
    return [x, w * 0.5 * p, t < BURST ? 0.55 * p : 0];
  };
};
const taskShade = blockShade(2);
const labShade = blockShade(1);
const worldFrame = (t: number): ViewStyle => {
  'worklet';
  const c = storyCamera(t);
  // Zoom bertumpu sedikit di atas lantai, 178 satuan di bawah tengah panggung.
  return { transform: [{ translateY: c[0] + 178 }, { scale: c[1] }, { translateY: -178 - c[2] }] };
};
const taglineFrame = (t: number): ViewStyle => {
  'worklet';
  const p = easeOut((t - TAGLINE_AT) / 0.45);
  return { opacity: p, transform: [{ translateY: 12 * (1 - p) }] };
};

/** Cerita pembuka: Kayo, jadwal yang menumpuk, dan hari yang tertata. Berhenti di tombol akhir. */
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
  const { u } = stageBox(width, height);

  // Sikap Kayo dan jadwalnya dihitung sekali per bingkai.
  const kayo = useDerivedValue(() => storyKayo(time.value));
  const before = useClip(time, 0, STORY_LEAP.leap);
  const cameraTime = useClip(time, 0, CAMERA_REST);
  const blocks = useDerivedValue(() => BLOCKS.map((_, i) => blockPose(i, before.value)));
  // Tertimbun: di belakang tumpukan. Sesudah meledak: di depan semuanya.
  const buried = useDerivedValue(() => time.value < BURST);
  const free = useDerivedValue(() => time.value >= BURST);
  const opening = useClip(time, 0, BURST + 0.1);
  const shadowTime = useClip(time, 0, STORY_LEAP.leap + 0.3);
  const endTime = useClip(time, TAGLINE_AT, PEEK_AT + 1.4);

  const buttonStyle = useAnimatedStyle(() => {
    const p = springUp((endTime.value - BUTTON_AT) / 0.6);
    if (p <= 0) return { opacity: 0 };
    // Tombolnya tertekan sedikit saat Kayo naik.
    return { opacity: 1, transform: [{ translateY: 5 * ring(endTime.value - PEEK_AT - 0.35, 18, 8) }, { scale: p }] };
  });
  // Tautan di kanan atas hilang begitu tombol akhir muncul.
  const topStyle = useAnimatedStyle(() => ({ opacity: 1 - clamp01((endTime.value - TAGLINE_AT) / 0.3) }));
  const pageStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: exit.value * (width + L.exitWave.reach * u * 2) }],
  }));

  const [ready, setReady] = useState(!animate);
  useAnimatedReaction(
    () => time.value >= BUTTON_AT + 0.2,
    (now, was) => {
      if (now !== was) runOnJS(setReady)(now);
    }
  );
  const captions = [
    name ? t('splash.capBusyNamed', { name }) : t('splash.capBusy'),
    t('splash.capAll'),
    t('splash.capSplit'),
    t('splash.capDone'),
  ];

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

        <SplashStage width={width} height={height}>
          <SplashLayer time={cameraTime} frame={worldFrame} style={stageStyles.fill}>
            <StoryClockFace time={time} />
            <StageGround time={time} sinkAt={STORY_LEAP.leap} sink={storySink} />
            <StoryBlast time={time} />
            <StoryRail time={time} />
            <FloorShadow time={opening} frame={loomShade} />
            <FloorShadow time={opening} frame={taskShade} />
            <FloorShadow time={opening} frame={labShade} />
            <FloorShadow time={shadowTime} frame={kayoShade} />
            <KayoFigure pose={kayo} shown={buried} />
            <StoryBlocks time={before} poses={blocks} school={stage !== 'college'} />
            <View style={stageStyles.peek}>
              <View style={stageStyles.peekInner}>
                <KayoFigure pose={kayo} shown={free} />
              </View>
            </View>
            <StoryConfetti time={time} />
            <SplashDust time={useClip(time, 0, BIG_LAND + 1)} bursts={STORY_DUST} />
            <View style={[stageStyles.absolute, WORD_BOX]}>
              <KawalWord time={time} leap={STORY_LEAP} />
            </View>
          </SplashLayer>

          {CAPTIONS.map((span, i) => (
            <StoryCaption key={span.from} time={time} from={span.from} to={span.to} text={captions[i]!} />
          ))}
          <SplashLayer time={endTime} frame={taglineFrame} style={stageStyles.tagline}>
            <Text style={textStyles.tagline} allowFontScaling={false}>
              {t('about.tagline')}
            </Text>
          </SplashLayer>
          {GREETINGS.map((span, i) => (
            <KayoBubble
              key={span.from}
              time={time}
              from={span.from}
              to={span.to}
              text={t(i ? 'splash.kayoStart' : 'splash.kayoHello')}
              y={GREETING_Y}
              scale={GREETING_SCALE}
            />
          ))}
        </SplashStage>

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

        <SplashStage width={width} height={height} pointerEvents="box-none">
          {/* Sebelum terlihat, tombol tidak boleh menyerap ketukan. */}
          <Animated.View pointerEvents={ready ? 'box-none' : 'none'} style={[stageStyles.buttonBox, buttonStyle]}>
            <Pressable accessibilityRole="button" onPress={leave} style={stageStyles.button}>
              <View style={stageStyles.buttonFace}>
                <Text style={textStyles.button} allowFontScaling={false}>
                  {t(replay ? 'splash.done' : 'splash.start')}
                </Text>
              </View>
            </Pressable>
            {replay && animate && (
              <Pressable accessibilityRole="button" onPress={restart} hitSlop={KAWAL_SPACE.s12}>
                <Text style={textStyles.link} allowFontScaling={false}>
                  {t('splash.again')}
                </Text>
              </Pressable>
            )}
          </Animated.View>
        </SplashStage>

        {animate && (
          <Animated.View
            pointerEvents={ready ? 'none' : 'auto'}
            style={[styles.topLink, { top: insets.top + KAWAL_SPACE.s8 }, topStyle]}
          >
            <Pressable accessibilityRole="button" onPress={leave} style={styles.skip} hitSlop={KAWAL_SPACE.s12}>
              <Text style={textStyles.skipText}>{t(replay ? 'splash.close' : 'splash.skip')}</Text>
            </Pressable>
          </Animated.View>
        )}
      </Animated.View>
    </View>
  );
};
