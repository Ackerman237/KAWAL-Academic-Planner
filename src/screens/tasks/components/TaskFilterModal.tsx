import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  CircleHelp,
  ClipboardList,
  FileText,
  FolderKanban,
  StickyNote,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { AppSheet } from '../../../components/ui/kawal/AppSheet.tsx';
import { AppButton } from '../../../components/ui/kawal/AppButton.tsx';
import { AppSegments } from '../../../components/ui/kawal/AppSegments.tsx';
import { AppSwitch } from '../../../components/ui/kawal/AppSwitch.tsx';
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

const TYPES: readonly { value: TaskType; Icon: LucideIcon }[] = [
  { value: 'ASSIGNMENT', Icon: ClipboardList },
  { value: 'REPORT', Icon: FileText },
  { value: 'QUIZ', Icon: CircleHelp },
  { value: 'PROJECT', Icon: FolderKanban },
];
const LEVELS: readonly { value: TaskPriority; key: string; color: 'danger' | 'warning' | 'info' }[] = [
  { value: 2, key: 'priority.high', color: 'danger' },
  { value: 1, key: 'priority.medium', color: 'warning' },
  { value: 0, key: 'priority.low', color: 'info' },
];

export function TaskFilterModal({ visible, courses, filters, countResults, onApply, onClose }: TaskFilterModalProps) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { colors, filter: layout } = theme.kawal;
  const { t } = useTranslation();
  const [draft, setDraft] = useState<TaskFilterOptions>(filters);
  const [coursesOpen, setCoursesOpen] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setDraft(filters);
    setCoursesOpen(false);
  }, [visible, filters]);

  const change = (patch: Partial<TaskFilterOptions>) => setDraft((prev) => ({ ...prev, ...patch }));

  const sortOptions: { value: TaskSort; label: string }[] = [
    { value: 'deadline', label: t('tasks.sortDeadline') },
    { value: 'priority', label: t('tasks.sortPriority') },
    { value: 'course', label: t('tasks.sortCourse') },
    { value: 'newest', label: t('tasks.sortNewest') },
  ];
  const windowOptions: { value: TaskDueWindow; label: string }[] = [
    { value: 'ALL', label: t('tasks.windowAll') },
    { value: 'TODAY', label: t('tasks.windowToday') },
    { value: 'WEEK', label: t('tasks.windowWeek') },
  ];
  const courseOptions = [{ id: null, name: t('tasks.allCourses') }, ...courses];
  const courseName = courseOptions.find((course) => course.id === draft.courseId)?.name ?? t('tasks.allCourses');
  const Chevron = coursesOpen ? ChevronUp : ChevronDown;

  /** Judul kelompok; di kanan pilihan yang berlaku, karena mengetuk pilihan aktif mengembalikannya ke Semua. */
  const groupHead = (title: string, picked: string | null) => (
    <View style={styles.groupHead}>
      <Text style={styles.groupLabel}>{title}</Text>
      <Text style={[styles.groupValue, picked !== null && styles.groupValueOn]}>{picked ?? t('status.all')}</Text>
    </View>
  );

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

      <View style={styles.group}>
        <Text style={styles.groupLabel}>{t('tasks.sortBy')}</Text>
        <AppSegments options={sortOptions} value={draft.sortBy} onChange={(sortBy) => change({ sortBy })} />
      </View>

      <View style={styles.group}>
        <Text style={styles.groupLabel}>{t('tasks.windowHeader')}</Text>
        <AppSegments options={windowOptions} value={draft.dueWindow} onChange={(dueWindow) => change({ dueWindow })} />
      </View>

      <View style={styles.group}>
        {groupHead(t('tasks.typeHeader'), draft.taskType && t(`tasks.kind${draft.taskType}`))}
        <View style={styles.row}>
          {TYPES.map(({ value, Icon }) => {
            const on = draft.taskType === value;
            return (
              <Pressable
                key={value}
                onPress={() => change({ taskType: on ? null : value })}
                style={[styles.option, styles.tile, on && styles.optionOn]}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
              >
                <Icon size={layout.tileIcon} color={on ? colors.onPrimary : colors.primary} strokeWidth={2} />
                <Text style={[styles.optionText, on && styles.optionTextOn]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                  {t(`tasks.kind${value}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.group}>
        {groupHead(t('tasks.priorityHeader'), LEVELS.filter((l) => l.value === draft.priority).map((l) => t(l.key))[0] ?? null)}
        <View style={styles.row}>
          {LEVELS.map(({ value, key, color }) => {
            const on = draft.priority === value;
            return (
              <Pressable
                key={value}
                onPress={() => change({ priority: on ? null : value })}
                style={[styles.option, styles.level, on && styles.optionOn]}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
              >
                <View style={[styles.dot, { backgroundColor: on ? colors.onPrimary : colors[color] }]} />
                <Text style={[styles.optionText, on && styles.optionTextOn]}>{t(key)}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.card}>
        <Pressable
          onPress={() => setCoursesOpen((open) => !open)}
          style={styles.cardRow}
          accessibilityRole="button"
          accessibilityState={{ expanded: coursesOpen }}
          accessibilityLabel={`${t('tasks.courseHeader')}, ${courseName}`}
        >
          <BookOpen size={layout.rowIcon} color={colors.primary} strokeWidth={2} />
          <Text style={styles.cardText} numberOfLines={1}>{courseName}</Text>
          <Chevron size={layout.rowIcon} color={colors.textMuted} strokeWidth={2} />
        </Pressable>
        {coursesOpen && (
          <View style={styles.courses}>
            {courseOptions.map((course) => {
              const on = draft.courseId === course.id;
              return (
                <Pressable
                  key={course.id ?? 'all'}
                  onPress={() => {
                    change({ courseId: course.id });
                    setCoursesOpen(false);
                  }}
                  style={[styles.cardRow, styles.cardLine]}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                >
                  <Text style={[styles.courseText, on && styles.courseTextOn]} numberOfLines={1}>{course.name}</Text>
                  {on && <Check size={layout.rowIcon} color={colors.primary} strokeWidth={2} />}
                </Pressable>
              );
            })}
          </View>
        )}
        <Pressable
          onPress={() => change({ hasNotesOnly: !draft.hasNotesOnly })}
          style={[styles.cardRow, styles.cardLine]}
          accessibilityRole="switch"
          accessibilityState={{ checked: draft.hasNotesOnly }}
        >
          <StickyNote size={layout.rowIcon} color={colors.primary} strokeWidth={2} />
          <Text style={styles.cardText}>{t('tasks.notesOnlyRow')}</Text>
          <AppSwitch value={draft.hasNotesOnly} size="sm" />
        </Pressable>
      </View>
    </AppSheet>
  );
}
