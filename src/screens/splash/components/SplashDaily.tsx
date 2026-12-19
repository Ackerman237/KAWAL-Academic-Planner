import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Text,
  View,
  type LayoutChangeEvent,
  type ViewStyle,
} from 'react-native';
import Animated, { useAnimatedProps } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { StatusBar } from 'expo-status-bar';
import { SPLASH_FRAME, sample } from '../../../domain/splashTimeline.ts';
import {
  DAILY,
  DAILY_LAYOUT,
  DAILY_WORD,
  K_ALIGN,
  K_BIG,
  K_GAP_EM,
  K_MARK,
} from '../../../domain/splashDaily.ts';
import { useSplashClock } from '../useSplashClock.ts';
import { useSplashSize } from '../useSplashSize.ts';
import { useHideNativeSplash } from '../useHideNativeSplash.ts';
import { SPLASH_COLORS as C, styles } from '../splash.styles.ts';
import { SplashLayer, pivot } from './SplashLayer.tsx';
import { K_DOT, SplashKMark } from './SplashKMark.tsx';
import type { SplashVariantProps } from './types.ts';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** Lama tampilan akhir ditahan saat animasi mati. */
const STATIC_HOLD_MS = 700;
/** Batas tunggu ukuran teks sebelum memakai perkiraan. */
const MEASURE_TIMEOUT_MS = 800;
/** Perkiraan lebar huruf A, W, A, L dalam em, bila pengukuran terlambat. */
const LETTER_EM_ESTIMATE = [0.74, 0.98, 0.74, 0.56] as const;

interface WordMetrics {
  /** Lebar tiap huruf A W A L. */
  lw: readonly number[];
  /** Jumlah lebar huruf. */
  awalW: number;
  lineH: number;
  /** Jarak garis dasar dari atas baris. */
  baseline: number;
  /** Tinggi huruf kapital. */
  cap: number;
}

/** Tinggi baris, garis dasar, dan tinggi kapital dari metrik font (includeFontPadding: false). */
function fontBox(fontSize: number): Pick<WordMetrics, 'lineH' | 'baseline' | 'cap'> {
  return {
    lineH: fontSize * (DAILY_LAYOUT.ascentRatio + DAILY_LAYOUT.descentRatio),
    baseline: fontSize * DAILY_LAYOUT.ascentRatio,
    cap: fontSize * DAILY_LAYOUT.capRatio,
  };
}

function withWidths(lw: readonly number[], fontSize: number): WordMetrics {
  return { lw, awalW: lw.reduce((a, b) => a + b, 0), ...fontBox(fontSize) };
}

function estimate(fontSize: number): WordMetrics {
  return withWidths(LETTER_EM_ESTIMATE.map((e) => e * fontSize), fontSize);
}

