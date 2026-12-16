import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Modal,
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { X, Check } from 'lucide-react-native';
import { THEME } from '../../../theme/tokens.ts';
import { modalAnimation, isTactileEnabled } from '../../../features/device/motion.ts';
import type { TaskPriority } from '../../../domain/types.ts';

export interface TaskFilterOptions {
  courseId: string | null;
  priority: TaskPriority | null;
  sortBy: 'deadline' | 'priority' | 'course';
}

export interface TaskFilterModalProps {
  visible: boolean;
  courses: { id: string; name: string; colorKey: string }[];
  filters: TaskFilterOptions;
  onApply: (filters: TaskFilterOptions) => void;
  onClose: () => void;
}

const DEFAULT_FILTERS: TaskFilterOptions = {
  courseId: null,
  priority: null,
  sortBy: 'deadline',
};

export const TaskFilterModal: React.FC<TaskFilterModalProps> = ({
  visible,
  courses,
  filters,
  onApply,
  onClose,
}) => {
  const { t } = useTranslation();
  const [localFilters, setLocalFilters] = useState<TaskFilterOptions>(filters);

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
    setLocalFilters(DEFAULT_FILTERS);
  };

  const handleApply = () => {
    onApply(localFilters);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType={modalAnimation('fade')}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel={t('tasks.closeFilterA11y')} />
        <View style={styles.card}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>{t('tasks.filterTitle')}</Text>
            <Pressable
              style={({ pressed }) => [
                styles.closeButton,
                pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel={t('tasks.close')}
            >
              <X size={16} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
          </View>

          <ScrollView style={styles.scrollBody} showsVerticalScrollIndicator={false}>
            {/* 1. Urutkan Berdasarkan */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>{t('tasks.sortBy')}</Text>
              <View style={styles.gridRow3}>
                {[
                  { key: 'deadline' as const, label: t('tasks.sortDeadline') },
                  { key: 'priority' as const, label: t('tasks.sortPriority') },
                  { key: 'course' as const, label: t('tasks.sortCourse') },
                ].map((item) => {
                  const isSelected = localFilters.sortBy === item.key;
                  return (
                    <Pressable
                      key={item.key}
                      style={[styles.gridBtn, isSelected && styles.gridBtnActive]}
                      onPress={() => setLocalFilters((prev) => ({ ...prev, sortBy: item.key }))}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                    >
                      <Text style={[styles.gridBtnText, isSelected && styles.gridBtnTextActive]}>
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* 2. Filter Prioritas */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>{t('tasks.priorityHeader')}</Text>
              <View style={styles.gridRow4}>
                <Pressable
                  style={[styles.gridBtn, localFilters.priority === null && styles.gridBtnActive]}
                  onPress={() => setLocalFilters((prev) => ({ ...prev, priority: null }))}
                  accessibilityRole="button"
                  accessibilityState={{ selected: localFilters.priority === null }}
                >
                  <Text
                    style={[
                      styles.gridBtnText,
                      localFilters.priority === null && styles.gridBtnTextActive,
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
                      style={[styles.gridBtn, isSelected && styles.gridBtnActive]}
                      onPress={() => setLocalFilters((prev) => ({ ...prev, priority: item.value }))}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                    >
                      <View style={[styles.priorityDot, { backgroundColor: item.color }]} />
                      <Text style={[styles.gridBtnText, isSelected && styles.gridBtnTextActive]}>
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* 3. Filter Mata Kuliah */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>{t('tasks.courseHeader')}</Text>
              <ScrollView
                style={styles.courseScrollContainer}
                nestedScrollEnabled
                showsVerticalScrollIndicator={true}
              >
                <View style={styles.courseListWrapper}>
                  {/* Opsi: Semua Mata Kuliah (Hanya tampil jika ada mata kuliah di semester aktif) */}
                  {courses.length > 0 && (
                    <Pressable
                      style={[
                        styles.courseRowCard,
                        localFilters.courseId === null && styles.courseRowCardSelected,
                      ]}
                      onPress={() => setLocalFilters((prev) => ({ ...prev, courseId: null }))}
                      accessibilityRole="button"
                      accessibilityState={{ selected: localFilters.courseId === null }}
                    >
                      <View style={styles.courseRowLeft}>
                        <View style={[styles.courseDot, { backgroundColor: THEME.colors.ink }]} />
                        <Text
                          style={[
                            styles.courseRowText,
                            localFilters.courseId === null && styles.courseRowTextSelected,
                          ]}
                          numberOfLines={1}
                        >
                          {t('tasks.allCourses')}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.radioCircle,
                          localFilters.courseId === null && styles.radioCircleSelected,
                        ]}
                      >
                        {localFilters.courseId === null && (
                          <Check size={11} color={THEME.colors.ink} strokeWidth={3} />
                        )}
                      </View>
                    </Pressable>
                  )}

                  {/* Opsi per mata kuliah */}
                  {courses.length === 0 ? (
                    <View style={styles.emptyCoursesContainer}>
                      <Text style={styles.emptyCoursesText}>
                        {t('tasks.noCourses')}
                      </Text>
                    </View>
                  ) : (
                    courses.map((c) => {
                      const isSelected = localFilters.courseId === c.id;
                      const courseColor =
                        THEME.colors.course[
                          (c.colorKey as keyof typeof THEME.colors.course) ?? 'periwinkle'
                        ] ?? THEME.colors.periwinkle;
                      const displayText = (c as any).code ? `${(c as any).code} · ${c.name}` : c.name;

                      return (
                        <Pressable
                          key={c.id}
                          style={[
                            styles.courseRowCard,
                            isSelected && styles.courseRowCardSelected,
                          ]}
                          onPress={() =>
                            setLocalFilters((prev) => ({
                              ...prev,
                              courseId: prev.courseId === c.id ? null : c.id,
                            }))
                          }
                          accessibilityRole="button"
                          accessibilityState={{ selected: isSelected }}
                        >
                          <View style={styles.courseRowLeft}>
                            <View style={[styles.courseDot, { backgroundColor: courseColor }]} />
                            <Text
                              style={[
                                styles.courseRowText,
                                isSelected && styles.courseRowTextSelected,
                              ]}
                              numberOfLines={1}
                              ellipsizeMode="tail"
                            >
                              {displayText}
                            </Text>
                          </View>
                          <View
                            style={[
                              styles.radioCircle,
                              isSelected && styles.radioCircleSelected,
                            ]}
                          >
                            {isSelected && (
                              <Check size={11} color={THEME.colors.ink} strokeWidth={3} />
                            )}
                          </View>
                        </Pressable>
                      );
                    })
                  )}
                </View>
              </ScrollView>
            </View>
          </ScrollView>

          {/* Footer Buttons */}
          <View style={styles.footerRow}>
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
              <Text style={styles.applyButtonText}>{t('tasks.apply')}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: THEME.overlay.ink(0.55),
    alignItems: 'center',
    justifyContent: 'center',
    padding: THEME.spacing.lg,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    maxHeight: '85%',
    backgroundColor: THEME.colors.paper,
    borderWidth: 2,
    borderColor: THEME.colors.line,
    borderRadius: THEME.shapes.radius.card,
    padding: 18,
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    boxShadow: THEME.shadows.card.boxShadow,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1.5,
    borderBottomColor: THEME.overlay.tint(0.12),
  },
  title: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 16,
    fontWeight: '600',
    color: THEME.colors.ink,
  },
  closeButton: {
    width: 28,
    height: 28,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    marginVertical: 12,
  },
  section: {
    marginBottom: 16,
  },
  sectionLabel: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 11,
    fontWeight: '600',
    color: THEME.colors.mutedStrong,
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  gridRow3: {
    flexDirection: 'row',
    gap: 6,
  },
  gridRow4: {
    flexDirection: 'row',
    gap: 6,
  },
  gridBtn: {
    flex: 1,
    height: 38,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 4,
  },
  gridBtnActive: {
    backgroundColor: THEME.colors.primary,
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 1.5, height: 1.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    boxShadow: THEME.shadows.sm.boxShadow,
  },
  gridBtnText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 11,
    fontWeight: '600',
    color: THEME.colors.ink,
    textAlign: 'center',
  },
  gridBtnTextActive: {
    fontWeight: '800',
  },
  priorityDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: THEME.colors.line,
  },
  courseScrollContainer: {
    maxHeight: 200,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surfacePure,
  },
  courseListWrapper: {
    padding: 6,
    gap: 6,
  },
  courseRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: THEME.colors.surface,
  },
  courseRowCardSelected: {
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.primary,
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 1.5, height: 1.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 1,
    boxShadow: THEME.shadows.sm.boxShadow,
  },
  courseRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    marginRight: 8,
  },
  courseDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: THEME.colors.line,
    flexShrink: 0,
  },
  courseRowText: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 12,
    fontWeight: '600',
    color: THEME.colors.ink,
    flex: 1,
  },
  courseRowTextSelected: {
    fontFamily: THEME.typography.fonts.headline,
    fontWeight: '600',
  },
  radioCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  radioCircleSelected: {
    backgroundColor: THEME.colors.surfacePure,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 12,
    borderTopWidth: 1.5,
    borderTopColor: THEME.overlay.tint(0.12),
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
    color: THEME.colors.ink,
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
