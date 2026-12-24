import React, { useCallback } from 'react';
import { View, type LayoutChangeEvent, type ViewStyle } from 'react-native';
import Animated, { FadeOut, ReduceMotion, useReducedMotion } from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import Svg, { Path } from 'react-native-svg';
import { LogoCard, LogoLetter, LogoRings } from '../../../components/ui/kawal/AppLogo.tsx';
import { LOGO, WORD } from '../../../domain/logoMark.ts';
import { DAILY, DAILY_LAYOUT as L } from '../../../domain/splashDaily.ts';
import { SPLASH_FRAME, mix, sample } from '../../../domain/splashTimeline.ts';
import { DAILY_COLORS, dailyStyles as styles } from '../dailySplash.styles.ts';
import { useHideNativeSplash } from '../useHideNativeSplash.ts';
import { useSplashClock } from '../useSplashClock.ts';
import { useSplashSize } from '../useSplashSize.ts';
import { SplashLayer, pivot } from './SplashLayer.tsx';
import type { SplashVariantProps } from './types.ts';

const STATIC_HOLD_MS = 700;
/** Mode hemat gerak: tampilan kata KAWAL lalu pudar ke Beranda. */
const STATIC_FADE = FadeOut.duration(250).reduceMotion(ReduceMotion.Never);
/** Ruang di atas huruf kapital agar lengkung atas glif tidak terpotong. */
const GLYPH_PAD = 60;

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

  const u = width / SPLASH_FRAME.w;
  const frameTop = (height - SPLASH_FRAME.h * u) / 2;
  const x = (v: number) => v * u;
  const y = (v: number) => frameTop + v * u;

  const logoW = x(L.logoWidth);
  const unit = logoW / LOGO.width;
  const logoH = LOGO.height * unit;
  const logoBox: ViewStyle = { left: x(L.logoLeft), top: y(L.logoTop), width: logoW, height: logoH };
  const cardCenterDy = (LOGO.card.y + LOGO.card.h / 2) * unit - logoH / 2;

  // Kata KAWAL: satuan font ke piksel.
  const em = x(L.wordSize) / WORD.unitsPerEm;
  const wordW = WORD.width * em;
  const wordH = (WORD.capHeight + GLYPH_PAD * 2) * em;
  const wordLeft = (width - wordW) / 2;
  const wordTop = y(L.wordCenterY) - (WORD.capHeight / 2 + GLYPH_PAD) * em;

  // Huruf K kata: posisi awalnya persis menimpa K di kartu.
  const kInkCenterX = wordLeft + (WORD.kInk.x + WORD.kInk.w / 2) * em;
  const kInkCenterY = wordTop + (GLYPH_PAD + WORD.kInk.y + WORD.kInk.h / 2) * em;
  const cardCenterX = x(L.logoLeft) + (LOGO.card.x + LOGO.card.w / 2) * unit;
  const cardCenterY = y(L.logoTop) + (LOGO.card.y + LOGO.card.h / 2) * unit;
  const kFromScale = (62 * unit) / (WORD.kInk.h * em);
  const kFromX = cardCenterX - kInkCenterX;
  const kFromY = cardCenterY - kInkCenterY;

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
    const p = sample(t, DAILY.place)[0]!;
    const dx = kInkCenterX - (wordLeft + wordW / 2);
    const dy = kInkCenterY - (wordTop + wordH / 2);
    return {
      opacity: sample(t, DAILY.yellow)[0]!,
      transform: [
        { translateX: mix(kFromX, 0, p) },
        { translateY: mix(kFromY, 0, p) },
        ...pivot(dx, dy, [{ scale: mix(kFromScale, 1, p) }]),
      ] as ViewStyle['transform'],
    };
  };
  const wordSize = x(L.wordSize);
  const letterFrame = (i: number) => (t: number): ViewStyle => {
    'worklet';
    const v = sample(t, DAILY.letters[i]!);
    const letter = WORD.letters[i + 1]!;
    const dx = (letter.x + letter.advance / 2) * em - wordW / 2;
    return {
      opacity: v[0]!,
      transform: [
        { translateY: v[1]! * wordSize },
        ...pivot(dx, (WORD.capHeight / 2) * em, [{ scaleX: v[2]! }, { scaleY: v[3]! }]),
      ] as ViewStyle['transform'],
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
  const glyph = (index: number) => {
    const letter = WORD.letters[index]!;
    return (
      <Svg width={wordW} height={wordH} viewBox={`0 ${-GLYPH_PAD} ${WORD.width} ${WORD.capHeight + GLYPH_PAD * 2}`}>
        <Path d={letter.path} x={letter.x} fill={DAILY_COLORS.accent} />
      </Svg>
    );
  };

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