/**
 * Splash buka harian (papan G): K dirakit besar di layar gelap, titik merah memantul lalu melahirkan
 * lingkaran krem, K mengecil dan bergeser, huruf AWAL muncul satu per satu dengan efek penyet,
 * lingkaran penutup menyingkap beranda.
 */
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
  const u = width / SPLASH_FRAME.w;
  const frameTop = (height - SPLASH_FRAME.h * u) / 2;
  const fontSize = DAILY_LAYOUT.fontSize * u;

  const [metrics, setMetrics] = useState<WordMetrics | null>(null);
  // Lebar tiap huruf diukur dengan onLayout biasa. onTextLayout tidak dipakai: di RN 0.76 (arsitektur
  // baru) ia bisa membuat app crash (cache LineMeasure), dan capHeight-nya di Android keliru.
  // Tinggi kapital dan garis dasar diambil dari metrik font; K adalah gambar logo, tak perlu diukur.
  const widths = useRef<number[]>([]);
  const onLetterLayout = useCallback(
    (i: number) => (e: LayoutChangeEvent) => {
      widths.current[i] = e.nativeEvent.layout.width;
      if (DAILY_WORD.every((_, k) => widths.current[k] !== undefined)) {
        setMetrics(withWidths([...widths.current], fontSize));
      }
    },
    [fontSize]
  );
  useEffect(() => {
    const id = setTimeout(() => setMetrics((m) => m ?? estimate(fontSize)), MEASURE_TIMEOUT_MS);
    return () => clearTimeout(id);
  }, [fontSize]);

  const { time, darkBar } = useSplashClock({
    total: DAILY.total,
    reveal: DAILY.reveal,
    settled: DAILY.settled,
    darkUntil: DAILY.darkUntil,
    staticHoldMs: STATIC_HOLD_MS,
    ready: metrics !== null,
    onReveal,
    onFinish,
  });

  const m = metrics ?? estimate(fontSize);
  // K penggaris setinggi huruf kapital, kaki batangnya tepat di garis dasar. Gambar digeser ke kiri
  // supaya tepi batang K berada di x=0 kotaknya; kotak selebar badan K ditambah jarak ke huruf A.
  const svgH = ((m.cap * K_MARK.h) / K_MARK.stem) * K_ALIGN.scale * K_BIG;
  const svgW = (svgH * K_MARK.w) / K_MARK.h;
  const svgTop = m.baseline + fontSize * K_ALIGN.shiftEm - svgH;
  const unit = svgH / K_MARK.h;
  const svgLeft = -K_MARK.bodyLeft * unit;
  const kBoxW = K_MARK.bodyW * unit + fontSize * K_GAP_EM;
  const wordCenter = frameTop + DAILY_LAYOUT.wordCenterY * u;
  const rowTop = wordCenter - (m.baseline - m.cap / 2);
  const cx = width / 2;
  const cy = wordCenter;
  const rMax = Math.hypot(Math.max(cx, width - cx), Math.max(cy, height - cy)) + 4;
  const awalW = m.awalW;
  const em = fontSize;
  const stage = DAILY_LAYOUT.kStage;
  // Poros skala titik merah sebagai jarak dari pusat lapisannya (pusat lingkaran).
  const dotDx = ((K_DOT.cx - K_MARK.x0) / K_MARK.w) * svgW - svgW / 2;
  const dotDy = ((K_DOT.cy - K_MARK.y0) / K_MARK.h) * svgH - svgH / 2;
  const dotR = K_DOT.r * unit;
  const dotBottomDy = dotDy + dotR;
  // Sambungan lengan ke batang (tepi kiri lengan), sebagai jarak dari pusat lapisan.
  const armsDx = ((360 - K_MARK.x0) / K_MARK.w) * svgW - svgW / 2;
  const armsDy = ((505 - K_MARK.y0) / K_MARK.h) * svgH - svgH / 2;
  // Titik merah di layar saat K masih besar dan sendirian di tengah: pusat lingkaran krem dan cincin kejut.
  const dotX = cx + stage * (svgLeft + svgW / 2 + dotDx - kBoxW / 2);
  const dotY = rowTop + m.lineH / 2 + stage * (svgTop + svgH / 2 + dotDy - m.lineH / 2);
  const dotRStage = dotR * stage;
  const rMaxDark = Math.hypot(Math.max(dotX, width - dotX), Math.max(dotY, height - dotY)) + 4;
  const darkEnd = DAILY.darkHole[DAILY.darkHole.length - 1]!.t;
  // Huruf tumbuh dari garis dasar: poros skala di garis dasar, relatif pusat lapisan huruf.
  const letterPivotDy = m.baseline - m.lineH / 2;

  const inkFrame = (t: number): ViewStyle => {
    'worklet';
    return { opacity: sample(t, DAILY.inkFill)[0]! };
  };
  const stemFrame = (t: number): ViewStyle => {
    'worklet';
    const v = sample(t, DAILY.stem);
    return { opacity: v[0]!, transform: [{ translateY: v[1]! * svgH }] };
  };
  const armsFrame = (t: number): ViewStyle => {
    'worklet';
    const v = sample(t, DAILY.arms);
    return { opacity: v[0]!, transform: pivot(armsDx, armsDy, [{ scale: v[1]! }]) };
  };
  const dotFrame = (t: number): ViewStyle => {
    'worklet';
    const v = sample(t, DAILY.dot);
    const d = sample(t, DAILY.dotDrop);
    return {
      opacity: v[1]!,
      transform: [
        { translateY: d[0]! * svgH },
        ...pivot(dotDx, dotBottomDy, [{ scaleX: d[1]! }, { scaleY: d[2]! }]),
        ...pivot(dotDx, dotDy, [{ scale: v[0]! }]),
      ] as ViewStyle['transform'],
    };
  };
  // K bermula besar di tengah layar, lalu mengecil dan bergeser ke kiri (hanya transform, tanpa ubah tata letak).
  const kPlaceFrame = (t: number): ViewStyle => {
    'worklet';
    const v = sample(t, DAILY.kPlace);
    const out = sample(t, DAILY.kOut);
    return {
      opacity: out[0]!,
      transform: [{ translateX: v[1]! * (awalW / 2) }, { translateY: out[1]! * em }, { scale: v[0]! }],
    };
  };
  const letterFrame = (i: number) => (t: number): ViewStyle => {
    'worklet';
    const v = sample(t, DAILY.letters[i]!);
    return {
      opacity: v[0]!,
      transform: [
        { translateY: v[1]! * em },
        ...pivot(0, letterPivotDy, [{ scaleX: v[2]! }, { scaleY: v[3]! }]),
      ] as ViewStyle['transform'],
    };
  };
  // Latar gelap lenyap begitu cakram krem menutup layar, supaya penyingkap beranda tidak membuka ke gelap.
  const darkBgFrame = (t: number): ViewStyle => {
    'worklet';
    return { opacity: t >= darkEnd ? 0 : 1 };
  };

  // Persegi jauh lebih besar dari layar: latar selalu penuh walau ukuran layar terlambat terbaca.
  const fullRect = `M-100 -100H${width * 4 + 100}V${height * 4 + 100}H-100Z`;
  // Latar gelap statis; krem lahir dari titik merah sebagai cakram yang membesar. Begitu cakram menutup
  // layar, lapisan krem berlubang (untuk penyingkap beranda) mengambil alih tanpa terlihat beda.
  // Tiga lapis penyingkap: krem (depan), kuning, biru muda; masing-masing lubang bundar yang membesar.
  const holePath = (r: number): string => {
    'worklet';
    if (r < 0.5) return fullRect;
    return `${fullRect}M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  };
  const holeA = useAnimatedProps(() => ({
    d: holePath(sample(time.value, DAILY.holes[0]!)[0]! * rMax),
    opacity: time.value >= darkEnd ? 1 : 0,
  }), [fullRect, rMax, cx, cy, darkEnd]);
  const holeB = useAnimatedProps(() => ({
    d: holePath(sample(time.value, DAILY.holes[1]!)[0]! * rMax),
    opacity: time.value >= darkEnd ? 1 : 0,
  }), [fullRect, rMax, cx, cy, darkEnd]);
  const holeC = useAnimatedProps(() => ({
    d: holePath(sample(time.value, DAILY.holes[2]!)[0]! * rMax),
    opacity: time.value >= darkEnd ? 1 : 0,
  }), [fullRect, rMax, cx, cy, darkEnd]);
  const discProps = useAnimatedProps(() => ({
    r: time.value >= darkEnd ? 0 : sample(time.value, DAILY.darkHole)[0]! * rMaxDark,
  }), [rMaxDark, darkEnd]);
  const pingA = useAnimatedProps(() => {
    const v = sample(time.value, DAILY.pings[0]!);
    return { opacity: v[0]!, r: dotRStage * v[1]! };
  }, [dotRStage]);
  const pingB = useAnimatedProps(() => {
    const v = sample(time.value, DAILY.pings[1]!);
    return { opacity: v[0]!, r: dotRStage * v[1]! };
  }, [dotRStage]);

  const textProps = { allowFontScaling: false, numberOfLines: 1 } as const;
  const displayStyle = [styles.display, { fontSize }];
  const pingStroke = Math.max(2, 3 * u);

  return (
    <View style={styles.root} pointerEvents="auto" onLayout={handleLayout}>
      <StatusBar
        style={darkBar ? 'light' : 'dark'}
        backgroundColor={darkBar ? C.ink : C.paper}
        animated
      />
      {/* Latar gelap awal, statis: langsung tergambar sejak frame pertama. */}
      <SplashLayer time={time} frame={darkBgFrame} style={styles.dark} />
      <Svg style={styles.fill} width="100%" height="100%" pointerEvents="none">
        {/* Krem lahir dari titik merah dan membesar menggusur gelap. */}
        <AnimatedCircle cx={dotX} cy={dotY} r={0} fill={C.paper} animatedProps={discProps} />
        {/* Tiga lapis penyingkap berlubang bundar (fillRule evenodd), tampil setelah cakram menutup layar. */}
        <AnimatedPath d={fullRect} opacity={0} fill={C.periwinkle} fillRule="evenodd" animatedProps={holeC} />
        <AnimatedPath d={fullRect} opacity={0} fill={C.primary} fillRule="evenodd" animatedProps={holeB} />
        <AnimatedPath d={fullRect} opacity={0} fill={C.paper} fillRule="evenodd" animatedProps={holeA} />
      </Svg>

      {/* Pengukur lebar tiap huruf (tidak terlihat). */}
      {DAILY_WORD.map((ch, i) => (
        <Text
          key={i}
          style={[displayStyle, styles.measure]}
          onLayout={onLetterLayout(i)}
          {...textProps}
        >
          {ch}
        </Text>
      ))}

      {metrics && (
        <View style={[styles.dailyRow, { top: rowTop, height: m.lineH }]}>
          <SplashLayer time={time} frame={kPlaceFrame} style={{ width: kBoxW, height: m.lineH }}>
            <View style={[styles.absolute, { left: svgLeft, top: svgTop, width: svgW, height: svgH }]}>
              <SplashLayer time={time} frame={stemFrame} style={styles.fill}>
                <SplashKMark width={svgW} height={svgH} tone="stem" />
              </SplashLayer>
              <SplashLayer time={time} frame={armsFrame} style={styles.fill}>
                <SplashKMark width={svgW} height={svgH} tone="arms" />
              </SplashLayer>
              <SplashLayer time={time} frame={inkFrame} style={styles.fill}>
                <SplashKMark width={svgW} height={svgH} tone="ink" />
              </SplashLayer>
              <SplashLayer time={time} frame={dotFrame} style={styles.fill}>
                <SplashKMark width={svgW} height={svgH} tone="dot" />
              </SplashLayer>
            </View>
          </SplashLayer>
          {DAILY_WORD.map((ch, i) => (
            <SplashLayer key={i} time={time} frame={letterFrame(i)} style={{ width: m.lw[i]! }}>
              <Text style={displayStyle} {...textProps}>
                {ch}
              </Text>
            </SplashLayer>
          ))}
        </View>
      )}

      <Svg style={styles.fill} width="100%" height="100%" pointerEvents="none">
        <AnimatedCircle
          cx={dotX}
          cy={dotY}
          r={0}
          fill="none"
          stroke={C.coral}
          strokeWidth={pingStroke}
          animatedProps={pingA}
        />
        <AnimatedCircle
          cx={dotX}
          cy={dotY}
          r={0}
          fill="none"
          stroke={C.coral}
          strokeWidth={pingStroke}
          animatedProps={pingB}
        />
      </Svg>
    </View>
  );
};
