import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import type { Course } from '../../../domain/types.ts';
import type { TaskFilterOptions } from '../../../domain/taskFilter.ts';
import { createStyles } from '../tasks.styles.ts';

interface FilterChipsProps {
  filters: TaskFilterOptions;
  courses: Course[];
  resultCount: number;
  onChange: (filters: TaskFilterOptions) => void;
}

/** Saringan yang sedang dipakai; ketuk untuk melepas. Urutan bukan saringan, jadi tidak tampil. */
export function FilterChips({ filters, courses, resultCount, onChange }: FilterChipsProps) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { colors, filter: layout } = theme.kawal;
  const { t } = useTranslation();

  const chips: { key: string; label: string; clear: Partial<TaskFilterOptions> }[] = [];
  if (filters.taskType !== null) {
    chips.push({ key: 'type', label: t(`tasks.kind${filters.taskType}`), clear: { taskType: null } });
  }
  if (filters.dueWindow !== 'ALL') {
    const label = t(filters.dueWindow === 'TODAY' ? 'tasks.windowToday' : 'tasks.windowWeek');
    chips.push({ key: 'window', label, clear: { dueWindow: 'ALL' } });
  }
  if (filters.priority !== null) {
    const key = filters.priority === 2 ? 'priority.high' : filters.priority === 1 ? 'priority.medium' : 'priority.low';
    chips.push({ key: 'priority', label: t(key), clear: { priority: null } });
  }
  const course = courses.find((item) => item.id === filters.courseId);
  if (course) chips.push({ key: 'course', label: course.name, clear: { courseId: null } });
  if (filters.hasNotesOnly) {
    chips.push({ key: 'notes', label: t('tasks.hasNotesOnly'), clear: { hasNotesOnly: false } });
  }
  if (chips.length === 0) return null;

  return (
    <View style={styles.activeFilters}>
      <View style={styles.activeChips}>
        {chips.map((chip) => (
          <Pressable
            key={chip.key}
            style={styles.activeChip}
            onPress={() => onChange({ ...filters, ...chip.clear })}
            hitSlop={{ top: 6, bottom: 6 }}
            accessibilityRole="button"
            accessibilityLabel={t('tasks.removeFilterA11y', { name: chip.label })}
          >
            <Text style={styles.activeChipText}>{chip.label}</Text>
            <X size={layout.chipIcon} color={colors.primary} strokeWidth={2} />
          </Pressable>
        ))}
      </View>
      {resultCount > 0 && <Text style={styles.resultCount}>{t('tasks.resultCount', { count: resultCount })}</Text>}
    </View>
  );
}
