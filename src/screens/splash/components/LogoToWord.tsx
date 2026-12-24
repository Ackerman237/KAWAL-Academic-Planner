import React from 'react';
import { View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedProps, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { LogoRings } from '../../../components/ui/kawal/AppLogo.tsx';
import { kPath, type KShape } from '../../../domain/kMorph.ts';
import { LOGO, WORD } from '../../../domain/logoMark.ts';
import { GLYPH_PAD, kFlight, letterPivot, type LogoWordLayout } from '../../../domain/logoWord.ts';
import { DAILY } from '../../../domain/splashDaily.ts';
import { sample } from '../../../domain/splashTimeline.ts';
import { DAILY_COLORS, dailyStyles as styles } from '../dailySplash.styles.ts';
import { SplashLayer, pivot } from './SplashLayer.tsx';
import { WordGlyph } from './WordGlyph.tsx';

const AnimatedPath = Animated.createAnimatedComponent(Path);
/** Ruang di sekeliling K untuk centang dan ujung bulatnya, satuan font. */
const PAD = 170;
const BOX = { w: WORD.kInk.w + PAD * 2, h: WORD.kInk.h + PAD * 2 };

interface KCanvasProps {
  time: SharedValue<number>;
  shape: (t: number) => KShape;
  frame: (t: number) => ViewStyle;
  color: string;
  /** Piksel per satuan font. */
  unit: number;
  /** Titik tengah huruf di dalam induknya. */
  cx: number;
  cy: number;
}

const KCanvas: React.FC<KCanvasProps> = ({ time, shape, frame, color, unit, cx, cy }) => {
  const props = useAnimatedProps(() => kPath(shape(time.value)));
  const width = BOX.w * unit;
  const height = BOX.h * unit;
  return (
    <SplashLayer
      time={time}
      frame={frame}
      style={[styles.absolute, { left: cx - width / 2, top: cy - height / 2, width, height }]}
    >
      <Svg width={width} height={height} viewBox={`${-PAD} ${-PAD} ${BOX.w} ${BOX.h}`}>
        <AnimatedPath animatedProps={props} fill={color} stroke={color} strokeLinejoin="round" />
      </Svg>
    </SplashLayer>
  );
};

export interface LogoCardGroupProps {
  time: SharedValue<number>;
  layout: LogoWordLayout;
  shape: (t: number) => KShape;
  /** Skala kartu, opacity, geser cincin (satuan bingkai), dan skala huruf di dalamnya. */
  card: (t: number) => { scale: number; opacity: number; rings: number; letter: number };
}

/**
 * Kartu kalender, gantungannya, dan huruf di dalamnya sebagai satu benda. Saat kartu mengecil,
 * huruf gelap terpotong tepi kartu dan huruf kuning di belakangnya langsung tersingkap.
 */
export const LogoCardGroup: React.FC<LogoCardGroupProps> = ({ time, layout, shape, card }) => {
  const { logoW, cardCenterDy, em, k, u } = layout;
  const unit = logoW / LOGO.width;
  const size = LOGO.card.w * unit;

  const groupFrame = (t: number): ViewStyle => {
    'worklet';
    const c = card(t);
    return {
      opacity: c.scale < 0.02 ? 0 : c.opacity,
      transform: pivot(0, cardCenterDy, [{ scale: Math.max(0.02, c.scale) }]),
    };
  };
  const ringsFrame = (t: number): ViewStyle => {
    'worklet';
    return { transform: [{ translateY: card(t).rings * u }] };
  };
  // Huruf tetap seukuran semula walau kartunya mengecil.
  const letterFrame = (t: number): ViewStyle => {
    'worklet';
    const c = card(t);
    return { transform: [{ scale: c.letter / Math.max(0.02, Math.min(1, c.scale)) }] };
  };

  return (
    <SplashLayer time={time} frame={groupFrame} style={styles.fill}>
      <View
        style={[
          styles.card,
          { left: LOGO.card.x * unit, top: LOGO.card.y * unit, width: size, height: size, borderRadius: LOGO.card.r * unit },
        ]}
      >
        <KCanvas
          time={time}
          shape={shape}
          frame={letterFrame}
          color={DAILY_COLORS.bg}
          unit={em * k.fromScale}
          cx={size / 2}
          cy={size / 2}
        />
      </View>
      <SplashLayer time={time} frame={ringsFrame} style={styles.fill}>
        <LogoRings width={logoW} />
      </SplashLayer>
    </SplashLayer>
  );
};

export interface WordGroupProps {
  time: SharedValue<number>;
  layout: LogoWordLayout;
  shape: (t: number) => KShape;
  /** Waktu splash ini ke waktu `DAILY`. */
  clock: (t: number) => number;
  /** Gerak keluar huruf ke-0..4: [geser satuan bingkai, skalaX, skalaY]. */
  leap?: (index: number, t: number) => [number, number, number];
}

/** K kuning yang terbang dari kartu ke tempatnya, disusul huruf A, W, A, L. */
export const WordGroup: React.FC<WordGroupProps> = ({ time, layout, shape, clock, leap }) => {
  const { em, k, u, wordSize, wordBox } = layout;
  const kFrame = (t: number): ViewStyle => {
    'worklet';
    const d = clock(t);
    const out = leap ? leap(0, t) : null;
    const f = kFlight(sample(d, DAILY.place)[0]!, k);
    return {
      // Muncul di balik kartu, jadi tidak pernah terlihat memudar.
      opacity: d >= DAILY.swallow[0]!.t ? 1 : 0,
      transform: [
        { translateX: f.x },
        { translateY: f.y + (out ? out[0] * u : 0) },
        { scale: f.scale / k.fromScale },
        { scaleX: out ? out[1] : 1 },
        { scaleY: out ? out[2] : 1 },
      ],
    };
  };
  const letterFrame = (i: number) => {
    const at = letterPivot(i + 1, layout);
    return (t: number): ViewStyle => {
      'worklet';
      const v = sample(clock(t), DAILY.letters[i]!);
      const out = leap ? leap(i + 1, t) : null;
      return {
        opacity: v[0]!,
        transform: [
          { translateY: v[1]! * wordSize + (out ? out[0] * u : 0) },
          ...pivot(at.dx, at.dy, [{ scaleX: v[2]! * (out ? out[1] : 1) }, { scaleY: v[3]! * (out ? out[2] : 1) }]),
        ] as ViewStyle['transform'],
      };
    };
  };
  return (
    <>
      <KCanvas
        time={time}
        shape={shape}
        frame={kFrame}
        color={DAILY_COLORS.accent}
        unit={em * k.fromScale}
        cx={(WORD.kInk.x + WORD.kInk.w / 2) * em}
        cy={(GLYPH_PAD + WORD.kInk.y + WORD.kInk.h / 2) * em}
      />
      {[0, 1, 2, 3].map((i) => (
        <SplashLayer key={i} time={time} frame={letterFrame(i)} style={styles.fill}>
          <WordGlyph index={i + 1} width={wordBox.width} height={wordBox.height} color={DAILY_COLORS.accent} />
        </SplashLayer>
      ))}
    </>
  );
};
