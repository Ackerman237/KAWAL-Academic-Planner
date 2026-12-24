import React, { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Pressable } from '../KawalPressable.tsx';
import { StepDots } from './StepDots.tsx';
import { useMotion } from '../../../features/device/useMotion.ts';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';

export interface AppTipBubbleProps {
  icon: LucideIcon;
  title: string;
  body: string;
  doneLabel: string;
  index: number;
  total: number;
  /** Ekor ke arah sasaran; tanpa sasaran tidak ada ekor. */
  tail?: { side: 'top' | 'bottom'; x: number };
  onDone: () => void;
  onHeight?: (height: number) => void;
  style?: StyleProp<ViewStyle>;
}

/** Gelembung tips kontekstual (23:8766). Hijau tua di kedua mode. */
export function AppTipBubble({
  icon: Icon, title, body, doneLabel, index, total, tail, onDone, onHeight, style,
}: AppTipBubbleProps) {
  const styles = useThemedStyles(createStyles);
  const { tour, hero } = useTheme().theme.kawal;
  const motion = useMotion();
  const [enter] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const show = Animated.timing(enter, {
      toValue: 1,
      duration: motion.ms(tour.enterMs),
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    show.start();
    return () => show.stop();
  }, [enter, motion, tour.enterMs]);

  const from = tail?.side === 'top' ? -tour.rise : tour.rise;
  return (
    <Animated.View
      onLayout={(e) => onHeight?.(e.nativeEvent.layout.height)}
      style={[
        styles.bubble,
        { opacity: enter, transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }] },
        style,
      ]}
    >
      {tail && (
        <View style={[styles.tail, { left: tail.x - tour.tail / 2 }, tail.side === 'top' ? styles.tailTop : styles.tailBottom]} />
      )}
      <View style={styles.row} accessible accessibilityLiveRegion="polite">
        <View style={styles.tile}>
          <Icon size={tour.tip.icon} strokeWidth={2} color={hero.bg} />
        </View>
        <View style={styles.texts}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.body}>{body}</Text>
        </View>
      </View>
      <View style={styles.foot}>
        {total > 1 ? <StepDots index={index} total={total} onDark /> : <View />}
        <Pressable onPress={onDone} style={styles.button} accessibilityRole="button">
          <Text style={styles.buttonText}>{doneLabel}</Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

const createStyles = ({ kawal }: AppTheme) => {
  const { tour, hero, alarm, text, radius, space, shadows } = kawal;
  const { tip } = tour;
  return StyleSheet.create({
    bubble: { padding: tip.padding, paddingBottom: space.s16, borderRadius: tip.radius, backgroundColor: hero.bg, ...shadows.tour },
    tail: {
      position: 'absolute',
      width: tour.tail,
      height: tour.tail,
      borderRadius: tour.tailRadius,
      backgroundColor: hero.bg,
      transform: [{ rotate: '45deg' }],
    },
    tailTop: { top: -tip.tailOut },
    tailBottom: { bottom: -tip.tailOut },
    row: { flexDirection: 'row', gap: space.s12 },
    tile: {
      width: tip.tile,
      height: tip.tile,
      borderRadius: radius.tile,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: alarm.screen.accent,
    },
    texts: { flex: 1 },
    title: { ...text.tipTitle, color: alarm.screen.text },
    body: { ...text.emptyBody, color: alarm.screen.soft },
    foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.s12 },
    button: {
      height: tip.button,
      paddingHorizontal: tip.buttonPadding,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: alarm.screen.accent,
    },
    buttonText: { ...text.buttonSmall, color: hero.bg },
  });
};
