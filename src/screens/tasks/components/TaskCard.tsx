import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Check, Clock, TriangleAlert } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { AppCheck } from '../../../components/ui/kawal/AppCheck.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import {
  formatTaskDoneOn,
  formatTaskDueLine,
  type EnrichedTaskItem,
} from '../../../data/repositories/tasksRepo.ts';
import { dueTone } from '../../../domain/urgency.ts';
import { createStyles } from '../tasks.styles.ts';

interface TaskCardProps {
  task: EnrichedTaskItem;
  onOpen: () => void;
  onToggle: () => void;
  /** Hanya diberikan untuk tugas terlambat. */
  onReschedule?: () => void;
}

export function TaskCard({ task, onOpen, onToggle, onReschedule }: TaskCardProps) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { colors, tasks } = theme.kawal;
  const { t } = useTranslation();
  const tone = task.overdueText ? 'overdue' : dueTone(task.dueAt, Date.now());
  const DueIcon = tone === 'overdue' ? TriangleAlert : Clock;
  const dueColor = { overdue: colors.danger, soon: colors.warning, normal: colors.textMuted }[tone];
  const priority = task.effectivePriority;

  return (
    <Pressable style={styles.card} onPress={onOpen} accessible={false}>
      <View style={styles.cardTopRow}>
        <View style={styles.cardTopLeft}>
          <AppCheck checked={false} onPress={onToggle} accessibilityLabel={t('tasks.completeA11y')} />
          <Text style={styles.courseName} numberOfLines={1}>{task.courseName ?? t('tasks.general')}</Text>
        </View>
        <Text
          style={[
            styles.priority,
            priority === 2 ? styles.priorityHigh : priority === 1 ? styles.priorityMid : styles.priorityLow,
          ]}
        >
          {t(priority === 2 ? 'priority.high' : priority === 1 ? 'priority.medium' : 'priority.low')}
        </Text>
      </View>

      <Pressable
        style={styles.cardBody}
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={`${t('tasks.openDetailA11y', { title: task.title })}, ${formatTaskDueLine(task)}`}
      >
        <Text style={styles.cardTitle}>{task.title}</Text>
        <View style={styles.dueRow}>
          <DueIcon size={tasks.dueIcon} strokeWidth={2} color={dueColor} />
          <Text style={[styles.due, tone === 'overdue' && styles.dueOverdue, tone === 'soon' && styles.dueSoon]}>{formatTaskDueLine(task)}</Text>
        </View>
      </Pressable>

      {onReschedule && (
        <Pressable
          style={styles.rescheduleButton}
          onPress={onReschedule}
          accessibilityRole="button"
          accessibilityLabel={t('tasks.rescheduleA11y')}
        >
          <Text style={styles.rescheduleText}>{t('tasks.reschedule')}</Text>
        </Pressable>
      )}
    </Pressable>
  );
}

interface DoneTaskCardProps {
  task: EnrichedTaskItem;
  selecting: boolean;
  selected: boolean;
  onPress: () => void;
  onLongPress: () => void;
  onToggle: () => void;
}

export function DoneTaskCard({ task, selecting, selected, onPress, onLongPress, onToggle }: DoneTaskCardProps) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { colors, tasks } = theme.kawal;
  const { t } = useTranslation();
  const doneOn = formatTaskDoneOn(task.completedAt);

  return (
    <Pressable
      style={[styles.card, styles.cardDone, selected && styles.cardSelected]}
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole={selecting ? 'checkbox' : 'button'}
      accessibilityState={selecting ? { checked: selected } : undefined}
      accessibilityLabel={selecting ? task.title : t('tasks.openDetailA11y', { title: task.title })}
    >
      <View style={styles.cardTopLeft}>
        <AppCheck checked onPress={onToggle} accessibilityLabel={t('tasks.reopenA11y')} />
        <Text style={styles.courseName} numberOfLines={1}>{task.courseName ?? t('tasks.general')}</Text>
      </View>
      <Text style={[styles.cardTitle, styles.cardTitleDone]}>{task.title}</Text>
      {doneOn && <Text style={styles.doneOn}>{doneOn}</Text>}
      {selected && (
        <View style={styles.selectMark}>
          <Check size={tasks.selectMark.icon} strokeWidth={3} color={colors.onPrimary} />
        </View>
      )}
    </Pressable>
  );
}
