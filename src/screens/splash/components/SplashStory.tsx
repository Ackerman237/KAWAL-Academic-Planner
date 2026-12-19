import React from 'react';
import { Pressable, Text, View, type ViewStyle } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { BRAND } from '../../../config/brand.ts';
import { SPLASH_FRAME, sample, type Key } from '../../../domain/splashTimeline.ts';
import { STORY, STORY_LAYOUT as L } from '../../../domain/splashStory.ts';
import { useSplashClock } from '../useSplashClock.ts';
import { useSplashSize } from '../useSplashSize.ts';
import { useHideNativeSplash } from '../useHideNativeSplash.ts';
import { SPLASH_COLORS as C, styles } from '../splash.styles.ts';
import { SplashBox } from './SplashBox.tsx';
import { SplashLayer } from './SplashLayer.tsx';
import { StoryEmblem } from './StoryEmblem.tsx';
import type { SplashVariantProps } from './types.ts';

/** Lama tampilan akhir ditahan saat animasi mati. */
const STATIC_HOLD_MS = 1200;
/** Ketukan lewati baru diterima setelah detik ini (hindari ketukan tak sengaja saat app terbuka). */
const SKIP_AFTER = 0.3;

const CARD_COLORS = [C.coral, C.primary, C.periwinkle, C.paper] as const;
const BLOCK_COLORS = [C.periwinkle, C.lilac] as const;
const LETTERS = ['K', 'A', 'W', 'A', 'L'] as const;

