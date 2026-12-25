import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, Text, View, type LayoutChangeEvent, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  FadeOut,
  interpolateColor,
  ReduceMotion,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Svg, { Path } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { clamp01, kayoShadow } from '../../../domain/kayo.ts';
import {
  OPENING as F, OPENING_DUST, OPENING_LEAP, STARS_FROM, STARS_TO, STAR_COUNT, openingKayo, openingShake, openingSink,
  starPose,
} from '../../../domain/splashOpening.ts';
import { createKayoSound, type KayoSound } from '../../../features/sound/kayoSound.ts';
import { KAWAL_ALARM, KAWAL_RADIUS, KAWAL_SPACE, KAWAL_STORY as S } from '../../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { onboardingRepo } from '../../../data/repositories/onboardingRepo.ts';
import { useHeroBox } from '../../onboarding/heroBox.ts';
import { createStoryTextStyles, stageStyles, storyStyles as styles } from '../story.styles.ts';
import { useHideNativeSplash } from '../useHideNativeSplash.ts';
import { useSplashClock } from '../useSplashClock.ts';
import { useSplashSize } from '../useSplashSize.ts';
import { KawalWord, WORD_BOX } from './KawalWord.tsx';
import { KayoBubble } from './KayoBubble.tsx';
import { KayoFigure } from './KayoFigure.tsx';
import { SplashDust } from './SplashDust.tsx';
import { SplashLayer, useClip } from './SplashLayer.tsx';
import { FloorShadow, SplashStage, StageGround, stageBox } from './SplashStage.tsx';
import type { SplashVariantProps } from './types.ts';
import { Wordmark } from './Wordmark.tsx';

const STATIC_HOLD_MS = 700;
const STATIC_FADE = FadeOut.duration(250).reduceMotion(ReduceMotion.Never);
const LIFT_EASE = Easing.bezierFn(0.5, 0, 0.2, 1);

const STAR_PATH = Array.from({ length: 10 }, (_, i) => {
  const a = (i * Math.PI) / 5;
  const r = i % 2 ? 4.25 : 8.5;
  return `${i ? 'L' : 'M'}${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`;
}).join('') + 'Z';

const kayoShade = (t: number): [number, number, number] => {
  'worklet';
  if (t > OPENING_LEAP.leap + 0.2) return [0, 0, 0];
  const p = kayoShadow(openingKayo(Math.min(t, OPENING_LEAP.leap - 0.001)));
  return [p[0], p[1], p[2] * (1 - clamp01((t - OPENING_LEAP.leap) / 0.2))];
};
const shakeFrame = (t: number): ViewStyle => {
  'worklet';
  return { transform: [{ translateY: openingShake(t) }] };
};

/** Bintang pusing; tiap bintang digambar di depan dan di belakang Kayo, bergantian terlihat. */
const Stars: React.FC<{ time: SharedValue<number>; back: boolean }> = ({ time, back }) => {
  const clock = useClip(time, STARS_FROM, STARS_TO);
  const frame = (i: number) => (t: number): ViewStyle => {
    'worklet';
    const p = starPose(i, t, 195);
    if (p[4] <= 0 || p[5] !== back) return { opacity: 0 };
    return { opacity: p[4], transform: [{ translateX: p[0] }, { translateY: p[1] }, { rotate: `${p[3]}rad` }, { scale: p[2] }] };
  };
  return (
    <>
      {Array.from({ length: STAR_COUNT }, (_, i) => (
        <SplashLayer key={i} time={clock} frame={frame(i)} style={stageStyles.star}>
          <Svg width={24} height={24} viewBox="-12 -12 24 24">
            <Path d={STAR_PATH} fill={S.star[i % 2]} stroke={S.star[i % 2]} strokeWidth={3} strokeLinejoin="round" />
          </Svg>
        </SplashLayer>
      ))}
    </>
  );
};

/**
 * Splash buka pertama: Kayo jatuh, pusing, menyapa, lalu jadi judul KAWAL di layar isian.
 * Halaman hijaunya berhenti jadi kepala langkah 1. Bila isian dilanjutkan dari langkah lain, halamannya
 * naik sampai habis dan katanya jadi judul kecil.
 */
