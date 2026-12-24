import React from 'react';
import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, type SharedValue } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { BookOpenCheck, CircleHelp, FlaskConical, PencilLine, Users, type LucideIcon } from 'lucide-react-native';
import { TAG_KINDS, TAG_SIZE, tagPose, type TagKind } from '../../../domain/splashStory.ts';
import { KAWAL_STORY as S } from '../../../theme/tokens.ts';
import { storyStyles as styles } from '../story.styles.ts';

const LABELS = {
  quiz: 'splash.tagQuiz',
  practicum: 'splash.tagPracticum',
  task: 'splash.tagTask',
  meeting: 'splash.tagMeeting',
  exam: 'splash.tagExam',
} as const satisfies Record<TagKind, string>;

const ICONS: Record<TagKind, LucideIcon> = {
  quiz: CircleHelp,
  practicum: FlaskConical,
  task: PencilLine,
  meeting: Users,
  exam: BookOpenCheck,
};

interface TagProps {
  index: number;
  time: SharedValue<number>;
  line: SharedValue<number[]>;
  u: number;
  frameTop: number;
}

/** Satu barang jadwal dengan talinya; berputar di titik gantung seperti bandul. */
const Tag: React.FC<TagProps> = ({ index, time, line, u, frameTop }) => {
  const { t } = useTranslation();
  const kind = TAG_KINDS[index]!;
  const Icon = ICONS[kind];
  const w = TAG_SIZE.w * u;
  const h = TAG_SIZE.h * u;

  // Dihitung sekali per bingkai, dipakai ketiga gaya di bawah.
  const pose = useDerivedValue(() => tagPose(index, time.value, line.value));
  const anchor = useAnimatedStyle(() => ({
    opacity: pose.value.opacity,
    transform: [
      { translateX: pose.value.x * u },
      { translateY: frameTop + pose.value.y * u },
      { rotate: `${pose.value.angle}rad` },
      { scale: pose.value.scale },
    ],
  }));
  const thread = useAnimatedStyle(() => {
    const length = pose.value.thread * u;
    return { opacity: length > 1 ? 1 : 0, transform: [{ translateY: length / 2 - 0.5 }, { scaleY: length }] };
  });
  const body = useAnimatedStyle(() => ({ transform: [{ translateY: pose.value.thread * u }] }));

  return (
    <Animated.View style={[styles.anchor, anchor]}>
      <Animated.View style={[styles.thread, thread]} />
      <Animated.View style={[styles.anchor, body]}>
        <View
          style={[
            styles.tag,
            SHAPES[kind](u),
            { left: -w / 2, width: w, height: h, backgroundColor: S.tag[kind], gap: S.tagGap * u },
          ]}
        >
          <Icon size={S.tagIcon * u} color={S.tagDot} strokeWidth={2.4} />
          <Text style={[styles.tagText, { fontSize: S.tagTextSize * u }]} numberOfLines={1} allowFontScaling={false}>
            {t(LABELS[kind])}
          </Text>
        </View>
        {kind === 'meeting' && (
          <View style={[styles.bubbleTail, { left: -w / 4, top: h - 7 * u, width: 12 * u, height: 12 * u }]} />
        )}
        {/* Jepit kecil di ujung tali. */}
        <View style={[styles.pin, { left: -5 * u, top: -5 * u, width: 10 * u, height: 10 * u, borderRadius: 5 * u }]} />
      </Animated.View>
    </Animated.View>
  );
};

/** Tiap jenis punya bentuk sendiri. */
const SHAPES: Record<TagKind, (u: number) => object> = {
  quiz: (u) => ({ borderRadius: 21 * u }),
  practicum: (u) => ({ borderRadius: 8 * u, borderBottomLeftRadius: 20 * u, borderBottomRightRadius: 20 * u }),
  task: (u) => ({ borderRadius: 6 * u, borderBottomRightRadius: 22 * u }),
  meeting: (u) => ({ borderRadius: 14 * u }),
  exam: (u) => ({ borderRadius: 10 * u, borderTopLeftRadius: 22 * u, borderTopRightRadius: 22 * u }),
};

/** Yang bertali panjang digambar dulu, supaya talinya lewat di belakang kartu lain. */
const DRAW_ORDER = [1, 3, 5, 7, 9, 0, 2, 4, 6, 8];

export interface StoryTagsProps {
  time: SharedValue<number>;
  line: SharedValue<number[]>;
  u: number;
  frameTop: number;
}

/** Barang jadwal hiasan yang menggantung, terlepas, lalu tertata (bukan data pengguna). */
export const StoryTags: React.FC<StoryTagsProps> = (props) => (
  <View pointerEvents="none" style={styles.fill}>
    {DRAW_ORDER.map((i) => (
      <Tag key={i} index={i} {...props} />
    ))}
  </View>
);
