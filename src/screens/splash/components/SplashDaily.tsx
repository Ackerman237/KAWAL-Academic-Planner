import React, { useCallback, useEffect, useState } from 'react';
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
import { DAILY, DAILY_LAYOUT, K_ALIGN, K_GAP_EM, K_MARK } from '../../../domain/splashDaily.ts';
import { useSplashClock } from '../useSplashClock.ts';
import { useSplashSize } from '../useSplashSize.ts';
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

interface WordMetrics {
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

function estimate(fontSize: number): WordMetrics {
  return { awalW: fontSize * 2.5, ...fontBox(fontSize) };
}

/** Splash buka harian (papan G): K logo berputar, menjadi hitam, AWAL melebar, lingkaran penyingkap. */
export const SplashDaily: React.FC<SplashVariantProps> = ({ onReveal, onFinish }) => {
  const { width, height, onLayout } = useSplashSize();
  const u = width / SPLASH_FRAME.w;
  const frameTop = (height - SPLASH_FRAME.h * u) / 2;
  const fontSize = DAILY_LAYOUT.fontSize * u;

  const [metrics, setMetrics] = useState<WordMetrics | null>(null);
  // Lebar AWAL diukur dengan onLayout biasa. onTextLayout tidak dipakai: di RN 0.76 (arsitektur
  // baru) ia bisa membuat app crash (cache LineMeasure), dan capHeight-nya di Android keliru.
  // Tinggi kapital dan garis dasar diambil dari metrik font; K adalah gambar logo, tak perlu diukur.
  const onAwalLayout = useCallback(
    (e: LayoutChangeEvent) => {
      setMetrics({ awalW: e.nativeEvent.layout.width, ...fontBox(fontSize) });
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
  const svgH = ((m.cap * K_MARK.h) / K_MARK.stem) * K_ALIGN.scale;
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
  // Poros skala titik merah sebagai jarak dari pusat lapisannya (pusat lingkaran).
  const dotDx = ((K_DOT.cx - 200) / K_MARK.w) * svgW - svgW / 2;
  const dotDy = ((K_DOT.cy - 194) / K_MARK.h) * svgH - svgH / 2;
  // Engsel lengan K (sudut kiri lengan), sebagai jarak dari pusat lapisan.
  const armsDx = ((360 - 200) / K_MARK.w) * svgW - svgW / 2;
  const armsDy = ((504.2 - 194) / K_MARK.h) * svgH - svgH / 2;

  const darkFrame = (t: number): ViewStyle => {
    'worklet';
    return { opacity: sample(t, DAILY.dark)[0]! };
  };
  const stemFrame = (t: number): ViewStyle => {
    'worklet';
    const v = sample(t, DAILY.stem);
    return { opacity: v[0]!, transform: [{ translateY: v[1]! * svgH }] };
  };
  const armsFrame = (t: number): ViewStyle => {
    'worklet';
    const v = sample(t, DAILY.arms);
    return { opacity: v[0]!, transform: pivot(armsDx, armsDy, [{ rotate: `${v[1]!}deg` }]) };
  };
  const inkFrame = (t: number): ViewStyle => {
    'worklet';
    return { opacity: sample(t, DAILY.inkFill)[0]! };
  };
  const dotFrame = (t: number): ViewStyle => {
    'worklet';
    const v = sample(t, DAILY.dot);
    const drop = sample(t, DAILY.dotDrop)[0]!;
    return {
      opacity: v[1]!,
      transform: [
        { translateY: drop * svgH },
        ...pivot(dotDx, dotDy, [{ scale: v[0]! }]),
      ] as ViewStyle['transform'],
    };
  };
  const awalTextFrame = (t: number): ViewStyle => {
    'worklet';
    const v = sample(t, DAILY.awalText);
    return { opacity: v[0]!, transform: [{ translateX: v[1]! * em }] };
  };
  const wordOutFrame = (t: number): ViewStyle => {
    'worklet';
    const v = sample(t, DAILY.wordOut);
    return { opacity: v[0]! };
  };
  // K bermula di tengah layar lalu bergeser ke kiri selagi AWAL muncul (hanya transform, tanpa ubah tata letak).
  const kShiftFrame = (t: number): ViewStyle => {
    'worklet';
    return { transform: [{ translateX: (1 - sample(t, DAILY.awalGrow)[0]!) * (awalW / 2) }] };
  };

  // Persegi jauh lebih besar dari layar: latar krem selalu penuh walau ukuran layar terlambat terbaca.
  const fullRect = `M-100 -100H${width * 4 + 100}V${height * 4 + 100}H-100Z`;
  const holeProps = useAnimatedProps(() => {
    const r = sample(time.value, DAILY.hole)[0]! * rMax;
    if (r < 0.5) return { d: fullRect };
    return {
      d: `${fullRect}M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`,
    };
  }, [fullRect, rMax, cx, cy]);
  const ringProps = useAnimatedProps(() => ({
    r: sample(time.value, DAILY.hole)[0]! * rMax,
    opacity: sample(time.value, DAILY.ring)[0]!,
  }), [rMax]);

  const textProps = { allowFontScaling: false, numberOfLines: 1 } as const;
  const displayStyle = [styles.display, { fontSize }];

  return (
    <View style={styles.root} pointerEvents="auto" onLayout={onLayout}>
      <StatusBar
        style={darkBar ? 'light' : 'dark'}
        backgroundColor={darkBar ? C.ink : C.paper}
        animated
      />
      {/* Latar krem dengan lubang lingkaran yang membesar di akhir (fillRule evenodd). */}
      <Svg style={styles.fill} width="100%" height="100%" pointerEvents="none">
        <AnimatedPath d={fullRect} fill={C.paper} fillRule="evenodd" animatedProps={holeProps} />
      </Svg>
      <SplashLayer time={time} frame={darkFrame} style={styles.dark} />

      {/* Pengukur lebar AWAL (tidak terlihat). */}
      <Text style={[displayStyle, styles.measure]} onLayout={onAwalLayout} {...textProps}>
        AWAL
      </Text>

      {metrics && (
        <SplashLayer
          time={time}
          frame={wordOutFrame}
          style={[styles.dailyRow, { top: rowTop, height: m.lineH }]}
        >
          <SplashLayer time={time} frame={kShiftFrame} style={{ width: kBoxW, height: m.lineH }}>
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
              <SplashLayer
                time={time}
                frame={dotFrame}
                style={styles.fill}
              >
                <SplashKMark width={svgW} height={svgH} tone="dot" />
              </SplashLayer>
            </View>
          </SplashLayer>
          <SplashLayer time={time} frame={awalTextFrame} style={{ width: awalW }}>
            <Text style={displayStyle} {...textProps}>
              AWAL
            </Text>
          </SplashLayer>
        </SplashLayer>
      )}

      <Svg style={styles.fill} width="100%" height="100%" pointerEvents="none">
        <AnimatedCircle
          cx={cx}
          cy={cy}
          r={0}
          fill="none"
          stroke={C.ink}
          strokeWidth={Math.max(2, DAILY_LAYOUT.ringStroke * u)}
          animatedProps={ringProps}
        />
      </Svg>
    </View>
  );
};
