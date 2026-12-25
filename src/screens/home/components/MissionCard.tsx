import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { Check, ChevronRight, X } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { AppKayoPeek } from '../../../components/ui/kawal/AppKayo.tsx';
import { buildMission, type MissionStepId } from '../../../domain/mission.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import type { KayoLook } from '../../../theme/kayoArt.ts';
import { createStyles } from './missionCard.styles.ts';

interface MissionCardProps {
  mission: ReturnType<typeof buildMission>;
  onStart: (step: MissionStepId) => void;
  onClose: () => void;
}

/** Kayo makin senang tiap langkah; bendanya mengikuti langkah berikutnya. */
const KAYO: Record<MissionStepId, KayoLook> = {
  course: { mood: 'eager', item: 'books', lookX: -0.6, lookY: 0.5 },
  schedule: { mood: 'eager', item: 'calendar', lookX: -0.6, lookY: 0.5 },
  task: { mood: 'happy', item: 'pencil' },
};

/** Misi pertama untuk pengguna baru (23:8831). */
export function MissionCard({ mission, onStart, onClose }: MissionCardProps) {
  const styles = useThemedStyles(createStyles);
  const { colors, mission: layout } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const { items, done, total } = mission;
  const next = items.find((item) => item.active)?.id ?? 'task';
  const radius = (layout.ring - layout.ringStroke) / 2;
  const length = 2 * Math.PI * radius;
  const circle = { cx: layout.ring / 2, cy: layout.ring / 2, r: radius, strokeWidth: layout.ringStroke, fill: 'none' };

  return (
    <View style={styles.card}>
      <AppKayoPeek {...KAYO[next]} width={layout.kayo.width} onTop style={styles.kayo} />
      <View style={styles.head}>
        <View style={styles.ring} accessible accessibilityLabel={t('mission.progressA11y', { done, total })}>
          <Svg width={layout.ring} height={layout.ring} viewBox={`0 0 ${layout.ring} ${layout.ring}`}>
            <Circle {...circle} stroke={colors.line} />
            {done > 0 && (
              <Circle
                {...circle}
                stroke={colors.primary}
                strokeLinecap="round"
                strokeDasharray={[(length * done) / total, length]}
                transform={`rotate(-90 ${layout.ring / 2} ${layout.ring / 2})`}
              />
            )}
          </Svg>
          <View style={styles.ringLabel}>
            <Text style={styles.ringText}>{`${done}/${total}`}</Text>
          </View>
        </View>
        <View style={styles.headTexts}>
          <Text style={styles.title} accessibilityRole="header">{t('mission.title')}</Text>
          <Text style={styles.subtitle}>{t('mission.subtitle')}</Text>
        </View>
        <Pressable
          style={styles.close}
          onPress={onClose}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={t('mission.close')}
        >
          <X size={layout.closeIcon} strokeWidth={2.4} color={colors.textMuted} />
        </Pressable>
      </View>

      {items.map(({ id, done: finished, active }) => (
        <Pressable
          key={id}
          style={[styles.row, active && styles.rowActive]}
          disabled={finished}
          onPress={() => onStart(id)}
          accessibilityRole="button"
          accessibilityState={{ disabled: finished }}
          accessibilityLabel={[t(`mission.${id}.title`), finished && t('mission.done')].filter(Boolean).join(', ')}
        >
          <View style={[styles.mark, finished && styles.markDone]}>
            {finished && <Check size={layout.checkIcon} strokeWidth={3} color={colors.onPrimary} />}
          </View>
          <View style={styles.rowTexts}>
            <Text style={[styles.rowTitle, finished && styles.rowTitleDone]}>{t(`mission.${id}.title`)}</Text>
            <Text style={styles.rowSubtitle}>{t(finished ? 'mission.done' : `mission.${id}.sub`)}</Text>
          </View>
          {active ? (
            <View style={styles.start}>
              <Text style={styles.startText}>{t('mission.start')}</Text>
            </View>
          ) : (
            !finished && <ChevronRight size={layout.chevron} strokeWidth={2.2} color={colors.textMuted} />
          )}
        </Pressable>
      ))}
    </View>
  );
}
