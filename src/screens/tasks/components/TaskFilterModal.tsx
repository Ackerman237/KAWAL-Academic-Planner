import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { AppSheet } from '../../../components/ui/kawal/AppSheet.tsx';
import { AppButton } from '../../../components/ui/kawal/AppButton.tsx';
import { AppChip } from '../../../components/ui/kawal/AppChip.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import type { Course, TaskPriority, TaskType } from '../../../domain/types.ts';
import {
  DEFAULT_TASK_FILTERS,
  isTaskFilterActive,
  type TaskDueWindow,
  type TaskFilterOptions,
  type TaskSort,
} from '../../../domain/taskFilter.ts';
import { createStyles } from './taskFilterModal.styles.ts';

export interface TaskFilterModalProps {
  visible: boolean;
  courses: Course[];
  filters: TaskFilterOptions;
  /** Jumlah tugas yang akan tampil dengan pilihan tersebut. */
  countResults: (filters: TaskFilterOptions) => number;
  onApply: (filters: TaskFilterOptions) => void;
  onClose: () => void;
}

interface Option<T> {
  value: T;
  label: string;
}

export function TaskFilterModal({ visible, courses, filters, countResults, onApply, onClose }: TaskFilterModalProps) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { colors, filter: layout } = theme.kawal;
  const { t } = useTranslation();
  const [draft, setDraft] = useState<TaskFilterOptions>(filters);

  useEffect(() => {
    if (visible) setDraft(filters);
  }, [visible, filters]);

  const renderGroup = <K extends keyof TaskFilterOptions>(
    title: string,
    key: K,
    options: Option<TaskFilterOptions[K]>[]
  ) => (
    <View style={styles.group}>
      <Text style={styles.groupLabel}>{title}</Text>
      <View style={styles.pills}>
        {options.map((option, index) => {
          const selected = draft[key] === option.value;
          return (
            <AppChip
              key={String(option.value)}
              label={option.label}
              selected={selected}
              onPress={() => setDraft((prev) => ({ ...prev, [key]: option.value }))}
              style={isOrphan(key, index, options.length) ? styles.pillNatural : styles.pill}
              labelStyle={selected ? undefined : styles.pillIdle}
            />
          );
        })}
      </View>
    </View>
  );

  // Pil yang sendirian di baris terakhir tidak diregangkan (44:2329).
  const isOrphan = (key: keyof TaskFilterOptions, index: number, count: number) =>
    index === count - 1 && (key === 'sortBy' || (key === 'courseId' && count % 2 === 1));

  const sortOptions: Option<TaskSort>[] = [
    { value: 'deadline', label: t('tasks.sortDeadline') },
    { value: 'priority', label: t('tasks.sortPriority') },
    { value: 'course', label: t('tasks.sortCourse') },
    { value: 'newest', label: t('tasks.sortNewest') },
  ];
  const typeOptions: Option<TaskType | null>[] = [
    { value: null, label: t('status.all') },
    ...(['ASSIGNMENT', 'REPORT', 'QUIZ', 'PROJECT'] as TaskType[]).map((type) => ({
      value: type,
      label: t(`tasks.kind${type}`),
    })),
  ];
  const priorityOptions: Option<TaskPriority | null>[] = [
    { value: null, label: t('status.all') },
    { value: 2, label: t('priority.high') },
    { value: 1, label: t('priority.medium') },
    { value: 0, label: t('priority.low') },
  ];
  const courseOptions: Option<string | null>[] = [
    { value: null, label: t('tasks.allCourses') },
    ...courses.map((course) => ({ value: course.id, label: course.name })),
  ];
  const windowOptions: Option<TaskDueWindow>[] = [
    { value: 'ALL', label: t('tasks.windowAll') },
    { value: 'TODAY', label: t('tasks.windowToday') },
    { value: 'WEEK', label: t('tasks.windowWeek') },
  ];

  return (
    <AppSheet
      visible={visible}
      onClose={onClose}
      closeLabel={t('tasks.closeFilterA11y')}
      footer={
        <>
          <AppButton
            title={t('actions.reset')}
            variant="secondary"
            onPress={() => setDraft(DEFAULT_TASK_FILTERS)}
            style={styles.reset}
          />
          <AppButton
            title={isTaskFilterActive(draft) ? t('tasks.applyCount', { count: countResults(draft) }) : t('tasks.apply')}
            onPress={() => {
              onApply(draft);
              onClose();
            }}
            style={styles.apply}
          />
        </>
      }
    >
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">{t('tasks.filterTitle')}</Text>
        <Pressable
          style={styles.close}
          onPress={onClose}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('tasks.closeFilterA11y')}
        >
          <X size={layout.closeIcon} color={colors.textMuted} strokeWidth={2} />
        </Pressable>
      </View>

      {renderGroup(t('tasks.sortBy'), 'sortBy', sortOptions)}
      {renderGroup(t('tasks.typeHeader'), 'taskType', typeOptions)}
      <View style={styles.group}>
        <Text style={styles.groupLabel}>{t('tasks.windowHeader')}</Text>
        <View style={styles.pills}>
          {windowOptions.map((option) => (
            <AppChip
              key={option.value}
              label={option.label}
              selected={draft.dueWindow === option.value}
              onPress={() => setDraft((prev) => ({ ...prev, dueWindow: option.value }))}
              style={styles.pill}
              labelStyle={draft.dueWindow === option.value ? undefined : styles.pillIdle}
            />
          ))}
          <AppChip
            label={t('tasks.hasNotesOnly')}
            selected={draft.hasNotesOnly}
            onPress={() => setDraft((prev) => ({ ...prev, hasNotesOnly: !prev.hasNotesOnly }))}
            style={styles.pillNatural}
            labelStyle={draft.hasNotesOnly ? undefined : styles.pillIdle}
          />
        </View>
      </View>
      {renderGroup(t('tasks.priorityHeader'), 'priority', priorityOptions)}
      {renderGroup(t('tasks.courseHeader'), 'courseId', courseOptions)}
    </AppSheet>
  );
}
