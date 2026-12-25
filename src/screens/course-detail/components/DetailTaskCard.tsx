import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { AppCheck } from '../../../components/ui/kawal/AppCheck.tsx';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import {
  formatOverdueText,
  formatTaskDoneOn,
  formatTaskDueDate,
  formatTaskDueLine,
} from '../../../data/repositories/tasksRepo.ts';
import { dueTone, effectivePriority } from '../../../domain/urgency.ts';
import type { Task } from '../../../domain/types.ts';
import { createStyles } from '../courseDetail.styles.ts';

interface DetailTaskCardProps {
  task: Task;
  now: number;
  onOpen: () => void;
  onToggle: () => void;
}

export function DetailTaskCard({ task, now, onOpen, onToggle }: DetailTaskCardProps) {
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const done = task.status === 'DONE';
  const overdue = !done && task.dueAt < now;
  const priority = effectivePriority(task, now);
  const due = done
    ? formatTaskDoneOn(task.completedAt)
    : formatTaskDueLine({
        dueAt: task.dueAt,
        dueHasTime: task.dueHasTime,
        formattedDue: formatTaskDueDate(task.dueAt, task.dueHasTime),
        overdueText: overdue ? formatOverdueText(task.dueAt, now) : undefined,
      });

  return (
    <Pressable style={styles.task} onPress={onOpen} accessible={false}>
      <AppCheck
        checked={done}
        onPress={onToggle}
        accessibilityLabel={t(done ? 'tasks.reopenA11y' : 'tasks.completeA11y')}
      />
      <Pressable
        style={styles.taskMain}
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={t(done ? 'courses.taskDoneA11y' : 'courses.taskA11y', { title: task.title })}
      >
        <Text style={[styles.taskTitle, done && styles.taskTitleDone]}>{task.title}</Text>
        <View style={styles.taskInfo}>
          <Text style={[styles.taskDue, overdue && styles.taskDueOverdue, !done && dueTone(task.dueAt, now) === 'soon' && styles.taskDueSoon]}>{due}</Text>
          {!done && (
            <Text
              style={[
                styles.priority,
                priority === 2 ? styles.priorityHigh : priority === 1 ? styles.priorityMid : styles.priorityLow,
              ]}
            >
              {t(priority === 2 ? 'priority.high' : priority === 1 ? 'priority.medium' : 'priority.low')}
            </Text>
          )}
        </View>
      </Pressable>
    </Pressable>
  );
}