export const SplashOpening: React.FC<SplashVariantProps> = ({ onReveal, onFinish }) => {
  const { t } = useTranslation();
  const textStyles = useThemedStyles(createStoryTextStyles);
  const insets = useSafeAreaInsets();
  const { width, height, onLayout } = useSplashSize();
  const { colors, hero, onboarding } = useTheme().theme.kawal;
  const { isDark } = useTheme().theme;
  const hideNativeSplash = useHideNativeSplash();
  const reduceMotion = useReducedMotion();
  const handleLayout = useCallback(
    (e: LayoutChangeEvent) => {
      onLayout(e);
      hideNativeSplash();
    },
    [onLayout, hideNativeSplash]
  );

  const [soundReady, setSoundReady] = useState(false);
  const { time, darkBar, animate, jump } = useSplashClock({
    total: F.total,
    reveal: F.reveal,
    settled: F.reveal - 0.05,
    darkUntil: F.darkUntil,
    staticHoldMs: STATIC_HOLD_MS,
    staticDarkBar: true,
    ready: soundReady,
    onReveal,
    onFinish,
  });
  const sound = useRef<KayoSound | null>(null);
  useEffect(() => {
    if (!animate) {
      setSoundReady(true);
      return undefined;
    }
    let alive = true;
    const track = createKayoSound('opening');
    sound.current = track;
    void track.begin().then(() => {
      if (alive) setSoundReady(true);
    });
    return () => {
      alive = false;
      track.release();
      sound.current = null;
    };
  }, [animate]);
  const [skipped, setSkipped] = useState(false);
  const skip = () => {
    if (time.value >= F.reveal) return;
    setSkipped(true);
    sound.current?.pause();
    jump(F.reveal - 0.02);
  };

  const kayo = useDerivedValue(() => openingKayo(time.value));
  const heroBox = useHeroBox();
  const [onHero] = useState(() => onboardingRepo.getDraft().step === 1);
  const stop = onHero ? heroBox.height : 0;
  const lift = useDerivedValue(() => LIFT_EASE(clamp01((time.value - F.lift) / F.liftTime)));
  const curtain = useAnimatedStyle(() => {
    const p = lift.value;
    const radius = KAWAL_RADIUS.lg * Math.min(1, p * 5);
    return { height: height + (stop - height) * p, borderBottomLeftRadius: radius, borderBottomRightRadius: radius, backgroundColor: interpolateColor(p, [0, 1], [KAWAL_ALARM.screen.bg, onHero ? hero.bg : KAWAL_ALARM.screen.bg]) };
  });

  // Kata KAWAL naik dan mengecil tepat jadi judul di layar isian.
  const box = stageBox(width, height);
  const wordY = box.top + (WORD_BOX.top + WORD_BOX.height / 2) * box.u;
  // Panggungnya mulai dari balik bilah status, sedangkan judul diukur dari bawahnya.
  const headY = onHero ? heroBox.wordY : insets.top + onboarding.wordmarkCenterY;
  const headScale = (onHero ? heroBox.wordWidth : onboarding.wordmarkWidth) / (WORD_BOX.width * box.u);
  const half = (WORD_BOX.height * box.u) / 4;
  const wordStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: ((headY - wordY) / box.u) * lift.value },
      { scale: 1 + (headScale - 1) * lift.value },
    ],
  }));
  /** 0 = kata masih di atas hijau, 1 = tepi halaman sudah melewatinya. */
  const crossed = useDerivedValue(() => {
    if (onHero) return 0;
    const p = lift.value;
    const h = half * (1 + (headScale - 1) * p);
    return clamp01((wordY + (headY - wordY) * p + h - height * (1 - p)) / (h * 2));
  });
  const lightWord = useAnimatedStyle(() => ({ opacity: 1 - crossed.value }));
  const darkWord = useAnimatedStyle(() => ({ opacity: crossed.value }));
  const linkTime = useClip(time, F.k, F.k + 0.3);
  const linkStyle = useAnimatedStyle(() => ({ opacity: 1 - (linkTime.value - F.k) / 0.3 }));

  return (
    <Animated.View style={styles.root} onLayout={handleLayout} exiting={reduceMotion ? STATIC_FADE : undefined}>
      <StatusBar style={darkBar || isDark ? 'light' : 'dark'} backgroundColor={darkBar ? KAWAL_ALARM.screen.bg : colors.bg} />
      <Animated.View style={[styles.curtain, curtain]}>
        <SplashStage width={width} height={height}>
          <SplashLayer time={useClip(time, F.crash, F.up + 1)} frame={shakeFrame} style={stageStyles.fill}>
            <StageGround time={time} sinkAt={OPENING_LEAP.leap} sink={openingSink} />
            <FloorShadow time={useClip(time, 0, OPENING_LEAP.leap + 0.3)} frame={kayoShade} />
            <Stars time={time} back />
            <KayoFigure pose={kayo} />
            <Stars time={time} back={false} />
            <SplashDust time={useClip(time, 0, F.up + 1)} bursts={OPENING_DUST} />
            <KayoBubble time={time} from={F.hello} to={F.duty - 0.12} text={t('splash.kayoHello')} />
            <KayoBubble time={time} from={F.duty} to={F.quiet - 0.1} text={t('splash.kayoDuty')} />
          </SplashLayer>
        </SplashStage>
      </Animated.View>
      <SplashStage width={width} height={height}>
        <Animated.View style={[stageStyles.absolute, WORD_BOX, wordStyle]}>
          <Animated.View style={[stageStyles.fill, lightWord]}>
            <KawalWord time={time} leap={OPENING_LEAP} />
          </Animated.View>
          <Animated.View style={[stageStyles.fill, darkWord]}>
            <Wordmark width={WORD_BOX.width} color={colors.primary} />
          </Animated.View>
        </Animated.View>
      </SplashStage>
      {animate && !skipped && (
        <Animated.View style={[styles.topLink, { top: insets.top + KAWAL_SPACE.s8 }, linkStyle]}>
          <Pressable accessibilityRole="button" onPress={skip} style={styles.skip} hitSlop={KAWAL_SPACE.s12}>
            <Text style={textStyles.skipText}>{t('splash.skip')}</Text>
          </Pressable>
        </Animated.View>
      )}
    </Animated.View>
  );
};
