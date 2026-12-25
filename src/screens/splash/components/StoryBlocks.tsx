import React, { useState } from 'react';
import { Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { BookOpen, CircleHelp, FlaskConical, PencilLine, Users, type LucideIcon } from 'lucide-react-native';
import { clamp01, easeOut, springUp } from '../../../domain/kayo.ts';
import { BLOCKS, BLOCK_ORDER, HOPS, LANDS, ROW, clamorHop, type BlockKind, type BlockPose } from '../../../domain/splashStory.ts';
import { mix } from '../../../domain/splashTimeline.ts';
import { KAWAL_STORY as S } from '../../../theme/tokens.ts';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStoryTextStyles, stageStyles as styles } from '../story.styles.ts';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const LABELS = {
  quiz: 'splash.tagQuiz',
  practicum: 'splash.tagPracticum',
  task: 'splash.tagTask',
  meeting: 'splash.tagMeeting',
  exam: 'splash.tagExam',
} as const satisfies Record<BlockKind, string>;

const ICONS: Record<BlockKind, LucideIcon> = {
  quiz: CircleHelp,
  practicum: FlaskConical,
  task: PencilLine,
  meeting: Users,
  exam: BookOpen,
};

const ICON = 28;
const FALL = 0.36;
const CHECK_LENGTH = 22;
/** Ruang di kiri dan kanan isi kartu, supaya istilah panjang mengecil dan tidak keluar kartu. */
const CARD_PADDING = 24;
const STREAKS = [
  { at: 0.18, w: 7, h: 0.75 },
  { at: 0.5, w: 11, h: 1 },
  { at: 0.82, w: 7, h: 0.6 },
];

interface BlockProps {
  index: number;
  time: SharedValue<number>;
  poses: SharedValue<BlockPose[]>;
  /** Pelajar sekolah memakai istilahnya sendiri (PR, Ulangan, Ekskul). */
  school: boolean;
}

