import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Clock, TriangleAlert } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { AppCard } from '../../../components/ui/kawal/AppCard.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { dueTone } from '../../../domain/urgency.ts';
import type { HomeTaskItem } from '../../../data/repositories/homeRepo.ts';
import { createStyles } from '../home.styles.ts';

interface NearestTasksProps {
  /** Maksimal dua kartu yang ditampilkan. */
  tasks: HomeTaskItem[];
  now: number;
  emptyText: string;
  dueText: (task: HomeTaskItem) => string;
  onOpen: (task: HomeTaskItem) => void;
  onSeeAll: () => void;
}

export function NearestTasks({ tasks, now, emptyText, dueText, onOpen, onSeeAll }: NearestTasksProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme().theme.kawal;
  const toneColor = { overdue: colors.danger, soon: colors.warning, normal: colors.primary };
  const { t } = useTranslation();
  const shown = tasks.slice(0, 2);

  return (
    <View style={styles.taskSection}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle} accessibilityRole="header">{t('home.nearest')}</Text>
        <Pressable onPress={onSeeAll} hitSlop={12} accessibilityRole="button" accessibilityLabel={t('home.allTasksA11y')}>
          <Text style={styles.sectionLink}>{t('home.allTasks')}</Text>
        </Pressable>
      </View>

      {shown.length === 0 ? (
        <AppCard>
          <Text style={styles.emptyBody}>{emptyText}</Text>
        </AppCard>
      ) : (
        <View style={styles.taskRow}>
          {shown.map((task, index) => {
            const tone = dueTone(task.dueAt, now);
            const Icon = tone === 'overdue' ? TriangleAlert : Clock;
            return (
              <Pressable
                key={task.id}
                onPress={() => onOpen(task)}
                style={[
                  styles.taskCard,
                  index === 0 ? styles.taskCardFirst : styles.taskCardNext,
                  tone !== 'normal' && styles[`taskCard_${tone}`],
                ]}
                accessibilityRole="button"
                accessibilityLabel={`${t('home.taskA11y', { title: task.title })}, ${dueText(task)}`}
              >
                <View style={styles.dueRow}>
                  <Icon size={14} strokeWidth={tone === 'overdue' ? 2.4 : 3} color={toneColor[tone]} />
                  <Text style={[styles.dueText, tone !== 'normal' && styles[`dueText_${tone}`]]} numberOfLines={1}>{dueText(task)}</Text>
                </View>
                <Text style={styles.taskTitle} numberOfLines={2}>{task.title}</Text>
              </Pressable>
            );
          })}
          {shown.length === 1 && <View style={styles.taskSpacer} />}
        </View>
      )}
    </View>
  );
}
