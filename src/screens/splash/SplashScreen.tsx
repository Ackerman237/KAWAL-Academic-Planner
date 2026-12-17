import React, { useCallback, useEffect, useRef } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  runOnJS,
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { ClipPath, Defs, Ellipse, G, Line, Path, Polygon, Rect, Circle } from 'react-native-svg';
import { BRAND } from '../../config/brand.ts';
import { useDeviceTier } from '../../features/device/useDeviceTier.ts';
import {
  EASE_EXPO,
  EASE_SWEEP,
  dotDrop,
  dotTick,
  ringPulse,
  seg,
  mix,
  timingsFor,
  type Seg,
  type SplashTimings,
} from '../../domain/splashTimeline.ts';
import { SplashLetter } from './components/SplashLetter.tsx';
import { SplashRise } from './components/SplashRise.tsx';
import { SPLASH_COLORS as C, styles } from './splash.styles.ts';

const AnimatedLine = Animated.createAnimatedComponent(Line);
const AnimatedRect = Animated.createAnimatedComponent(Rect);
const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);

/** Lebar kanvas desain (satuan viewBox SVG di design-refs). */
const ART_W = 1080;
const ART_H = 1920;
/** Panjang garis keliling untuk animasi gambar-garis. */
const SQUIRCLE_LEN = 2 * (844 - 364) + 2 * (844 - 364) + 2 * Math.PI * 182 + 4;
const CHEV_POINTS = '440,497 554,322 704,322 590,497 778,786 628,786';
const CHEV_PATH = 'M440,497 L554,322 L704,322 L590,497 L778,786 L628,786 Z';
const CHEV_LEN =
  ([
    [440, 497, 554, 322],
    [554, 322, 704, 322],
    [704, 322, 590, 497],
    [590, 497, 778, 786],
    [778, 786, 628, 786],
    [628, 786, 440, 497],
  ] as const).reduce((sum, [x1, y1, x2, y2]) => sum + Math.hypot(x2 - x1, y2 - y1), 0) + 4;
const LETTER_X = [306, 416, 544, 672, 774] as const;
const LETTERS = ['K', 'A', 'W', 'A', 'L'] as const;
/** Lama layar utuh ditahan saat animasi dimatikan (HP ringan / reduce motion). */
const STATIC_HOLD_MS = { first: 1200, launch: 700 } as const;

