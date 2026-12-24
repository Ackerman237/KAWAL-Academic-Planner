import React from 'react';
import { View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, type DerivedValue, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { RULER, SCISSORS_SIZE, penPose, rulerPose, scissorsPose, type ToolPose } from '../../../domain/splashTools.ts';
import { KAWAL_STORY as S } from '../../../theme/tokens.ts';
import { storyStyles as styles } from '../story.styles.ts';

export interface StoryToolProps {
  time: SharedValue<number>;
  u: number;
  frameTop: number;
}

/** Alat yang tak terlihat dibiarkan diam agar tidak ikut diperbarui tiap bingkai. */
function place(p: ToolPose, u: number, frameTop: number): ViewStyle {
  'worklet';
  if (p.opacity <= 0) return { opacity: 0 };
  return {
    opacity: p.opacity,
    transform: [{ translateX: p.x * u }, { translateY: frameTop + p.y * u }, { rotate: `${p.angle}rad` }],
  };
}

/** Penggaris; digambar di belakang barang jadwal. */
export const StoryRuler: React.FC<StoryToolProps> = ({ time, u, frameTop }) => {
  const style = useAnimatedStyle(() => place(rulerPose(time.value), u, frameTop));
  const ticks = Array.from({ length: Math.floor((RULER.width - 16) / 10) + 1 }, (_, i) => 8 + i * 10);
  return (
    <Animated.View pointerEvents="none" style={[styles.anchor, style]}>
      <Svg
        style={[styles.absolute, { left: (-RULER.width / 2) * u, top: (-RULER.height / 2) * u }]}
        width={RULER.width * u}
        height={RULER.height * u}
        viewBox={`0 0 ${RULER.width} ${RULER.height}`}
      >
        <Rect width={RULER.width} height={RULER.height} rx={5} fill={S.tool.ruler} />
        {ticks.map((x, i) => (
          <Line key={x} x1={x} x2={x} y1={0} y2={i % 5 === 0 ? 14 : 8} stroke={S.tool.ink} strokeWidth={1.6} />
        ))}
        <Circle cx={RULER.width - 14} cy={19} r={4} fill={S.tool.ink} />
      </Svg>
    </Animated.View>
  );
};

const Pen: React.FC<StoryToolProps> = ({ time, u, frameTop }) => {
  const style = useAnimatedStyle(() => place(penPose(time.value), u, frameTop));
  return (
    <Animated.View style={[styles.anchor, style]}>
      {/* Ujung pena tepat di titik jangkar. */}
      <Svg style={[styles.absolute, { left: 0, top: -13 * u }]} width={126 * u} height={26 * u} viewBox="0 0 126 26">
        <Path d="M0 13 L22 5 L22 21 Z" fill={S.tool.nib} />
        <Path d="M0 13 L9 9.7 L9 16.3 Z" fill={S.tool.ink} />
        <Rect x={22} y={4} width={74} height={18} rx={3} fill={S.tool.pen} />
        <Rect x={92} y={3} width={32} height={20} rx={7} fill={S.tool.cap} />
        <Rect x={70} y={0} width={46} height={4} rx={2} fill={S.tool.nib} />
      </Svg>
    </Animated.View>
  );
};

/** Satu belah gunting; porosnya tepat di tengah kotak gambar. */
const Blade: React.FC<{ u: number; pose: DerivedValue<ReturnType<typeof scissorsPose>>; side: 1 | -1 }> = ({ u, pose, side }) => {
  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: `${side * pose.value.open}rad` }, { scaleY: side }],
  }));
  return (
    <Animated.View style={[styles.absolute, { left: -60 * u, top: -34 * u }, style]}>
      <Svg width={120 * u} height={68 * u} viewBox="-60 -34 120 68">
        <Path d="M-52 0 L2 -7 L8 2 L0 4 Z" fill={S.tool.nib} />
        <Path d="M2 0 L24 12" stroke={S.tool.pen} strokeWidth={7} strokeLinecap="round" />
        <Circle cx={34} cy={19} r={11} stroke={S.tool.pen} strokeWidth={7} fill="none" />
      </Svg>
    </Animated.View>
  );
};

const Scissors: React.FC<StoryToolProps> = ({ time, u, frameTop }) => {
  const pose = useDerivedValue(() => scissorsPose(time.value));
  const style = useAnimatedStyle(() => {
    const placed = place(pose.value, u, frameTop);
    if (pose.value.opacity <= 0) return placed;
    return { ...placed, transform: [...(placed.transform as object[]), { scaleX: pose.value.face }] as ViewStyle['transform'] };
  });
  return (
    <Animated.View style={[styles.anchor, style]}>
      <Blade u={u * SCISSORS_SIZE} pose={pose} side={1} />
      <Blade u={u * SCISSORS_SIZE} pose={pose} side={-1} />
      <View style={[styles.pin, styles.pivotPin, { left: -3 * u, top: -3 * u, width: 6 * u, height: 6 * u, borderRadius: 3 * u }]} />
    </Animated.View>
  );
};

/** Pulpen dan gunting, digambar di depan barang jadwal. */
export const StoryTools: React.FC<StoryToolProps> = (props) => (
  <View pointerEvents="none" style={styles.fill}>
    <Pen {...props} />
    <Scissors {...props} />
  </View>
);
