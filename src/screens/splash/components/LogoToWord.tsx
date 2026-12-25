import React from 'react';
import { View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedProps, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { LogoRings } from '../../../components/ui/kawal/AppLogo.tsx';
import { kPath, type KShape } from '../../../domain/kMorph.ts';
import { LOGO, WORD } from '../../../domain/logoMark.ts';
import { GLYPH_PAD, kFlight, letterPivot, type LogoWordLayout } from '../../../domain/logoWord.ts';
import { DAILY, DAILY_LAYOUT, dailyFlip } from '../../../domain/splashDaily.ts';
import { mix, sample } from '../../../domain/splashTimeline.ts';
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
  /** Waktu splash ini ke waktu `DAILY`. */
  clock: (t: number) => number;
  /** Skala kartu, opacity, dan geser cincin (satuan bingkai). */
  card: (t: number) => { scale: number; opacity: number; rings: number };
}

/** Tinggi huruf K terhadap tinggi kartu. */
const K_IN_CARD = 0.58;

/**
 * Kartu kalender, gantungannya, dan huruf di dalamnya: sisi depan keping yang dilempar (`dailyFlip`).
 * Tepat menyamping, tingginya sama dengan huruf K di sisi baliknya, jadi pertukarannya tidak terlihat.
 */
export const LogoCardGroup: React.FC<LogoCardGroupProps> = ({ time, layout, shape, clock, card }) => {
  const { logoW, logoBox, cardCenterDy, em, k, u } = layout;
  const unit = logoW / LOGO.width;
  const size = LOGO.card.w * unit;
  const foot = logoBox.height / 2;
  const cardTop = LOGO.card.y * unit - foot;
  const edgeOn = (K_IN_CARD * (k.fromScale + 1)) / 2 / k.fromScale;

  const groupFrame = (t: number): ViewStyle => {
    'worklet';
    const c = card(t);
    const flip = dailyFlip(clock(t));
    const f = kFlight(flip.p, k);
    const scale = c.scale * mix(1, edgeOn, Math.min(1, flip.p * 2));
    return {
      opacity: flip.front ? c.opacity : 0,
      transform: [
        { translateX: f.x - k.fromX },
        { translateY: f.y - k.fromY + flip.rise * u },
        ...pivot(0, cardCenterDy, [
          { rotate: `${flip.lean}deg` },
          { scaleX: scale * Math.max(flip.face, (DAILY_LAYOUT.edge * u) / (size * scale)) },
          { scaleY: scale },
        ]),
        ...pivot(0, foot, [{ scaleX: 1 - (flip.tall - 1) * 0.85 }, { scaleY: flip.tall }]),
      ] as ViewStyle['transform'],
    };
  };
  const ringsFrame = (t: number): ViewStyle => {
    'worklet';
    // Gantungan tertarik masuk ke kartu sebelum kepingnya tepat menyamping.
    const tucked = Math.max(0.01, 1 - Math.max(0, dailyFlip(clock(t)).p - 0.2) / 0.25);
    return { transform: [{ translateY: card(t).rings * u }, ...pivot(0, cardTop, [{ scaleY: tucked }])] as ViewStyle['transform'] };
  };
  // Huruf tetap seukuran semula walau kartunya mengecil.
  const letterFrame = (t: number): ViewStyle => {
    'worklet';
    // Menutup menjelang kepingnya menyamping, supaya sisinya garis utuh tanpa celah.
    const slit = Math.max(0.01, Math.min(1, (dailyFlip(clock(t)).face - 0.12) / 0.4));
    const scale = 1 / Math.max(0.02, Math.min(1, card(t).scale));
    return { transform: [{ scaleX: scale * slit }, { scaleY: scale }] };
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

/** K kuning, sisi balik kartu yang mendarat di tempatnya, disusul huruf A, W, A, L. */
export const WordGroup: React.FC<WordGroupProps> = ({ time, layout, shape, clock, leap }) => {
  const { em, k, u, wordSize, wordBox } = layout;
  const kWidth = WORD.kInk.w * em;
  const baseline = (WORD.kInk.h * em * k.fromScale) / 2;
  const kFrame = (t: number): ViewStyle => {
    'worklet';
    const d = clock(t);
    const out = leap ? leap(0, t) : null;
    const flip = dailyFlip(d);
    const f = kFlight(flip.p, k);
    const face = Math.max(flip.face, (DAILY_LAYOUT.edge * u) / (kWidth * f.scale));
    return {
      opacity: flip.front ? 0 : 1,
      transform: [
        { translateX: f.x },
        { translateY: f.y + flip.rise * u + (out ? out[0] * u : 0) },
        { rotate: `${flip.lean}deg` },
        { scale: f.scale / k.fromScale },
        { scaleX: (out ? out[1] : 1) * face },
        { scaleY: out ? out[2] : 1 },
        ...pivot(0, baseline, [{ scaleX: 1 - (flip.tall - 1) * 0.7 }, { scaleY: flip.tall }]),
      ] as ViewStyle['transform'],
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
