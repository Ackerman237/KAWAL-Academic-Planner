import React, { useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight, ChevronLeft, Pointer, type LucideIcon } from 'lucide-react-native';
import { Pressable } from '../KawalPressable.tsx';
import { StepDots } from './StepDots.tsx';
import { placeCard, scrimPath, type TutorialHighlight } from '../../../domain/tutorial.ts';
import { useMotion } from '../../../features/device/useMotion.ts';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';

export interface AppSpotlightProps {
  screen: { width: number; height: number };
  /** `null` selama sasarannya belum terukur: tirai utuh tanpa kartu. */
  hole: TutorialHighlight | null;
  icon: LucideIcon;
  title: string;
  body: string;
  index: number;
  total: number;
  skipLabel: string;
  backLabel: string;
  nextLabel: string;
  tapLabel: string;
  stepLabel: string;
  /** Pengguna harus menekan elemen yang menyala; tidak ada tombol lanjut. */
  tap?: boolean;
  /** Elemen yang menyala boleh ditekan. */
  touchable?: boolean;
  onBack?: () => void;
  onNext: () => void;
  onSkip: () => void;
}

/** Tur awal: tirai dengan lubang di elemen asli, cincin kuning, dan kartu penjelasan (23:8245). */
export function AppSpotlight({
  screen, hole, icon: Icon, title, body, index, total, skipLabel, backLabel, nextLabel, tapLabel, stepLabel,
  tap, touchable, onBack, onNext, onSkip,
}: AppSpotlightProps) {
  const styles = useThemedStyles(createStyles);
  const { tour, colors } = useTheme().theme.kawal;
  const insets = useSafeAreaInsets();
  const motion = useMotion();
  const [cardHeight, setCardHeight] = useState<number>(tour.cardHeight);
  const [enter] = useState(() => new Animated.Value(0));
  const [pulse] = useState(() => new Animated.Value(0));
  const visible = hole !== null;

  const skip = useRef(onSkip);
  skip.current = onSkip;
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      skip.current();
      return true;
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!visible) return;
    enter.setValue(0);
    const show = Animated.timing(enter, {
      toValue: 1,
      duration: motion.ms(tour.enterMs),
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    show.start();
    return () => show.stop();
  }, [visible, enter, motion, tour.enterMs]);

  useEffect(() => {
    if (!motion.enabled) return;
    const loop = Animated.loop(
      Animated.timing(pulse, { toValue: 1, duration: tour.pulseMs, easing: Easing.inOut(Easing.sin), useNativeDriver: true })
    );
    loop.start();
    return () => loop.stop();
  }, [motion, pulse, tour.pulseMs]);

  const width = Math.min(tour.cardWidth, screen.width - tour.margin * 2);
  const place =
    hole &&
    placeCard({
      hole,
      card: { width, height: cardHeight },
      screen,
      insets: { top: insets.top + tour.margin, bottom: insets.bottom + tour.margin },
      gap: tour.gap,
      margin: tour.margin,
      tailInset: tour.cardRadius,
    });

  // Kotak sorotan dipecah jadi empat supaya lubangnya bisa disentuh saat diminta.
  const blockers =
    hole && (tap || touchable)
      ? [
          { top: 0, left: 0, right: 0, height: hole.y },
          { top: hole.y + hole.height, left: 0, right: 0, bottom: 0 },
          { top: hole.y, left: 0, width: hole.x, height: hole.height },
          { top: hole.y, left: hole.x + hole.width, right: 0, height: hole.height },
        ]
      : [StyleSheet.absoluteFillObject];

  const ring = (extra: number) =>
    hole && {
      left: hole.x - extra,
      top: hole.y - extra,
      width: hole.width + extra * 2,
      height: hole.height + extra * 2,
      borderRadius: hole.radius + extra,
    };

  return (
    <View style={styles.layer} pointerEvents="box-none">
      {blockers.map((position, i) => (
        <View key={i} style={[styles.blocker, position]} onStartShouldSetResponder={() => true} />
      ))}
      <Svg pointerEvents="none" width={screen.width} height={screen.height} viewBox={`0 0 ${screen.width} ${screen.height}`} style={StyleSheet.absoluteFill}>
        <Path fillRule="evenodd" fill={tour.scrim} fillOpacity={tour.scrimOpacity} d={scrimPath(screen.width, screen.height, hole)} />
      </Svg>

      {hole && place && (
        <>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.pulse,
              ring(tour.pulseInset),
              { opacity: motion.enabled ? pulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.25, 1, 0.25] }) : 1 },
            ]}
          />
          <View pointerEvents="none" style={[styles.ring, ring(0)]} />

          <Animated.View
            onLayout={(e) => setCardHeight(e.nativeEvent.layout.height)}
            style={[
              styles.card,
              {
                width,
                left: place.left,
                top: place.top,
                opacity: enter,
                transform: [
                  { translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [place.side === 'below' ? -tour.rise : tour.rise, 0] }) },
                ],
              },
            ]}
          >
            <View
              style={[
                styles.tail,
                { left: place.tail - tour.tail / 2 },
                place.side === 'below' ? styles.tailTop : styles.tailBottom,
              ]}
            />
            <View accessible accessibilityLiveRegion="polite" accessibilityLabel={`${stepLabel}. ${title}. ${body}`}>
              <View style={styles.head}>
                <View style={styles.tile}>
                  <Icon size={tour.tileIcon} strokeWidth={2} color={colors.primary} />
                </View>
                <StepDots index={index} total={total} />
              </View>
              <Text style={styles.title}>{title}</Text>
              <Text style={styles.body}>{body}</Text>
            </View>

            <View style={styles.actions}>
              <Pressable onPress={onSkip} hitSlop={12} accessibilityRole="button" style={styles.skip}>
                <Text style={styles.skipText}>{skipLabel}</Text>
              </Pressable>
              {onBack && (
                <Pressable onPress={onBack} style={styles.back} accessibilityRole="button" accessibilityLabel={backLabel}>
                  <ChevronLeft size={tour.backIcon} strokeWidth={2} color={colors.text} />
                </Pressable>
              )}
              {tap ? (
                <View style={styles.tapHint}>
                  <Pointer size={tour.tapIcon} strokeWidth={2} color={colors.primary} />
                  <Text style={styles.tapText} numberOfLines={1}>{tapLabel}</Text>
                </View>
              ) : (
                <Pressable onPress={onNext} style={styles.next} accessibilityRole="button">
                  <Text style={styles.nextText}>{nextLabel}</Text>
                  <ArrowRight size={tour.nextIcon} strokeWidth={2.2} color={colors.onPrimary} />
                </Pressable>
              )}
            </View>
          </Animated.View>
        </>
      )}
    </View>
  );
}

