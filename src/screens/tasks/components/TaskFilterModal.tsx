import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { formatCourseLabel } from '../../../domain/courseLabel.ts';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { Check, ChevronDown, X, Clock, Flame, BookOpen, Sparkles, Calendar, StickyNote } from 'lucide-react-native';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { isTactileEnabled } from '../../../features/device/motion.ts';
import { KawalSheet } from '../../../components/ui/KawalSheet.tsx';
import { KawalCourseDropdownModal } from '../../../components/ui/KawalCourseDropdownModal.tsx';
import { ModalActions } from '../../../components/ui/ModalActions.tsx';
import type { Course, TaskPriority, TaskType } from '../../../domain/types.ts';

export type TaskDueWindow = 'ALL' | 'TODAY' | 'WEEK';

export interface TaskFilterOptions {
  courseId: string | null;
  priority: TaskPriority | null;
  taskType: TaskType | null;
  dueWindow: TaskDueWindow;
  hasNotesOnly: boolean;
  sortBy: 'deadline' | 'priority' | 'course' | 'newest';
}

export interface TaskFilterModalProps {
  visible: boolean;
  courses: Course[];
  filters: TaskFilterOptions;
  onApply: (filters: TaskFilterOptions) => void;
  onClose: () => void;
}

export const DEFAULT_TASK_FILTERS: TaskFilterOptions = {
  courseId: null,
  priority: null,
  taskType: null,
  dueWindow: 'ALL',
  hasNotesOnly: false,
  sortBy: 'deadline',
};

