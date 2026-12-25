import React from 'react';
import { View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedProps,
  useAnimatedStyle,
  useDerivedValue,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { KAYO_BODY, kayoEyes, type KayoPose } from '../../../domain/kayo.ts';
import { LOGO } from '../../../domain/logoMark.ts';
import { KAWAL_STORY as S } from '../../../theme/tokens.ts';
import { EYES_VIEW_BOX, EYE_COLOR, kayoStyles as styles } from '../kayo.styles.ts';

const AnimatedPath = Animated.createAnimatedComponent(Path);

export interface KayoFigureProps {
  pose: SharedValue<KayoPose>;
  /** Kapan gambar ini yang dipakai, bila Kayo digambar di dua lapis. */
  shown?: SharedValue<boolean>;
}

/** Kayo menurut sikapnya; letaknya di telapak kaki, dalam satuan bingkai. */
export const KayoFigure: React.FC<KayoFigureProps> = ({ pose, shown }) => {
  const on = useDerivedValue(() => pose.value.visible && (shown?.value ?? true));
  const group = useAnimatedStyle(() => {
    if (!on.value) return { opacity: 0 };
    const p = pose.value;
    const sy = p.scale * p.sy;
    return {
      opacity: 1,
      transform: [
        { translateX: p.x - KAYO_BODY.w / 2 },
        { translateY: p.y - (sy + 1) * (KAYO_BODY.h / 2) },
        { rotate: `${p.angle}deg` },
        { scaleX: p.scale * p.sx * p.turn },
        { scaleY: sy },
      ],
    };
  });
  // Nilai angka dan teks tidak memicu apa pun selama tidak berubah.
  const ears = useDerivedValue(() => (on.value ? Math.round(pose.value.ears * 100) / 100 : 0));
  const flat = useDerivedValue(() => (on.value ? pose.value.flat : 0));
  const eyes = useDerivedValue(() => {
    if (!on.value) return '0|M0 0';
    const e = kayoEyes(pose.value);
    return `${e[1].toFixed(1)}|${e[0]}`;
  });
  const eyeProps = useAnimatedProps(() => {
    const cut = eyes.value.indexOf('|');
    return { strokeWidth: Number(eyes.value.slice(0, cut)), d: eyes.value.slice(cut + 1) };
  });
  const ringStyle = (side: 1 | -1) => () => {
    'worklet';
    return {
      transform: [
        { rotate: `${ears.value * 0.16 * side}rad` },
        { scaleY: 1 + 0.18 * Math.max(-1, Math.min(1, ears.value)) },
      ],
    };
  };
  const leftRing = useAnimatedStyle(ringStyle(-1));
  const rightRing = useAnimatedStyle(ringStyle(1));
  const shade = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(flat.value, [0, 1], [S.lineShade, S.line]) }));
  const eyeLift = useAnimatedStyle(() => ({ transform: [{ translateY: (-KAYO_BODY.shade / 2) * (1 - flat.value) }] }));

  return (
    <Animated.View pointerEvents="none" style={[styles.body, group]}>
      <Animated.View style={[styles.ring, { left: LOGO.rings[0].x }, leftRing]} />
      <Animated.View style={[styles.ring, { left: LOGO.rings[1].x }, rightRing]} />
      <Animated.View style={[styles.shade, shade]} />
      <View style={styles.face} />
      <Animated.View style={[styles.eyes, eyeLift]}>
        <View style={styles.eyesArt}>
          <Svg width="100%" height="100%" viewBox={EYES_VIEW_BOX}>
            <AnimatedPath
              animatedProps={eyeProps}
              stroke={EYE_COLOR}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </Svg>
        </View>
      </Animated.View>
    </Animated.View>
  );
};
