import React, { useCallback, useEffect, useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { KAYO_IDLE, clamp01, kayoEyes, ring, smooth } from '../../../../domain/kayo.ts';
import { LOGO } from '../../../../domain/logoMark.ts';
import { useMotion } from '../../../../features/device/useMotion.ts';
import { useThemedStyles } from '../../../../theme/ThemeProvider.tsx';
import { EYES_VIEW_BOX, EYE_COLOR, kayoStyles } from '../../../splash/kayo.styles.ts';
import { createStyles } from '../about.styles.ts';

/** Animated bawaan, bukan Reanimated: layar ini punya Modal (lihat `heroDrop.ts`). */
const HOP_SECONDS = 1.25;
const IDLE_SECONDS = 4.8;
const STEPS = Array.from({ length: 76 }, (_, i) => i / 75);
const along = (value: Animated.Value, seconds: number, f: (s: number) => number) =>
  value.interpolate({ inputRange: STEPS, outputRange: STEPS.map((q) => f(q * seconds)) });
const degrees = (value: Animated.Value, seconds: number, f: (s: number) => number) =>
  value.interpolate({ inputRange: STEPS, outputRange: STEPS.map((q) => `${f(q * seconds).toFixed(2)}deg`) });

const jump = (s: number) => clamp01(s / 0.45);
const land = (s: number) => (s < HOP_SECONDS ? ring(s - 0.41, 19, 7) : 0);
const lift = (s: number) => -136 * jump(s) * (1 - jump(s));
const wave = (s: number) => smooth((s - 0.45) / 0.1) * (1 - smooth((s - 0.95) / 0.15));
const ears = (s: number) => (s < 1.1 ? 0.8 * Math.sin(s * 17) * (1 - smooth((s - 0.9) / 0.2)) : 0) + 0.8 * land(s);
const smiling = (s: number) => (s > 0.02 && s < 1.12 ? 1 : 0);
const breath = (s: number) => 0.015 * Math.sin((s / IDLE_SECONDS) * Math.PI * 4);
const blink = (s: number) => ((s > 0.4 && s < 0.52) || (s > 3.9 && s < 4.02) ? 0.12 : 1);
const glance = (s: number) =>
  -9 * smooth((s - 1.55) / 0.1) * (1 - smooth((s - 2.35) / 0.1)) + 9 * smooth((s - 2.4) / 0.1) * (1 - smooth((s - 3.15) / 0.1));

const OPEN = kayoEyes(KAYO_IDLE);
const SMILE = kayoEyes({ ...KAYO_IDLE, happy: 1 });

const Eyes: React.FC<{ art: [string, number] }> = ({ art }) => (
  <View style={kayoStyles.eyesArt}>
    <Svg width="100%" height="100%" viewBox={EYES_VIEW_BOX}>
      <Path d={art[0]} strokeWidth={art[1]} stroke={EYE_COLOR} strokeLinecap="round" fill="none" />
    </Svg>
  </View>
);

/** Kayo di layar Tentang; menyapa saat layar dibuka dan tiap kali diketuk. */
export const KayoHello: React.FC = () => {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const motion = useMotion();
  const [hop] = useState(() => new Animated.Value(1));
  const [idle] = useState(() => new Animated.Value(0));

  const greet = useCallback(() => {
    hop.setValue(0);
    Animated.timing(hop, { toValue: 1, duration: HOP_SECONDS * 1000, easing: Easing.linear, useNativeDriver: true }).start();
  }, [hop]);
  useEffect(() => {
    if (!motion.enabled) return undefined;
    const loop = Animated.loop(
      Animated.timing(idle, { toValue: 1, duration: IDLE_SECONDS * 1000, easing: Easing.linear, useNativeDriver: true })
    );
    loop.start();
    const id = setTimeout(greet, 450);
    return () => {
      clearTimeout(id);
      loop.stop();
      idle.setValue(0);
    };
  }, [greet, idle, motion.enabled]);

  const [move] = useState(() => ({
    body: {
      transform: [
        { translateY: along(hop, HOP_SECONDS, lift) },
        { rotate: degrees(hop, HOP_SECONDS, (s) => 7 * Math.sin(s * 8) * wave(s)) },
        { scaleX: Animated.multiply(along(hop, HOP_SECONDS, (s) => 1 + 0.14 * land(s)), along(idle, IDLE_SECONDS, (s) => 1 + breath(s))) },
        { scaleY: Animated.multiply(along(hop, HOP_SECONDS, (s) => 1 - 0.18 * land(s)), along(idle, IDLE_SECONDS, (s) => 1 - breath(s))) },
      ],
    },
    ears: [-9, 9].map((side) => ({ transform: [{ rotate: degrees(hop, HOP_SECONDS, (s) => ears(s) * side) }] })),
    shadow: { transform: [{ scaleX: along(hop, HOP_SECONDS, (s) => 1 + lift(s) / 100 + 0.12 * land(s)) }] },
    eyes: { transform: [{ translateX: along(idle, IDLE_SECONDS, glance) }, { scaleY: along(idle, IDLE_SECONDS, blink) }] },
  }));
  const smile = along(hop, HOP_SECONDS, smiling);
  const open = along(hop, HOP_SECONDS, (s) => 1 - smiling(s));
  const on = motion.enabled;

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t('about.kayoLabel')} onPress={greet} style={styles.kayoStage}>
      <Animated.View style={[styles.kayoShadow, on && move.shadow]} />
      <View style={styles.kayoFloor}>
        <Animated.View style={[kayoStyles.body, styles.kayoBody, on && move.body]}>
          {LOGO.rings.map((r, i) => (
            <Animated.View key={r.x} style={[kayoStyles.ring, { left: r.x }, on && move.ears[i]]} />
          ))}
          <View style={kayoStyles.shade} />
          <View style={kayoStyles.face} />
          <Animated.View style={[kayoStyles.eyes, styles.kayoEyes, { opacity: open }]}>
            <Animated.View style={[styles.kayoFill, on && move.eyes]}>
              <Eyes art={OPEN} />
            </Animated.View>
          </Animated.View>
          <Animated.View style={[kayoStyles.eyes, styles.kayoEyes, { opacity: smile }]}>
            <Eyes art={SMILE} />
          </Animated.View>
        </Animated.View>
      </View>
    </Pressable>
  );
};