export const TaskFilterModal: React.FC<TaskFilterModalProps> = ({
  visible,
  courses,
  filters,
  onApply,
  onClose,
}) => {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const [localFilters, setLocalFilters] = useState<TaskFilterOptions>(filters);
  const [isCoursePickerOpen, setIsCoursePickerOpen] = useState(false);

  const selectedCourse = courses.find((c) => c.id === localFilters.courseId);
  const selectedCourseColor = selectedCourse
    ? THEME.colors.course[(selectedCourse.colorKey as keyof typeof THEME.colors.course) ?? 'periwinkle'] ??
      THEME.colors.periwinkle
    : THEME.colors.ink;

  useEffect(() => {
    if (visible) {
      if (filters.courseId !== null && !courses.some((c) => c.id === filters.courseId)) {
        setLocalFilters({ ...filters, courseId: null });
      } else {
        setLocalFilters(filters);
      }
    }
  }, [visible, filters, courses]);

  const handleReset = () => {
    setLocalFilters(DEFAULT_TASK_FILTERS);
  };

  const activeCount =
    (localFilters.courseId !== null ? 1 : 0) +
    (localFilters.priority !== null ? 1 : 0) +
    (localFilters.taskType !== null ? 1 : 0) +
    (localFilters.dueWindow !== 'ALL' ? 1 : 0) +
    (localFilters.hasNotesOnly ? 1 : 0) +
    (localFilters.sortBy !== 'deadline' ? 1 : 0);

  const handleApply = () => {
    onApply(localFilters);
    onClose();
  };

  return (
    <KawalSheet
      visible={visible}
      onClose={onClose}
      title={t('tasks.filterTitle')}
      closeLabel={t('tasks.close')}
      footer={
        <ModalActions>
          <Pressable
            style={({ pressed }) => [
              styles.resetButton,
              pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
            ]}
            onPress={handleReset}
            accessibilityRole="button"
            accessibilityLabel={t('tasks.resetA11y')}
          >
            <Text style={styles.resetButtonText}>{t('actions.reset')}</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [
              styles.applyButton,
              pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
            ]}
            onPress={handleApply}
            accessibilityRole="button"
            accessibilityLabel={t('tasks.applyA11y')}
          >
            <Text style={styles.applyButtonText}>
              {activeCount > 0 ? t('tasks.applyCount', { count: activeCount }) : t('tasks.apply')}
            </Text>
          </Pressable>
        </ModalActions>
      }
    >
      {/* 1. Urutkan Berdasarkan */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionLabel}>{t('tasks.sortBy')}</Text>
          <View style={styles.sectionLine} />
        </View>
        <View style={styles.pillWrap}>
          {[
            { key: 'deadline' as const, label: t('tasks.sortDeadline'), Icon: Clock },
            { key: 'priority' as const, label: t('tasks.sortPriority'), Icon: Flame },
            { key: 'course' as const, label: t('tasks.sortCourse'), Icon: BookOpen },
            { key: 'newest' as const, label: t('tasks.sortNewest'), Icon: Sparkles },
          ].map(({ key, label, Icon }) => {
            const isSelected = localFilters.sortBy === key;
            return (
              <Pressable
                key={key}
                style={[styles.pillBtn, isSelected && styles.pillBtnActive]}
                onPress={() => setLocalFilters((prev) => ({ ...prev, sortBy: key }))}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
              >
                <Icon
                  size={13}
                  color={isSelected ? THEME.colors.onPrimary : THEME.colors.ink}
                  strokeWidth={2.5}
                />
                <Text style={[styles.pillText, isSelected && styles.pillTextActive]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* 2. Jenis Tugas */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionLabel}>{t('tasks.typeHeader')}</Text>
          <View style={styles.sectionLine} />
        </View>
        <View style={styles.pillWrap}>
          {[
            { value: null, label: t('status.all') },
            { value: 'ASSIGNMENT' as TaskType, label: t('tasks.typeASSIGNMENT') },
            { value: 'REPORT' as TaskType, label: t('tasks.typeREPORT') },
            { value: 'QUIZ' as TaskType, label: t('tasks.typeQUIZ') },
            { value: 'PROJECT' as TaskType, label: t('tasks.typePROJECT') },
          ].map((item) => {
            const isSelected = localFilters.taskType === item.value;
            return (
              <Pressable
                key={String(item.value)}
                style={[styles.pillBtn, isSelected && styles.pillBtnActive]}
                onPress={() => setLocalFilters((prev) => ({ ...prev, taskType: item.value }))}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
              >
                <Text style={[styles.pillText, isSelected && styles.pillTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* 3. Rentang Waktu & Catatan */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionLabel}>{t('tasks.windowHeader')}</Text>
          <View style={styles.sectionLine} />
        </View>
        <View style={styles.pillWrap}>
          {[
            { key: 'ALL' as TaskDueWindow, label: t('tasks.windowAll') },
            { key: 'TODAY' as TaskDueWindow, label: t('tasks.windowToday') },
            { key: 'WEEK' as TaskDueWindow, label: t('tasks.windowWeek') },
          ].map((item) => {
            const isSelected = localFilters.dueWindow === item.key;
            return (
              <Pressable
                key={item.key}
                style={[styles.pillBtn, isSelected && styles.pillBtnActive]}
                onPress={() => setLocalFilters((prev) => ({ ...prev, dueWindow: item.key }))}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
              >
                {item.key !== 'ALL' && (
                  <Calendar
                    size={12}
                    color={isSelected ? THEME.colors.onPrimary : THEME.colors.ink}
                    strokeWidth={2.5}
                  />
                )}
                <Text style={[styles.pillText, isSelected && styles.pillTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}

          <Pressable
            style={[styles.pillBtn, localFilters.hasNotesOnly && styles.pillBtnActive]}
            onPress={() =>
              setLocalFilters((prev) => ({ ...prev, hasNotesOnly: !prev.hasNotesOnly }))
            }
            accessibilityRole="button"
            accessibilityState={{ selected: localFilters.hasNotesOnly }}
          >
            <StickyNote
              size={12}
              color={localFilters.hasNotesOnly ? THEME.colors.onPrimary : THEME.colors.ink}
              strokeWidth={2.5}
            />
            <Text style={[styles.pillText, localFilters.hasNotesOnly && styles.pillTextActive]}>
              {t('tasks.hasNotesOnly')}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* 4. Prioritas */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionLabel}>{t('tasks.priorityHeader')}</Text>
          <View style={styles.sectionLine} />
        </View>
        <View style={styles.pillWrap}>
          <Pressable
            style={[styles.pillBtn, localFilters.priority === null && styles.pillBtnActive]}
            onPress={() => setLocalFilters((prev) => ({ ...prev, priority: null }))}
            accessibilityRole="button"
            accessibilityState={{ selected: localFilters.priority === null }}
          >
            <Text
              style={[
                styles.pillText,
                localFilters.priority === null && styles.pillTextActive,
              ]}
            >
              {t('status.all')}
            </Text>
          </Pressable>
          {[
            { value: 2 as TaskPriority, label: t('priority.high'), color: THEME.colors.coral },
            { value: 1 as TaskPriority, label: t('priority.medium'), color: THEME.colors.primary },
            { value: 0 as TaskPriority, label: t('priority.low'), color: THEME.colors.tintPeriwinkle },
          ].map((item) => {
            const isSelected = localFilters.priority === item.value;
            return (
              <Pressable
                key={item.value}
                style={[styles.pillBtn, isSelected && styles.pillBtnActive]}
                onPress={() => setLocalFilters((prev) => ({ ...prev, priority: item.value }))}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
              >
                <View style={[styles.priorityDot, { backgroundColor: item.color }]} />
                <Text style={[styles.pillText, isSelected && styles.pillTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* 5. Mata Kuliah (Dropdown agar scalable untuk banyak MK) */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionLabel}>{t('tasks.courseHeader')}</Text>
          <View style={styles.sectionLine} />
        </View>
        {courses.length === 0 ? (
          <View style={styles.emptyCoursesContainer}>
            <Text style={styles.emptyCoursesText}>{t('tasks.noCourses')}</Text>
          </View>
        ) : (
          <View style={styles.dropdownRow}>
            <Pressable
              style={[
                styles.courseDropdownBtn,
                selectedCourse && styles.courseDropdownBtnActive,
              ]}
              onPress={() => setIsCoursePickerOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={t('tasks.courseHeader')}
            >
              <View style={[styles.courseDot, { backgroundColor: selectedCourseColor }]} />
              <Text
                style={[
                  styles.courseDropdownText,
                  selectedCourse && styles.courseDropdownTextActive,
                ]}
                numberOfLines={1}
              >
                {selectedCourse ? formatCourseLabel(selectedCourse, ' · ') : t('tasks.allCourses')}
              </Text>
              <ChevronDown
                size={16}
                color={selectedCourse ? THEME.colors.onPrimary : THEME.colors.ink}
                strokeWidth={2.5}
              />
            </Pressable>
            {selectedCourse && (
              <Pressable
                style={styles.clearCourseBtn}
                onPress={() => setLocalFilters((prev) => ({ ...prev, courseId: null }))}
                accessibilityRole="button"
                accessibilityLabel={t('tasks.allCourses')}
              >
                <X size={15} color={THEME.colors.ink} strokeWidth={2.5} />
              </Pressable>
            )}
          </View>
        )}
      </View>

      <KawalCourseDropdownModal
        visible={isCoursePickerOpen}
        courses={courses}
        selectedId={localFilters.courseId ?? undefined}
        onSelect={(course) => {
          setLocalFilters((prev) => ({ ...prev, courseId: course.id }));
          setIsCoursePickerOpen(false);
        }}
        onClose={() => setIsCoursePickerOpen(false)}
      />
    </KawalSheet>
  );
};

const createStyles = (THEME: AppTheme) => StyleSheet.create({
  section: {
    gap: 8,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sectionLabel: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.mutedStrong,
    letterSpacing: 0.6,
  },
  sectionLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: THEME.overlay.tint(0.16),
  },
  pillWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pillBtn: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 13,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surfacePure,
  },
  pillBtnActive: {
    backgroundColor: THEME.colors.primary,
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    boxShadow: THEME.shadows.sm.boxShadow,
  },
  pillText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 12,
    fontWeight: '600',
    color: THEME.colors.ink,
  },
  pillTextActive: {
    color: THEME.colors.onPrimary,
    fontWeight: '800',
  },
  priorityDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: THEME.colors.line,
  },
  dropdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  courseDropdownBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 42,
    paddingHorizontal: 12,
    borderRadius: THEME.shapes.radius.input,
    borderWidth: 2,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surfacePure,
  },
  courseDropdownBtnActive: {
    backgroundColor: THEME.colors.primary,
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    boxShadow: THEME.shadows.sm.boxShadow,
  },
  courseDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: THEME.colors.line,
    flexShrink: 0,
  },
  courseDropdownText: {
    flex: 1,
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 13,
    fontWeight: '600',
    color: THEME.colors.ink,
  },
  courseDropdownTextActive: {
    color: THEME.colors.onPrimary,
    fontWeight: '800',
  },
  clearCourseBtn: {
    width: 42,
    height: 42,
    borderRadius: THEME.shapes.radius.input,
    borderWidth: 2,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetButton: {
    flex: 1,
    height: 42,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetButtonText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 13,
    fontWeight: '600',
    color: THEME.colors.ink,
  },
  applyButton: {
    flex: 2,
    height: 42,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    boxShadow: THEME.shadows.sm.boxShadow,
  },
  applyButtonText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 13,
    fontWeight: '600',
    color: THEME.colors.onPrimary,
  },
  emptyCoursesContainer: {
    paddingVertical: 14,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.colors.surfaceAlt,
    borderRadius: 6,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: THEME.colors.lineSandDeep,
    marginVertical: 4,
  },
  emptyCoursesText: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 12,
    color: THEME.colors.muted,
  },
});
