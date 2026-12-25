import React, { useCallback, useEffect, useRef, useState } from 'react';
import { type LayoutChangeEvent, type ViewStyle } from 'react-native';
import Animated, { FadeOut, ReduceMotion, interpolateColor, runOnJS, useAnimatedReaction, useReducedMotion, type SharedValue } from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import type { KShape } from '../../../domain/kMorph.ts';
import { logoWordLayout } from '../../../domain/logoWord.ts';
import {
  DAILY,
  DAILY_DUST,
  DAILY_LAYOUT as L,
  dailyBulge,
  dailyCard,
  dailyDust,
  dailyFlip,
  dailyLeap,
  dailyRings,
  dailyShadow,
} from '../../../domain/splashDaily.ts';
import { dropHero, heroHeight, holdHero, settleHero } from '../../../features/splash/heroDrop.ts';
import { SPLASH_FRAME, sample } from '../../../domain/splashTimeline.ts';
import { KAWAL_RADIUS } from '../../../theme/tokens.ts';
import { useTheme } from '../../../theme/ThemeProvider.tsx';
import { DAILY_COLORS, dailyStyles as styles } from '../dailySplash.styles.ts';
import { useHideNativeSplash } from '../useHideNativeSplash.ts';
import { useSplashClock } from '../useSplashClock.ts';
import { useSplashSize } from '../useSplashSize.ts';
import { LogoCardGroup, WordGroup } from './LogoToWord.tsx';
import { SplashLayer, pivot } from './SplashLayer.tsx';
import type { SplashVariantProps } from './types.ts';
import { Wordmark } from './Wordmark.tsx';

const STATIC_HOLD_MS = 700;
/** Mode hemat gerak: tampilan kata KAWAL lalu pudar ke Beranda. */
const STATIC_FADE = FadeOut.duration(250).reduceMotion(ReduceMotion.Never);

/** Bilah status; dipisah supaya pergantian warnanya tidak menggambar ulang seluruh splash. */
const DailyBar: React.FC<{ time: SharedValue<number>; dark: boolean; liftedColor: string; lightColor: string }> = ({ time, dark, liftedColor, lightColor }) => {
  const [lifted, setLifted] = useState(false);
  useAnimatedReaction(
    () => time.value >= DAILY.barAt,
    (now, before) => {
      if (now && before === false) runOnJS(setLifted)(true);
    }
  );
  return (
    <StatusBar
      style={dark ? 'light' : 'dark'}
      // Tanpa `animated`: animasi warnanya selesai sesudah splash dilepas dan menimpa warna layar tujuan.
      backgroundColor={dark ? (lifted ? liftedColor : DAILY_COLORS.bg) : lightColor}
    />
  );
};