const createStyles = ({ kawal }: AppTheme) => {
  const { tour, colors, text, radius, border, space, alarm, shadows } = kawal;
  return StyleSheet.create({
    layer: { ...StyleSheet.absoluteFillObject, zIndex: 60 },
    blocker: { position: 'absolute' },
    ring: {
      position: 'absolute',
      borderWidth: tour.ring,
      borderColor: alarm.screen.accent,
      ...shadows.spotlight,
    },
    pulse: {
      position: 'absolute',
      borderWidth: tour.pulse,
      borderColor: tour.pulseColor,
    },
    card: {
      position: 'absolute',
      padding: space.s20,
      paddingBottom: space.s16,
      borderRadius: tour.cardRadius,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
      ...shadows.tour,
    },
    tail: {
      position: 'absolute',
      width: tour.tail,
      height: tour.tail,
      borderRadius: tour.tailRadius,
      backgroundColor: colors.surface,
      transform: [{ rotate: '45deg' }],
    },
    tailTop: { top: -tour.tail / 2 },
    tailBottom: { bottom: -tour.tail / 2 },
    head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    tile: {
      width: tour.tile,
      height: tour.tile,
      borderRadius: tour.tileRadius,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primarySoft,
    },
    title: { ...text.tourTitle, color: colors.text, marginTop: tour.titleTop },
    body: { ...text.tourBody, color: colors.textMuted, marginTop: tour.bodyTop },
    actions: { flexDirection: 'row', alignItems: 'center', gap: space.s8, marginTop: space.s16 },
    skip: { marginRight: 'auto' },
    skipText: { ...text.buttonSmall, color: colors.textMuted },
    back: {
      width: kawal.size.touch,
      height: kawal.size.touch,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: tour.line,
      borderColor: colors.line,
      backgroundColor: colors.surface,
    },
    next: {
      height: kawal.size.touch,
      flexDirection: 'row',
      alignItems: 'center',
      gap: tour.nextGap,
      paddingHorizontal: tour.nextPadding,
      borderRadius: radius.pill,
      backgroundColor: colors.primary,
    },
    nextText: { ...text.button, color: colors.onPrimary },
    tapHint: {
      height: kawal.size.touch,
      flexShrink: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.s8,
      paddingLeft: tour.tapPadding,
      paddingRight: space.s8,
      borderRadius: radius.pill,
      borderWidth: tour.line,
      borderColor: colors.primary,
      backgroundColor: colors.primarySoft,
    },
    tapText: { ...text.fieldLabel, color: colors.primary, flexShrink: 1 },
  });
};
