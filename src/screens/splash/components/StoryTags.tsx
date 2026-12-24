import React from 'react';
import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { BookOpenCheck, CircleHelp, FlaskConical, PencilLine, Users, type LucideIcon } from 'lucide-react-native';
import { TAG_KINDS, TAG_SIZE, type TagKind, type TagPose } from '../../../domain/splashStory.ts';
import { KAWAL_STORY as S } from '../../../theme/tokens.ts';
import { createStoryTextStyles, storyStyles as styles } from '../story.styles.ts';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';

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
  poses: SharedValue<TagPose[]>;
  u: number;
  frameTop: number;
  /** Pelajar sekolah memakai istilahnya sendiri (PR, Ulangan, Ekskul). */
  school: boolean;
}

/** Satu barang jadwal; berayun di titik gantung seperti bandul (talinya digambar StoryRope). */
const Tag: React.FC<TagProps> = ({ index, poses, u, frameTop, school }) => {
  const { t } = useTranslation();
  const textStyles = useThemedStyles(createStoryTextStyles);
  const kind = TAG_KINDS[index]!;
  const Icon = ICONS[kind];
  const w = TAG_SIZE.w * u;
  const h = TAG_SIZE.h * u;

  const anchor = useAnimatedStyle(() => {
    const p = poses.value[index]!;
    // Yang tak terlihat dibiarkan diam agar tidak ikut diperbarui tiap bingkai.
    if (p.opacity <= 0) return { opacity: 0 };
    return {
      opacity: p.opacity,
      transform: [
        { translateX: (p.x - Math.sin(p.angle) * p.thread) * u },
        { translateY: frameTop + (p.y + Math.cos(p.angle) * p.thread) * u },
        { rotate: `${p.angle}rad` },
        { scale: p.scale },
      ],
    };
  });

  return (
    <Animated.View style={[styles.anchor, anchor]}>
        <View
          style={[
            styles.tag,
            SHAPES[kind](u),
            { left: -w / 2, width: w, height: h, backgroundColor: S.tag[kind], gap: S.tagGap * u },
          ]}
        >
          <Icon size={S.tagIcon * u} color={S.tagDot} strokeWidth={2.4} />
          <Text style={[textStyles.tagText, { fontSize: S.tagTextSize * u }]} numberOfLines={1} allowFontScaling={false}>
            {t(LABELS[kind], { context: school ? 'school' : undefined })}
          </Text>
        </View>
        {kind === 'meeting' && (
          <View style={[styles.bubbleTail, { left: -w / 4, top: h - 7 * u, width: 12 * u, height: 12 * u }]} />
        )}
        {/* Jepit kecil di ujung tali. */}
        <View style={[styles.pin, { left: -5 * u, top: -5 * u, width: 10 * u, height: 10 * u, borderRadius: 5 * u }]} />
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
const DRAW_ORDER = [4, 5, 6, 0, 1, 2, 3];

export interface StoryTagsProps {
  poses: SharedValue<TagPose[]>;
  u: number;
  frameTop: number;
  school: boolean;
}

/** Barang jadwal hiasan yang menggantung, terlepas, lalu tertata (bukan data pengguna). */
export const StoryTags: React.FC<StoryTagsProps> = (props) => (
  <View pointerEvents="none" style={styles.fill}>
    {DRAW_ORDER.map((i) => (
      <Tag key={i} index={i} {...props} />
    ))}
  </View>
);
