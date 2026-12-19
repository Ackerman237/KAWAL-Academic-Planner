import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Text,
  View,
  type LayoutChangeEvent,
  type ViewStyle,
} from 'react-native';
import Animated, { useAnimatedProps } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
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
  REVEAL_RING,
} from '../../../domain/splashDaily.ts';
import { useSplashClock } from '../useSplashClock.ts';
import { useSplashSize } from '../useSplashSize.ts';
import { useHideNativeSplash } from '../useHideNativeSplash.ts';
import { SPLASH_COLORS as C, styles } from '../splash.styles.ts';
import { SplashLayer, pivot } from './SplashLayer.tsx';
import { K_DOT, SplashKMark } from './SplashKMark.tsx';
import type { SplashVariantProps } from './types.ts';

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

  // Latar gelap statis; krem lahir dari titik merah sebagai cakram View yang membesar (skala).
  // Begitu cakram menutup layar, tiga lapis penyingkap mengambil alih tanpa terlihat beda.
  // Semua bentuk besar memakai View + transform skala (jalur paling ringan di Android); Svg hanya untuk
  // lingkaran kecil. Tiap lapis penyingkap = cincin View bergaris sangat tebal yang diskalakan: tepi dalamnya
  // adalah lubang yang membesar, tepi luarnya selalu di luar layar. Sebelum giliran lapisnya, ia diganti
  // pelat polos penuh layar.
  const ringInner = rMax / REVEAL_RING.scalePerRadius;
  const ringOuter = rMax * REVEAL_RING.outerFrac;
  const discFrame = (t: number): ViewStyle => {
    'worklet';
    return { transform: [{ scale: t >= darkEnd ? 0 : sample(t, DAILY.darkHole)[0]! }] };
  };
  const slabFrame = (i: number) => (t: number): ViewStyle => {
    'worklet';
    return { opacity: t >= darkEnd && t < DAILY.holes[i]![0]!.t ? 1 : 0 };
  };
  const ringFrame = (i: number) => (t: number): ViewStyle => {
    'worklet';
    const p = REVEAL_RING.minHole + (1 - REVEAL_RING.minHole) * sample(t, DAILY.holes[i]!)[0]!;
    return {
      opacity: t >= DAILY.holes[i]![0]!.t ? 1 : 0,
      transform: [{ scale: p * REVEAL_RING.scalePerRadius }],
    };
  };
  const ringStyle = (color: string): ViewStyle => ({
    position: 'absolute',
    left: cx - ringOuter,
    top: cy - ringOuter,
    width: ringOuter * 2,
    height: ringOuter * 2,
    borderRadius: ringOuter,
    borderWidth: ringOuter - ringInner,
    borderColor: color,
  });
  // Lapisan dari belakang ke depan: biru muda, kuning, krem.
  const revealLayers = [
    { i: 2, color: C.periwinkle },
    { i: 1, color: C.primary },
    { i: 0, color: C.paper },
  ] as const;  const pingA = useAnimatedProps(() => {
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
      {/* Krem lahir dari titik merah dan membesar menggusur gelap. */}
      <SplashLayer
        time={time}
        frame={discFrame}
        style={{
          position: 'absolute',
          left: dotX - rMaxDark,
          top: dotY - rMaxDark,
          width: rMaxDark * 2,
          height: rMaxDark * 2,
          borderRadius: rMaxDark,
          backgroundColor: C.paper,
        }}
      />
      {/* Tiga lapis penyingkap beranda: pelat polos dulu, lalu cincin yang lubangnya membesar. */}
      {revealLayers.map(({ i, color }) => (
        <React.Fragment key={i}>
          <SplashLayer time={time} frame={slabFrame(i)} style={[styles.fill, { backgroundColor: color }]} />
          <SplashLayer time={time} frame={ringFrame(i)} style={ringStyle(color)} />
        </React.Fragment>
      ))}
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
