import React, { useCallback } from 'react';
import { View, type LayoutChangeEvent, type ViewStyle } from 'react-native';
import Animated, { FadeOut, ReduceMotion, useReducedMotion } from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import { LogoCard, LogoLetter, LogoRings } from '../../../components/ui/kawal/AppLogo.tsx';
import { LOGO } from '../../../domain/logoMark.ts';
import { kFlight, letterPivot, logoWordLayout } from '../../../domain/logoWord.ts';
import { DAILY, DAILY_LAYOUT as L } from '../../../domain/splashDaily.ts';
import { SPLASH_FRAME, sample } from '../../../domain/splashTimeline.ts';
import { DAILY_COLORS, dailyStyles as styles } from '../dailySplash.styles.ts';
import { useHideNativeSplash } from '../useHideNativeSplash.ts';
import { useSplashClock } from '../useSplashClock.ts';
import { useSplashSize } from '../useSplashSize.ts';
import { SplashLayer, pivot } from './SplashLayer.tsx';
import { WordGlyph } from './WordGlyph.tsx';
import type { SplashVariantProps } from './types.ts';

const STATIC_HOLD_MS = 700;
/** Mode hemat gerak: tampilan kata KAWAL lalu pudar ke Beranda. */
const STATIC_FADE = FadeOut.duration(250).reduceMotion(ReduceMotion.Never);