/** Satu jadwal: kartu di tumpukan yang bisa memanjang jadi baris hari, lalu dicentang. */
const Block: React.FC<BlockProps> = ({ index, time, poses, school }) => {
  const { t } = useTranslation();
  const textStyles = useThemedStyles(createStoryTextStyles);
  const spec = BLOCKS[index]!;
  const Icon = ICONS[spec.kind];
  const colors = S.block[spec.kind];
  const land = LANDS[spec.land]!;
  const labelWidth = useSharedValue(0);
  const [strikeWidth, setStrikeWidth] = useState(0);
  const measure = (e: LayoutChangeEvent) => {
    labelWidth.value = e.nativeEvent.layout.width;
    setStrikeWidth(e.nativeEvent.layout.width + 5);
  };

  const anchor = useAnimatedStyle(() => {
    const p = poses.value[index]!;
    if (!p.visible) return { opacity: 0 };
    return {
      opacity: 1,
      transform: [
        { translateX: p.x },
        { translateY: p.y + p.h / 2 },
        { rotate: `${p.angle}deg` },
        { scaleX: p.sx },
        { scaleY: p.sy },
      ],
    };
  });
  // Ukuran hanya berubah saat kartu memanjang jadi baris; di luar itu tidak ada yang dihitung ulang.
  const w = useDerivedValue(() => poses.value[index]!.w);
  const h = useDerivedValue(() => poses.value[index]!.h);
  const row = useDerivedValue(() => poses.value[index]!.row);
  const done = useDerivedValue(() => Math.min(1, Math.max(0, time.value - HOPS[index]!)));
  const alert = useDerivedValue(() => clamorHop(index, time.value)[1]);
  const falling = useDerivedValue(() => {
    const s = time.value - land;
    return s > -FALL && s < 0 ? 1 + s / FALL : -1;
  });

  const box = useAnimatedStyle(() => ({
    left: -w.value / 2,
    top: -h.value,
    width: w.value,
    height: h.value,
    borderRadius: mix(spec.r, ROW.r, row.value),
  }));
  const face = useAnimatedStyle(() => ({ bottom: mix(10, 6, row.value), borderRadius: mix(spec.r, ROW.r, row.value) }));
  /** [kiri isi, tengah tegak, ukuran ikon, skala teks] */
  const content = useDerivedValue(() => {
    const fit = Math.min(1, (spec.w - CARD_PADDING - ICON - 9) / Math.max(1, labelWidth.value));
    const text = mix(fit, S.rowTextSize / S.blockTextSize, row.value);
    const icon = mix(ICON, 24, row.value);
    const total = icon + 9 + labelWidth.value * text;
    return [mix(-total / 2, -w.value / 2 + 20, row.value), -h.value / 2 - mix(5, 3, row.value), icon, text];
  });
  const iconStyle = useAnimatedStyle(() => {
    const c = content.value;
    return {
      opacity: done.value > 0 ? 0 : 1,
      transform: [{ translateX: c[0]! }, { translateY: c[1]! }, { scale: c[2]! / ICON }],
    };
  });
  const checkStyle = useAnimatedStyle(() => {
    if (done.value <= 0) return { opacity: 0 };
    const c = content.value;
    return {
      opacity: 1,
      transform: [{ translateX: c[0]! - 3 }, { translateY: c[1]! }, { scale: Math.max(0.01, springUp(done.value / 0.45)) }],
    };
  });
  const checkProps = useAnimatedProps(() => ({
    strokeDashoffset: CHECK_LENGTH * (1 - clamp01((done.value - 0.05) / 0.2)),
  }));
  const labelStyle = useAnimatedStyle(() => {
    const c = content.value;
    return {
      opacity: mix(1, 0.6, clamp01(done.value / 0.3)),
      transform: [{ translateX: c[0]! + c[2]! + mix(9, 14, row.value) }, { translateY: c[1]! }, { scale: c[3]! }],
    };
  });
  const strikeStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: Math.max(0.001, easeOut((done.value - 0.1) / 0.25)) }] }));
  const streakStyle = useAnimatedStyle(() =>
    falling.value < 0 ? { opacity: 0 } : { opacity: 1, transform: [{ scaleY: (46 + 90 * falling.value) / 136 }] }
  );
  const alertStyle = useAnimatedStyle(() =>
    alert.value < 0.03 ? { opacity: 0 } : { opacity: clamp01(alert.value * 12), transform: [{ translateY: -60 * alert.value }] }
  );

  return (
    <Animated.View style={[styles.anchor, anchor]}>
      <Animated.View style={[styles.streaks, { left: -spec.w / 2, top: -spec.h - 132, width: spec.w }, streakStyle]}>
        <Svg width={spec.w} height={136}>
          <Defs>
            <LinearGradient id="fall" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={S.text} stopOpacity={0} />
              <Stop offset="1" stopColor={S.text} stopOpacity={0.34} />
            </LinearGradient>
          </Defs>
          {STREAKS.map((s) => (
            <Rect key={s.at} x={s.at * spec.w - s.w / 2} y={136 * (1 - s.h)} width={s.w} height={136 * s.h} rx={s.w / 2} fill="url(#fall)" />
          ))}
        </Svg>
      </Animated.View>
      <Animated.View style={[styles.alert, { top: -spec.h - 36 }, alertStyle]}>
        {[-1, 0, 1].map((side) => (
          <View
            key={side}
            style={[styles.alertLine, { left: 58 + side * 34, top: 10 + Math.abs(side) * 8, transform: [{ rotate: `${side * 28}deg` }] }]}
          />
        ))}
      </Animated.View>
      <Animated.View style={[styles.blockBox, { backgroundColor: colors.edge }, box]}>
        <Animated.View style={[styles.blockFace, { backgroundColor: colors.fill }, face]} />
      </Animated.View>
      <Animated.View style={[styles.blockIcon, iconStyle]}>
        <Icon size={ICON} color={S.ink} strokeWidth={2.3} />
      </Animated.View>
      <Animated.View style={[styles.blockCheck, checkStyle]}>
        <Svg width={30} height={30} viewBox="-15 -15 30 30">
          <Path d="M-15 0A15 15 0 1 0 15 0A15 15 0 1 0 -15 0Z" fill={S.ground} />
          <AnimatedPath
            animatedProps={checkProps}
            d="M-6.5 .5L-1.7 5.2L6.5 -5"
            stroke={S.line}
            strokeWidth={3.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={[CHECK_LENGTH, CHECK_LENGTH]}
            fill="none"
          />
        </Svg>
      </Animated.View>
      <Animated.View style={[styles.blockLabel, labelStyle]}>
        <View style={styles.blockRow}>
          <Text style={textStyles.block} onLayout={measure} numberOfLines={1} allowFontScaling={false}>
            {t(LABELS[spec.kind], { context: school ? 'school' : undefined })}
          </Text>
        </View>
        <Animated.View style={[styles.blockStrike, { width: strikeWidth }, strikeStyle]} />
      </Animated.View>
    </Animated.View>
  );
};

export type StoryBlocksProps = Omit<BlockProps, 'index'>;

export const StoryBlocks: React.FC<StoryBlocksProps> = (props) => (
  <>
    {BLOCK_ORDER.map((i) => (
      <Block key={i} index={i} {...props} />
    ))}
  </>
);