/** Cerita pertama kali buka (papan E): masalah mahasiswa, lalu KAWAL merapikannya. */
export const SplashStory: React.FC<SplashVariantProps> = ({ onReveal, onFinish }) => {
  const { t } = useTranslation();
  const { width, height, onLayout } = useSplashSize();
  const hideNativeSplash = useHideNativeSplash();
  const u = width / SPLASH_FRAME.w;
  const top0 = (height - SPLASH_FRAME.h * u) / 2;
  const fy = (y: number) => top0 + y * u;

  const { time, darkBar, finish } = useSplashClock({
    total: STORY.total,
    reveal: STORY.reveal,
    settled: STORY.settled,
    darkUntil: STORY.darkUntil,
    staticHoldMs: STATIC_HOLD_MS,
    ready: true,
    onReveal,
    onFinish,
  });

  const border = 2 * u;
  const shadow = 3 * u;
  const revealAt = STORY.reveal;

  // --- Gaya per waktu (worklet) ---
  const contentFrame = (tt: number): ViewStyle => {
    'worklet';
    return { opacity: tt >= revealAt ? 0 : 1 };
  };
  const opacityFrame = (keys: readonly Key[]) => (tt: number): ViewStyle => {
    'worklet';
    return { opacity: sample(tt, keys)[0]! };
  };
  const riseFrame = (keys: readonly Key[]) => (tt: number): ViewStyle => {
    'worklet';
    const v = sample(tt, keys);
    return { opacity: v[0]!, transform: [{ translateY: v[1]! * u }] };
  };
  const cardFrame = (keys: readonly Key[]) => (tt: number): ViewStyle => {
    'worklet';
    const v = sample(tt, keys);
    return {
      opacity: v[0]!,
      transform: [
        { translateX: v[1]! * u },
        { translateY: v[2]! * u },
        { rotate: `${v[3]!}deg` },
        { scale: v[4]! },
      ],
    };
  };
  const blockFrame = (keys: readonly Key[]) => (tt: number): ViewStyle => {
    'worklet';
    const v = sample(tt, keys);
    return {
      opacity: v[0]!,
      transform: [{ translateX: v[1]! * u }, { translateY: v[2]! * u }, { scale: v[4]! }],
    };
  };
  const alertFrame = (keys: readonly Key[]) => (tt: number): ViewStyle => {
    'worklet';
    return { opacity: sample(tt, keys)[3]! };
  };
  const clashFrame = (tt: number): ViewStyle => {
    'worklet';
    const v = sample(tt, STORY.clash);
    return { opacity: v[0]!, transform: [{ scale: v[1]! }, { rotate: `${v[2]!}deg` }] };
  };
  const rulerFrame = (tt: number): ViewStyle => {
    'worklet';
    const v = sample(tt, STORY.ruler);
    return {
      opacity: sample(tt, STORY.rulerOpacity)[0]!,
      transform: [
        { translateX: v[0]! * u },
        { translateY: v[1]! * u },
        { scaleX: v[2]! },
        { scaleY: v[3]! },
      ],
    };
  };
  const letterFrame = (keys: readonly Key[]) => (tt: number): ViewStyle => {
    'worklet';
    const v = sample(tt, keys);
    return {
      opacity: v[0]!,
      transform: [{ translateY: v[1]! * u }, { rotate: `${v[2]!}deg` }, { scale: v[3]! }],
    };
  };
  const bandFrame = (keys: readonly Key[]) => (tt: number): ViewStyle => {
    'worklet';
    const v = sample(tt, keys);
    return { transform: [{ translateY: v[0]! * height }, { skewY: `${v[1]!}deg` }] };
  };

  const captions = [t('splash.cap1'), t('splash.cap2'), t('splash.cap3')];
  const cards = [1, 2, 3, 4].map((n) => ({
    title: t(`splash.card${n}Title` as 'splash.card1Title'),
    sub: t(`splash.card${n}Sub` as 'splash.card1Sub'),
    badge: t(`splash.card${n}Badge` as 'splash.card1Badge'),
  }));
  const blocks = [t('splash.block1Title'), t('splash.block2Title')];
  const words = BRAND.tagline.split(' ');
  const textProps = { allowFontScaling: false } as const;

  return (
    <View
      style={styles.root}
      pointerEvents="auto"
      onLayout={(e) => {
        onLayout(e);
        hideNativeSplash();
      }}
    >
      <StatusBar
        style={darkBar ? 'light' : 'dark'}
        backgroundColor={darkBar ? C.ink : C.paper}
        animated
      />
      <SplashLayer time={time} frame={contentFrame} style={styles.paper}>
        {/* Judul tiap adegan */}
        {captions.map((text, i) => (
          <SplashLayer
            key={i}
            time={time}
            frame={riseFrame(STORY.captions[i]!)}
            style={[
              styles.absolute,
              { left: L.caption.x * u, right: L.caption.x * u, top: fy(i === 2 ? L.caption.topLong : L.caption.top) },
            ]}
          >
            <Text
              style={[styles.display, styles.caption, { fontSize: L.caption.size * u, lineHeight: L.caption.line * u }]}
              {...textProps}
            >
              {text}
            </Text>
          </SplashLayer>
        ))}

        {/* Penggaris: jatuh menjadi garis waktu, lalu menjadi batang K */}
        <SplashLayer
          time={time}
          frame={rulerFrame}
          style={[styles.absolute, { left: L.ruler.x * u, top: fy(L.ruler.top) }]}
        >
          <SplashBox
            width={L.ruler.w * u}
            height={L.ruler.h * u}
            radius={6 * u}
            border={border}
            shadow={shadow}
            color={C.primary}
          >
            {L.ruler.ticks.map((y) => (
              <View key={y} style={[styles.tick, { top: y * u, width: L.ruler.tickW * u, height: border }]} />
            ))}
          </SplashBox>
        </SplashLayer>

        {/* Kartu tugas */}
        {cards.map((c, i) => (
          <SplashLayer
            key={i}
            time={time}
            frame={cardFrame(STORY.cards[i]!)}
            style={[styles.absolute, { left: L.cards.x * u, top: fy(L.cards.tops[i]!) }]}
          >
            <SplashBox
              width={L.cards.w * u}
              height={L.cards.h * u}
              radius={10 * u}
              border={border}
              shadow={shadow}
              color={C.white}
              style={{ paddingHorizontal: 12 * u }}
            >
              <View style={[styles.cardRow, { gap: 8 * u }]}>
                <View style={{ gap: 2 * u, flexShrink: 1 }}>
                  <Text style={[styles.title, { fontSize: 14 * u }]} numberOfLines={1} {...textProps}>
                    {c.title}
                  </Text>
                  <Text style={[styles.sub, { fontSize: 12 * u }]} numberOfLines={1} {...textProps}>
                    {c.sub}
                  </Text>
                </View>
                <View
                  style={{
                    paddingVertical: 3 * u,
                    paddingHorizontal: 6 * u,
                    borderWidth: border,
                    borderRadius: 6 * u,
                    borderColor: C.ink,
                    backgroundColor: CARD_COLORS[i],
                  }}
                >
                  <Text
                    style={[styles.badge, { fontSize: 10.5 * u, letterSpacing: 0.42 * u }]}
                    {...textProps}
                  >
                    {c.badge}
                  </Text>
                </View>
              </View>
            </SplashBox>
          </SplashLayer>
        ))}

        {/* Dua jadwal yang bertabrakan */}
        {blocks.map((title, i) => (
          <SplashLayer
            key={i}
            time={time}
            frame={blockFrame(STORY.blocks[i]!)}
            style={[styles.absolute, { left: L.blocks.xs[i]! * u, top: fy(L.blocks.top) }]}
          >
            <SplashBox
              width={L.blocks.w * u}
              height={L.blocks.h * u}
              radius={10 * u}
              border={border}
              shadow={shadow}
              color={BLOCK_COLORS[i]!}
              style={{ paddingHorizontal: 12 * u }}
              overlay={
                <SplashLayer
                  time={time}
                  frame={alertFrame(STORY.blocks[i]!)}
                  style={[
                    styles.boxAlert,
                    { width: L.blocks.w * u, height: L.blocks.h * u, borderRadius: 10 * u, borderWidth: border },
                  ]}
                />
              }
            >
              <View style={[styles.blockCol, { gap: 2 * u }]}>
                <Text style={[styles.title, { fontSize: 14 * u }]} numberOfLines={1} {...textProps}>
                  {title}
                </Text>
                <Text style={[styles.subInk, { fontSize: 12 * u }]} numberOfLines={1} {...textProps}>
                  {t('splash.blockTime')}
                </Text>
              </View>
            </SplashBox>
          </SplashLayer>
        ))}
        <SplashLayer
          time={time}
          frame={clashFrame}
          style={[styles.absolute, { left: (width - L.clash.w * u) / 2, top: fy(L.clash.top) }]}
        >
          <SplashBox
            width={L.clash.w * u}
            height={L.clash.h * u}
            radius={6 * u}
            border={border}
            shadow={2 * u}
            color={C.coral}
            style={styles.clashBadge}
          >
            <Text style={[styles.badge, { fontSize: 11 * u, letterSpacing: 0.66 * u }]} {...textProps}>
              {t('splash.clash')}
            </Text>
          </SplashBox>
        </SplashLayer>

        {/* Emblem dirakit, KAWAL, tagline */}
        <StoryEmblem
          time={time}
          left={L.emblem.x * u}
          top={fy(L.emblem.top)}
          size={L.emblem.size * u}
        />
        <View style={[styles.centerRow, { top: fy(L.word.top), height: L.word.h * u, gap: L.word.gap * u }]}>
          {LETTERS.map((ch, i) => (
            <SplashLayer key={i} time={time} frame={letterFrame(STORY.letters[i]!)}>
              <Text style={[styles.display, { fontSize: L.word.size * u }]} {...textProps}>
                {ch}
              </Text>
            </SplashLayer>
          ))}
        </View>
        <View style={[styles.centerRow, { top: fy(L.tagline.top), gap: L.tagline.gap * u }]}>
          {words.map((w, i) => (
            <SplashLayer key={i} time={time} frame={riseFrame(STORY.wordAt(i))}>
              <Text style={[styles.tagWord, { fontSize: L.tagline.size * u }]} {...textProps}>
                {w}
              </Text>
            </SplashLayer>
          ))}
        </View>
        <SplashLayer
          time={time}
          frame={opacityFrame(STORY.hint)}
          style={[styles.absolute, { left: 0, right: 0, top: fy(L.hint.top) }]}
        >
          <Text style={[styles.hint, { fontSize: L.hint.size * u }]} {...textProps}>
            {t('splash.skipHint')}
          </Text>
        </SplashLayer>
      </SplashLayer>

      {/* Awal gelap (sama dengan splash bawaan Android) memudar ke krem */}
      <SplashLayer time={time} frame={opacityFrame(STORY.dark)} style={styles.dark} />

      {/* Sapuan dua balok menutup cerita, lalu terangkat menyingkap onboarding */}
      {STORY.bands.map((keys, i) => (
        <SplashLayer
          key={i}
          time={time}
          frame={bandFrame(keys)}
          style={[
            styles.band,
            {
              left: -0.1 * width,
              width: 1.2 * width,
              height,
              backgroundColor: i === 0 ? C.primary : C.periwinkle,
              borderTopWidth: shadow,
              borderBottomWidth: shadow,
            },
          ]}
        />
      ))}

      <Pressable
        style={styles.fill}
        accessibilityRole="button"
        accessibilityLabel={t('splash.skipLabel')}
        onPress={() => {
          if (time.value > SKIP_AFTER) finish();
        }}
      />
    </View>
  );
};