export interface SplashScreenProps {
  /** 'first' = pertama kali buka (8,25 dtk), 'launch' = pembukaan biasa (2,7 dtk). */
  variant: SplashTimings['variant'];
  /** Dipanggil saat balok sudah menutup penuh, tepat sebelum terangkat: layar di bawah boleh mulai animasi masuk. */
  onReveal?: () => void;
  onFinish: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ variant, onReveal, onFinish }) => {
  const { width, height } = useWindowDimensions();
  const { capabilities } = useDeviceTier();
  const reduceMotion = useReducedMotion();
  const animate = capabilities.enableAnimations && !reduceMotion;
  const tl = timingsFor(variant);
  const isFirst = variant === 'first';

  // Kanvas 1080x1920 diskalakan ke lebar layar; tinggi sisa dibagi rata atas-bawah.
  const s = width / ART_W;
  const viewH = height / s;
  const yOff = (viewH - ART_H) / 2;
  const viewBox = `0 ${-yOff} ${ART_W} ${viewH}`;
  const px = (unit: number) => unit * s;
  const topOf = (y: number) => (y + yOff) * s;

  const time = useSharedValue(0);
  const finished = useRef(false);
  // Callback induk disimpan di ref: induk membuat fungsi baru tiap render (mis. saat onReveal
  // mengubah state), dan bila `finish` ikut berganti, efek animasi di bawah dijalankan ulang
  // sehingga splash mulai lagi dari awal.
  const onRevealRef = useRef(onReveal);
  const onFinishRef = useRef(onFinish);
  onRevealRef.current = onReveal;
  onFinishRef.current = onFinish;
  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    onRevealRef.current?.();
    onFinishRef.current();
  }, []);

  useEffect(() => {
    if (!animate) {
      time.value = tl.settled;
      const id = setTimeout(finish, STATIC_HOLD_MS[variant]);
      return () => clearTimeout(id);
    }
    time.value = 0;
    time.value = withTiming(
      tl.total,
      { duration: tl.total * 1000, easing: Easing.linear },
      (done) => {
        if (done) runOnJS(finish)();
      }
    );
    return () => cancelAnimation(time);
  }, [animate, finish, time, tl.settled, tl.total, variant]);

  // --- Lapisan panduan (hanya pertama kali buka) ---
  const guideVProps = useAnimatedProps(() => {
    const p = seg(time.value, tl.guideV, EASE_EXPO);
    return { strokeDashoffset: (1 - p) * (viewH + 4), opacity: Math.min(1, p / 0.18) };
  });
  const guideHProps = useAnimatedProps(() => {
    const p = seg(time.value, tl.guideH, EASE_EXPO);
    return { strokeDashoffset: (1 - p) * (ART_W + 4), opacity: Math.min(1, p / 0.18) };
  });
  const cornerStyle = useAnimatedStyle(() => ({
    opacity: seg(time.value, tl.corner, EASE_EXPO),
  }));

  // --- Emblem ---
  const heroLiftPx = px(tl.heroLiftFrom); // dihitung di luar worklet (px bukan worklet)
  const heroStyle = useAnimatedStyle(() => {
    const p = seg(time.value, tl.heroLift, tl.letterEase);
    return {
      opacity: seg(time.value, tl.heroFade, EASE_EXPO),
      transform: [{ translateY: (1 - p) * heroLiftPx }],
    };
  });
  const shadowCoverProps = useAnimatedProps(() => {
    const x = mix(96, 950, seg(time.value, tl.shadow, EASE_SWEEP));
    return { x, width: Math.max(0, 952 - x) };
  });
  const blueCoverProps = useAnimatedProps(() => ({
    x: mix(-600, 880, seg(time.value, tl.blueSweep, EASE_SWEEP)),
  }));
  const chevCoverProps = useAnimatedProps(() => ({
    x: mix(-290, 450, seg(time.value, tl.chevSweep, EASE_SWEEP)),
  }));
  const squircleProps = useAnimatedProps(() => {
    const p = seg(time.value, tl.squircle, EASE_EXPO);
    return { strokeDashoffset: (1 - p) * SQUIRCLE_LEN, opacity: Math.min(1, p / 0.08) };
  });
  const chevStrokeProps = useAnimatedProps(() => {
    const p = seg(time.value, tl.chevDraw, EASE_EXPO);
    return { strokeDashoffset: (1 - p) * CHEV_LEN, opacity: Math.min(1, p / 0.08) };
  });
  const rulerProps = useAnimatedProps(() => {
    const p = seg(time.value, tl.ruler, EASE_EXPO);
    return { y: 206 + 760 * (1 - p), opacity: Math.min(1, p / 0.18) };
  });
  const tickProps = tl.ticks.map((timing) =>
    // eslint-disable-next-line react-hooks/rules-of-hooks -- jumlah tick tetap (4) di tiap render
    useAnimatedProps(() => {
      const p = seg(time.value, timing, EASE_EXPO);
      return { x2: 274 + 72 * p, opacity: Math.min(1, p / 0.2) };
    })
  );
  const dotProps = useAnimatedProps(() => {
    const p = seg(time.value, tl.dot);
    let ty = 0;
    let sx = 1;
    let sy = 1;
    let opacity = 1;
    if (isFirst) {
      const d = dotDrop(p);
      ty = d[0];
      sx = d[1];
      sy = d[2];
      opacity = d[3];
    } else {
      const d = dotTick(p);
      sx = d[0];
      sy = d[1];
    }
    const ry = 42 * sy;
    // Skala berporos di dasar bola (y = 268), seperti transform-origin 50% 100% di SVG.
    return { cy: 268 - ry + ty, rx: 42 * sx, ry, opacity };
  });
  const ringProps = tl.rings.map((timing) =>
    // eslint-disable-next-line react-hooks/rules-of-hooks -- jumlah cincin tetap (2) di tiap render
    useAnimatedProps(() => {
      const r = ringPulse(seg(time.value, timing), tl.ringEndScale);
      return { opacity: r[0], r: 42 * r[1] };
    })
  );

  const pillW = px(640);
  const pillH = px(76);
  const pillBorder = Math.max(2, px(5));
  const letterSize = px(132);

  // Penutup: dua balok warna merek (kuning, biru) naik dari bawah menutup splash, lalu
  // terangkat keluar ke atas dan menyingkap layar aplikasi di bawahnya (tanpa latar krem).
  const bandColors = [C.primary, C.periwinkle] as const;
  const coverDone = Math.max(...tl.bandCover.map(([start, dur]) => start + dur));
  const bandTravel = height * 1.25;
  const bandStyles = [0, 1].map((i) =>
    // eslint-disable-next-line react-hooks/rules-of-hooks
    useAnimatedStyle(() => {
      const up = seg(time.value, tl.bandCover[i]!, tl.bandEase);
      const out = seg(time.value, tl.bandLift[i]!, tl.bandEase);
      // Jarak lebih besar dari tinggi layar supaya balok tidak mengintip di area bilah navigasi.
      return {
        opacity: up > 0 ? 1 : 0,
        transform: [{ translateY: (1 - up) * bandTravel - out * bandTravel }],
      };
    })
  );
  // Setelah dua balok menutup penuh, isi splash disembunyikan agar tidak muncul lagi saat balok terangkat.
  const revealOnce = useCallback(() => onRevealRef.current?.(), []);
  useAnimatedReaction(
    () => time.value >= coverDone,
    (now, prev) => {
      if (now && !prev) runOnJS(revealOnce)();
    }
  );
  const contentStyle = useAnimatedStyle(() => ({ opacity: time.value >= coverDone ? 0 : 1 }));
  return (
    <View style={styles.root} pointerEvents="auto">
      <Animated.View style={[styles.swipe, contentStyle]}>
      {tl.showGuides && (
        <>
          <Svg style={styles.layer} width={width} height={height} viewBox={viewBox}>
            <G opacity={0.16} stroke={C.ink} strokeWidth={2} fill="none">
              <AnimatedLine
                x1={80}
                y1={-yOff}
                x2={80}
                y2={ART_H + yOff}
                strokeDasharray={[viewH + 4]}
                animatedProps={guideVProps}
              />
              <AnimatedLine
                x1={1000}
                y1={-yOff}
                x2={1000}
                y2={ART_H + yOff}
                strokeDasharray={[viewH + 4]}
                animatedProps={guideVProps}
              />
              <AnimatedLine
                x1={0}
                y1={220}
                x2={ART_W}
                y2={220}
                strokeDasharray={[ART_W + 4]}
                animatedProps={guideHProps}
              />
              <AnimatedLine
                x1={0}
                y1={1700}
                x2={ART_W}
                y2={1700}
                strokeDasharray={[ART_W + 4]}
                animatedProps={guideHProps}
              />
            </G>
          </Svg>
          <Animated.View style={[styles.layer, cornerStyle]} pointerEvents="none">
            <Svg width={width} height={height} viewBox={viewBox}>
              <G stroke={C.ink} strokeWidth={5} fill="none" strokeLinecap="square" opacity={0.35}>
                <Path d="M116,256 L80,256 L80,220 L116,220" />
                <Path d="M964,256 L1000,256 L1000,220 L964,220" />
                <Path d="M116,1664 L80,1664 L80,1700 L116,1700" />
                <Path d="M964,1664 L1000,1664 L1000,1700 L964,1700" />
              </G>
            </Svg>
          </Animated.View>
        </>
      )}

      {/* Emblem: naik sebagai satu lapisan (transform RN di UI thread) */}
      <Animated.View style={[styles.layer, heroStyle]} pointerEvents="none">
        <Svg width={width} height={height} viewBox={viewBox}>
          <Defs>
            <ClipPath id="sq">
              <Rect x={74} y={74} width={844} height={844} rx={182} />
            </ClipPath>
            <ClipPath id="chev">
              <Polygon points={CHEV_POINTS} />
            </ClipPath>
          </Defs>
          <G transform="translate(540 740) scale(0.72) translate(-508 -508)">
            {/* Bayangan keras + penutup yang tersingkap kiri ke kanan */}
            <Rect x={98} y={98} width={844} height={844} rx={182} fill={C.ink} />
            <AnimatedRect
              y={92}
              height={856}
              fill={C.paper}
              animatedProps={shadowCoverProps}
            />
            {/* Dasar kertas agar bagian dalam tidak pernah hitam */}
            <Rect x={74} y={74} width={844} height={844} rx={182} fill={C.paper} />

            <G clipPath="url(#sq)">
              <Rect x={74} y={74} width={844} height={844} fill={C.periwinkle} />
              {/* Huruf K putih digambar DI BAWAH penutup kertas, supaya tidak tampak ungu sebelum sapuan biru lewat */}
              <Polygon points={CHEV_POINTS} fill={C.white} />
              <G clipPath="url(#chev)">
                <G transform="translate(609 554) rotate(45)">
                  <AnimatedRect
                    y={-400}
                    width={1200}
                    height={800}
                    fill={C.periwinkle}
                    animatedProps={chevCoverProps}
                  />
                </G>
              </G>

              {/* Sapuan diagonal 45 derajat: penutup kertas bergeser membuka biru */}
              <G transform="translate(496 496) rotate(45)">
                <AnimatedRect
                  y={-700}
                  width={2200}
                  height={1400}
                  fill={C.paper}
                  animatedProps={blueCoverProps}
                />
              </G>

              <AnimatedRect
                x={240}
                width={140}
                height={580}
                rx={16}
                fill={C.primary}
                stroke={C.ink}
                strokeWidth={20}
                animatedProps={rulerProps}
              />
              <G stroke={C.ink} strokeWidth={14} strokeLinecap="round">
                {[316, 436, 556, 676].map((y, i) => (
                  <AnimatedLine
                    key={y}
                    x1={274}
                    y1={y}
                    y2={y}
                    animatedProps={tickProps[i]}
                  />
                ))}
              </G>

              <AnimatedPath
                d={CHEV_PATH}
                fill="none"
                stroke={C.ink}
                strokeWidth={20}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={[CHEV_LEN]}
                animatedProps={chevStrokeProps}
              />

              {ringProps.map((rp, i) => (
                <AnimatedCircle
                  key={i}
                  cx={662}
                  cy={226}
                  fill="none"
                  stroke={C.coral}
                  strokeWidth={10}
                  animatedProps={rp}
                />
              ))}
              <AnimatedEllipse
                cx={662}
                fill={C.coral}
                stroke={C.ink}
                strokeWidth={20}
                animatedProps={dotProps}
              />
            </G>

            <AnimatedRect
              x={74}
              y={74}
              width={844}
              height={844}
              rx={182}
              fill="none"
              stroke={C.ink}
              strokeWidth={20}
              strokeLinecap="round"
              strokeDasharray={[SQUIRCLE_LEN]}
              animatedProps={squircleProps}
            />
          </G>
        </Svg>
      </Animated.View>

      {/* Wordmark KAWAL per huruf, terpotong di pita 170 satuan */}
      <View
        style={[styles.clipBand, { top: topOf(1110), height: px(170) }]}
        pointerEvents="none"
      >
        {LETTERS.map((ch, i) => (
          <SplashRise
            key={i}
            time={time}
            timing={tl.letters[i]!}
            ease={tl.letterEase}
            distance={px(150)}
            style={{ position: 'absolute', left: px(LETTER_X[i]! - 65), width: px(130), top: 0 }}
          >
            <SplashLetter
              char={ch}
              size={letterSize}
              width={px(130)}
              height={px(170)}
              baseline={px(130)}
            />
          </SplashRise>
        ))}
      </View>

      {/* Pill badge */}
      <SplashRise
        time={time}
        timing={tl.pill}
        ease={tl.letterEase}
        distance={px(48)}
        style={{ position: 'absolute', left: px(220), top: topOf(1322), width: pillW + px(8), height: pillH + px(8) }}
      >
        <View style={[styles.pillShadow, { left: px(8), top: px(8), width: pillW, height: pillH, borderRadius: px(10) }]} />
        <View
          style={[
            styles.pillBody,
            { left: 0, top: 0, width: pillW, height: pillH, borderRadius: px(10), borderWidth: pillBorder },
          ]}
        >
          <SplashRise time={time} timing={tl.pillText} ease={EASE_EXPO} distance={0}>
            <Text
              style={[styles.pillText, { fontSize: px(31), letterSpacing: px(2) }]}
              allowFontScaling={false}
              numberOfLines={1}
            >
              {BRAND.splashBadge}
            </Text>
          </SplashRise>
        </View>
      </SplashRise>

      {/* Tagline */}
      <SplashRise
        time={time}
        timing={tl.tag}
        ease={tl.letterEase}
        distance={px(28)}
        style={{ position: 'absolute', left: 0, right: 0, top: topOf(1458) }}
      >
        <Text
          style={[styles.tagline, { position: 'relative', fontSize: px(40), lineHeight: px(56) }]}
          allowFontScaling={false}
        >
          {BRAND.tagline}
        </Text>
      </SplashRise>

      </Animated.View>

      {animate &&
        bandColors.map((color, i) => (
          <Animated.View
            key={i}
            pointerEvents="none"
            style={[styles.band, { backgroundColor: color }, bandStyles[i]]}
          />
        ))}
      {isFirst && (
        <Pressable
          style={styles.layer}
          accessibilityRole="button"
          accessibilityLabel="Lewati pembuka"
          onPress={() => {
            if (time.value > 1.5) finish();
          }}
        />
      )}
    </View>
  );
};