/** Splash buka harian: kartu kalender K jatuh, memantul, berputar jadi huruf K, lalu kata KAWAL (22:6109). */
export const SplashDaily: React.FC<SplashVariantProps & { toHome?: boolean }> = ({ toHome = true, onReveal, onFinish }) => {
  const { width, height, onLayout } = useSplashSize();
  // Tirainya sewarna Beranda, supaya sambungannya mulus di semua palet.
  const { colors: homeColors, hero, onboarding } = useTheme().theme.kawal;
  const veil = homeColors.bg;
  const heroBg = hero.bg;
  const hideNativeSplash = useHideNativeSplash();
  const handleLayout = useCallback(
    (e: LayoutChangeEvent) => {
      onLayout(e);
      hideNativeSplash();
    },
    [onLayout, hideNativeSplash]
  );
  const reduceMotion = useReducedMotion();
  const { time, darkBar, animate } = useSplashClock({
    total: DAILY.total,
    reveal: DAILY.reveal,
    settled: DAILY.settled,
    // Tanpa Beranda di belakang, ikon status gelap lagi begitu halaman hijaunya menjauh.
    darkUntil: toHome ? DAILY.darkUntil : DAILY.reveal + 0.3,
    staticHoldMs: STATIC_HOLD_MS,
    staticDarkBar: true,
    ready: true,
    onReveal,
    onFinish,
  });

  const dropped = useRef(false);
  const markDropped = useCallback(() => {
    dropped.current = true;
  }, []);
  // Isi sapaan Beranda menunggu di atas layar, lalu turun begitu halaman hijau tersambung.
  useEffect(() => {
    if (!animate || !toHome) return undefined;
    holdHero();
    // Turunnya masih berjalan saat splash dilepas; yang belum sempat mulai langsung ditampilkan.
    return () => {
      if (!dropped.current) settleHero();
    };
  }, [animate, toHome]);
  useAnimatedReaction(
    () => time.value >= DAILY.dropAt,
    (now, before) => {
      if (!toHome || !now || before !== false) return;
      dropHero();
      runOnJS(markDropped)();
    }
  );

  const layout = logoWordLayout(width, height, L.wordCenterY);
  const { u, frameTop, logoBox, logoW } = layout;
  const logoH = logoBox.height;
  const streakHeight = L.speed.length * u;
  const { width: wordW, height: wordH, left: wordLeft, top: wordTop } = layout.wordBox;
  const x = (v: number) => v * u;
  const y = (v: number) => frameTop + v * u;
  const darkHeight = height + x(L.overhang);
  const restBottom = x(L.restBottom);

  const moveFrame = (t: number): ViewStyle => {
    'worklet';
    const v = dailyCard(t);
    // Tumpuan di dasar kartu supaya gepengnya tetap menempel di lantai.
    const foot = logoH / 2;
    return {
      transform: [
        { translateY: v[0] * u },
        ...pivot(0, foot, [{ rotate: `${v[3]}deg` }, { scaleX: v[1] }, { scaleY: v[2] }]),
      ] as ViewStyle['transform'],
    };
  };
  const card = (t: number) => {
    'worklet';
    return {
      scale: 1,
      opacity: 1,
      rings: dailyRings(t),
    };
  };
  const shape = (t: number): KShape => {
    'worklet';
    return { short: 1, long: 1, logo: 1, word: dailyFlip(t).p };
  };
  const clock = (t: number): number => {
    'worklet';
    return t;
  };
  // Buka pertama: layar hijau terangkat, kata KAWAL naik jadi judul di atas garis langkah onboarding.
  const headScale = onboarding.wordmarkWidth / wordW;
  const headY = onboarding.wordmarkCenterY;
  const wordY = wordTop + wordH / 2;
  const wordFrame = (t: number): ViewStyle => {
    'worklet';
    const grow = sample(t, DAILY.grow)[0]!;
    if (toHome) return { transform: [{ scale: grow }] };
    const p = sample(t, DAILY.tuck)[0]!;
    return { transform: [{ translateY: (headY - wordY) * p }, { scale: grow + (headScale - grow) * p }] };
  };
  // Seberapa jauh tepi tirai sudah melewati kata: 0 = masih di atas hijau, 1 = sudah di atas krem.
  const crossed = (t: number): number => {
    'worklet';
    const p = sample(t, DAILY.tuck)[0]!;
    const center = wordY + (headY - wordY) * p;
    const half = (wordH * (sample(t, DAILY.grow)[0]! * (1 - p) + headScale * p)) / 4;
    return Math.min(1, Math.max(0, (center + half - height * (1 - p)) / (half * 2)));
  };
  const lightWordFrame = (t: number): ViewStyle => {
    'worklet';
    return { opacity: toHome ? 1 : 1 - crossed(t) };
  };
  const darkWordFrame = (t: number): ViewStyle => {
    'worklet';
    return { opacity: crossed(t) };
  };
  const curtainFrame = (t: number): ViewStyle => {
    'worklet';
    const p = sample(t, DAILY.tuck)[0]!;
    const radius = KAWAL_RADIUS.lg * Math.min(1, p * 5);
    return { height: height * (1 - p), borderBottomLeftRadius: radius, borderBottomRightRadius: radius };
  };
  const shadowWidth = x(288);
  const shadowFrame = (t: number): ViewStyle => {
    'worklet';
    const v = dailyShadow(t);
    return { opacity: v[1], transform: [{ scaleX: (v[0] * u) / shadowWidth }] };
  };
  const dustFrame = (index: number) => (t: number): ViewStyle => {
    'worklet';
    const v = dailyDust(index, t);
    return { opacity: v[3], transform: [{ translateX: v[0] * u }, { translateY: v[1] * u }, { scale: v[2] }] };
  };
  // Garis laju menempel di belakang kartu: memanjang bersama lajunya, habis saat mendarat.
  const speedFrame = (reach: number) => (t: number): ViewStyle => {
    'worklet';
    const v = dailyCard(t);
    const length = v[0] < -40 && t < DAILY.landed ? Math.max(0.01, v[4] * reach) : 0;
    return {
      opacity: length > 0 ? 0.55 : 0,
      transform: [
        { translateY: v[0] * u - logoH * v[2] },
        { translateY: streakHeight / 2 },
        { scaleY: Math.max(0.01, length) },
        { translateY: -streakHeight / 2 },
      ],
    };
  };
  const pageFrame = (t: number): ViewStyle => {
    'worklet';
    const p = sample(t, DAILY.lift)[0]!;
    // Sudutnya baru membulat seperti kepala Beranda saat perut lengkungnya habis.
    const radius = KAWAL_RADIUS.lg * Math.max(0, 1 - dailyBulge(t) * 14) * p;
    return {
      opacity: sample(t, DAILY.merge)[0]!,
      backgroundColor: interpolateColor(p, [0, 1], [DAILY_COLORS.bg, heroBg]),
      borderBottomLeftRadius: radius,
      borderBottomRightRadius: radius,
      transform: [{ translateY: -p * (darkHeight - (heroHeight.value || restBottom)) }],
    };
  };
  const bellyFrame = (t: number): ViewStyle => {
    'worklet';
    const belly = dailyBulge(t);
    return {
      opacity: belly < 0.02 ? 0 : 1,
      backgroundColor: interpolateColor(sample(t, DAILY.lift)[0]!, [0, 1], [DAILY_COLORS.bg, heroBg]),
      transform: [{ scaleX: 1.15 }, { scaleY: Math.max(0.01, (belly * 2 * L.bulge * u) / width) }],
    };
  };
  const veilFrame = (t: number): ViewStyle => {
    'worklet';
    return { opacity: t < DAILY.reveal ? 0 : sample(t, DAILY.veil)[0]! };
  };

  return (
    <Animated.View
      style={styles.root}
      pointerEvents="auto"
      onLayout={handleLayout}
      exiting={reduceMotion ? STATIC_FADE : undefined}
    >
      <DailyBar time={time} dark={darkBar} liftedColor={toHome ? heroBg : DAILY_COLORS.bg} lightColor={toHome ? heroBg : veil} />

      {toHome ? (
        <>
          <SplashLayer time={time} frame={veilFrame} style={[styles.veil, { backgroundColor: veil }]} />
          <SplashLayer time={time} frame={pageFrame} style={[styles.page, { height: darkHeight }]}>
            <SplashLayer
              time={time}
              frame={bellyFrame}
              style={[styles.belly, { bottom: -width / 2, width, height: width, borderRadius: width / 2 }]}
            />
          </SplashLayer>
        </>
      ) : (
        <SplashLayer time={time} frame={curtainFrame} style={styles.curtain} />
      )}

      <SplashLayer
        time={time}
        frame={shadowFrame}
        style={[
          styles.shadow,
          {
            left: x(SPLASH_FRAME.w / 2 - 144),
            top: y(L.shadow.centerY - L.shadow.height / 2),
            width: x(288),
            height: x(L.shadow.height),
            borderRadius: x(L.shadow.height / 2),
          },
        ]}
      />
      {DAILY_DUST.map((grain, i) => (
        <SplashLayer
          key={i}
          time={time}
          frame={dustFrame(i)}
          style={[
            styles.dust,
            {
              left: x(grain.x - grain.r),
              top: y(L.floor - grain.r * 2),
              width: x(grain.r * 2),
              height: x(grain.r * 2),
              borderRadius: x(grain.r),
            },
          ]}
        />
      ))}
      {L.speed.x.map((dx, i) => (
        <SplashLayer
          key={dx}
          time={time}
          frame={speedFrame(L.speed.reach[i]!)}
          style={[
            styles.absolute,
            { left: x(SPLASH_FRAME.w / 2 + dx), top: y(L.floor - L.speed.length - L.speed.gap), width: x(L.speed.width), height: streakHeight },
          ]}
        >
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id="streak" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={DAILY_COLORS.accent} stopOpacity={0} />
                <Stop offset="1" stopColor={DAILY_COLORS.accent} stopOpacity={1} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" rx={x(L.speed.width / 2)} fill="url(#streak)" />
          </Svg>
        </SplashLayer>
      ))}

      <SplashLayer
        time={time}
        frame={wordFrame}
        style={[styles.absolute, { left: wordLeft, top: wordTop, width: wordW, height: wordH }]}
      >
        <SplashLayer time={time} frame={lightWordFrame} style={styles.fill}>
          <WordGroup time={time} layout={layout} shape={shape} clock={clock} leap={toHome ? dailyLeap : undefined} />
        </SplashLayer>
        {!toHome && (
          <SplashLayer time={time} frame={darkWordFrame} style={styles.fill}>
            <Wordmark width={wordW} color={homeColors.primary} />
          </SplashLayer>
        )}
      </SplashLayer>
      <SplashLayer time={time} frame={moveFrame} style={[styles.absolute, logoBox]}>
        <LogoCardGroup time={time} layout={layout} shape={shape} clock={clock} card={card} />
      </SplashLayer>
    </Animated.View>
  );
};