/** Splash buka harian: kartu kalender K jatuh, memantul, lalu jadi kata KAWAL (22:6109). */
export const SplashDaily: React.FC<SplashVariantProps> = ({ onReveal, onFinish }) => {
  const { width, height, onLayout } = useSplashSize();
  const hideNativeSplash = useHideNativeSplash();
  const handleLayout = useCallback(
    (e: LayoutChangeEvent) => {
      onLayout(e);
      hideNativeSplash();
    },
    [onLayout, hideNativeSplash]
  );
  const reduceMotion = useReducedMotion();
  const { time, darkBar } = useSplashClock({
    total: DAILY.total,
    reveal: DAILY.reveal,
    settled: DAILY.settled,
    darkUntil: DAILY.darkUntil,
    staticHoldMs: STATIC_HOLD_MS,
    staticDarkBar: true,
    ready: true,
    onReveal,
    onFinish,
  });

  const layout = logoWordLayout(width, height, L.wordCenterY);
  const { u, frameTop, logoBox, logoW, cardCenterDy, k, wordSize } = layout;
  const logoH = logoBox.height;
  const { width: wordW, height: wordH, left: wordLeft, top: wordTop } = layout.wordBox;
  const x = (v: number) => v * u;
  const y = (v: number) => frameTop + v * u;
  const liftDistance = height + x(L.exitRadius);
  const darkHeight = height + x(L.exitRadius);

  const moveFrame = (lag: number) => (t: number): ViewStyle => {
    'worklet';
    const v = sample(t - lag, DAILY.card);
    // Tumpuan di dasar kartu supaya gepengnya tetap menempel di lantai.
    const foot = logoH / 2;
    return {
      transform: [
        { translateY: v[0]! * u },
        ...pivot(0, foot, [{ rotate: `${v[3]!}deg` }, { scaleX: v[1]! }, { scaleY: v[2]! }]),
      ] as ViewStyle['transform'],
    };
  };
  // Fungsi biasa tidak boleh dipanggil di dalam worklet: siapkan hasilnya di sini.
  const ghostMove = moveFrame(L.ghostLag);
  const ghostFrame = (t: number): ViewStyle => {
    'worklet';
    return { ...ghostMove(t), opacity: sample(t, DAILY.ghost)[0]! };
  };
  const cardFrame = (t: number): ViewStyle => {
    'worklet';
    const v = sample(t, DAILY.cardOut);
    return { opacity: v[1]!, transform: pivot(0, cardCenterDy, [{ scale: v[0]! }]) };
  };
  const ringsFrame = (t: number): ViewStyle => {
    'worklet';
    const v = sample(t, DAILY.rings);
    return { opacity: v[1]!, transform: [{ translateY: v[0]! * u }] };
  };
  const inkFrame = (t: number): ViewStyle => {
    'worklet';
    return {
      opacity: 1 - sample(t, DAILY.yellow)[0]!,
      transform: pivot(0, cardCenterDy, [{ scale: sample(t, DAILY.stamp)[0]! }]),
    };
  };
  const kFrame = (t: number): ViewStyle => {
    'worklet';
    const f = kFlight(sample(t, DAILY.place)[0]!, k);
    return {
      opacity: sample(t, DAILY.yellow)[0]!,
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
      const v = sample(t, DAILY.letters[i]!);
      return {
        opacity: v[0]!,
        transform: [
          { translateY: v[1]! * wordSize },
          ...pivot(at.dx, at.dy, [{ scaleX: v[2]! }, { scaleY: v[3]! }]),
        ] as ViewStyle['transform'],
      };
    };
  };
  const wordFrame = (t: number): ViewStyle => {
    'worklet';
    const out = sample(t, DAILY.wordOut);
    return {
      opacity: out[0]!,
      transform: [{ translateY: -out[2]! * liftDistance }, { scale: sample(t, DAILY.grow)[0]! * out[1]! }],
    };
  };
  const shadowWidth = x(288);
  const shadowFrame = (t: number): ViewStyle => {
    'worklet';
    const v = sample(t, DAILY.shadow);
    return { opacity: v[1]!, transform: [{ scaleX: (v[0]! * u) / shadowWidth }] };
  };
  const dustFrame = (side: number) => (t: number): ViewStyle => {
    'worklet';
    const v = sample(t, DAILY.dust);
    return { opacity: v[0]!, transform: [{ translateX: side * v[1]! * u }] };
  };
  const speedFrame = (t: number): ViewStyle => {
    'worklet';
    return { opacity: sample(t, DAILY.speed)[0]! };
  };
  const pageFrame = (t: number): ViewStyle => {
    'worklet';
    return { transform: [{ translateY: -sample(t, DAILY.lift)[0]! * darkHeight }] };
  };
  const veilFrame = (t: number): ViewStyle => {
    'worklet';
    return { opacity: t < DAILY.reveal ? 0 : sample(t, DAILY.veil)[0]! };
  };

  const layer = (frame: (t: number) => ViewStyle, child: React.ReactNode) => (
    <SplashLayer time={time} frame={frame} style={styles.fill}>
      {child}
    </SplashLayer>
  );
  const glyph = (index: number) => (
    <WordGlyph index={index} width={wordW} height={wordH} color={DAILY_COLORS.accent} />
  );
  return (
    <Animated.View
      style={styles.root}
      pointerEvents="auto"
      onLayout={handleLayout}
      exiting={reduceMotion ? STATIC_FADE : undefined}
    >
      <StatusBar
        style={darkBar ? 'light' : 'dark'}
        // Tanpa `animated`: animasi warnanya selesai sesudah splash dilepas dan menimpa warna layar tujuan.
        backgroundColor={darkBar ? DAILY_COLORS.bg : DAILY_COLORS.veil}
      />

      <SplashLayer time={time} frame={veilFrame} style={styles.veil} />
      <SplashLayer
        time={time}
        frame={pageFrame}
        style={[
          styles.page,
          { height: darkHeight, borderBottomLeftRadius: x(L.exitRadius), borderBottomRightRadius: x(L.exitRadius) },
        ]}
      />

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
      {[L.dust.left, L.dust.right].map((left, i) => (
        <SplashLayer
          key={left}
          time={time}
          frame={dustFrame(i === 0 ? -1 : 1)}
          style={[
            styles.dust,
            {
              left: x(left),
              top: y(L.dust.y),
              width: x(L.dust.width),
              height: x(L.dust.height),
              borderRadius: x(L.dust.height / 2),
              borderWidth: x(L.dust.stroke),
            },
          ]}
        />
      ))}
      {L.speed.x.map((left, i) => (
        <SplashLayer
          key={left}
          time={time}
          frame={speedFrame}
          style={[
            styles.speed,
            { left: x(left), top: y(L.speed.y[i]!), width: x(L.speed.width), height: x(L.speed.height) },
          ]}
        />
      ))}

      <SplashLayer time={time} frame={ghostFrame} style={[styles.absolute, logoBox]}>
        <View style={styles.fill}>
          <LogoCard width={logoW} />
        </View>
      </SplashLayer>

      <SplashLayer time={time} frame={moveFrame(0)} style={[styles.absolute, logoBox]}>
        {layer(cardFrame, <LogoCard width={logoW} />)}
        {layer(ringsFrame, <LogoRings width={logoW} />)}
        {layer(inkFrame, <LogoLetter width={logoW} tone="ink" />)}
      </SplashLayer>

      <SplashLayer
        time={time}
        frame={wordFrame}
        style={[styles.absolute, { left: wordLeft, top: wordTop, width: wordW, height: wordH }]}
      >
        {layer(kFrame, glyph(0))}
        {[0, 1, 2, 3].map((i) => (
          <React.Fragment key={i}>{layer(letterFrame(i), glyph(i + 1))}</React.Fragment>
        ))}
      </SplashLayer>
    </Animated.View>
  );
};
