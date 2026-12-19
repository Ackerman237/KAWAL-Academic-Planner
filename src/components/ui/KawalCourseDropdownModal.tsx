import { useTranslation } from 'react-i18next';
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Pressable } from './KawalPressable.tsx';
import { Check } from 'lucide-react-native';
import type { AppTheme } from '../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { isTactileEnabled } from '../../features/device/motion.ts';
import { KawalSheet } from './KawalSheet.tsx';
import type { Course } from '../../domain/types.ts';
import { formatCourseLabel } from '../../domain/courseLabel.ts';

export interface KawalCourseDropdownModalProps {
  visible: boolean;
  courses: Course[];
  selectedId?: string;
  onSelect: (course: Course) => void;
  onClose: () => void;
}

/**
 * Bottom sheet Neo-Brutalist untuk memilih mata kuliah.
 * Item menampilkan dot warna MK, kode + nama, serta dosen & kelas.
 */
export const KawalCourseDropdownModal: React.FC<KawalCourseDropdownModalProps> = ({
  visible,
  courses,
  selectedId,
  onSelect,
  onClose,
}) => {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();

  return (
    <KawalSheet
      visible={visible}
      onClose={onClose}
      title={t('pickers.courseTitle')}
      closeLabel={t('courses.close')}
    >
      <View style={styles.listContent}>
            {courses.length === 0 && (
              <Text style={styles.emptyText}>{t('pickers.courseEmpty')}</Text>
            )}
            {courses.map((course) => {
              const isActive = course.id === selectedId;
              const colorKey = (course.colorKey ?? 'periwinkle') as keyof typeof THEME.colors.course;
              return (
                <Pressable
                  key={course.id}
                  style={({ pressed }) => [
                    styles.row,
                    isActive && styles.rowActive,
                    pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                  ]}
                  onPress={() => onSelect(course)}
                  accessibilityRole="button"
                  accessibilityLabel={`Pilih mata kuliah ${course.name}`}
                >
                  <View
                    style={[
                      styles.courseDot,
                      { backgroundColor: THEME.colors.course[colorKey] ?? THEME.colors.periwinkle },
                    ]}
                  />
                  <View style={styles.rowTextGroup}>
                    <Text style={styles.rowTitle} numberOfLines={1}>
                      {formatCourseLabel(course)}
                    </Text>
                    {(course.lecturer || course.className) && (
                      <Text style={styles.rowSubtitle} numberOfLines={1}>
                        {[course.lecturer, course.className].filter(Boolean).join(' · ')}
                      </Text>
                    )}
                  </View>
                  {isActive && (
                    <Check size={18} color={THEME.colors.ink} strokeWidth={3} />
                  )}
                </Pressable>
              );
            })}
      </View>
    </KawalSheet>
  );
};

const createStyles = (THEME: AppTheme) => StyleSheet.create({
  listContent: {
    gap: 10,
    paddingRight: 2,
    paddingBottom: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: THEME.shapes.radius.input,
    borderWidth: 2,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surface,
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    boxShadow: THEME.shadows.sm.boxShadow,
  },
  rowActive: {
    backgroundColor: THEME.colors.tintYellow,
  },
  courseDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: THEME.colors.line,
  },
  rowTextGroup: {
    flex: 1,
  },
  rowTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 13,
    fontWeight: '600',
    color: THEME.colors.ink,
  },
  rowSubtitle: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 11,
    color: THEME.colors.mutedStrong,
    marginTop: 2,
  },
  emptyText: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 13,
    color: THEME.colors.muted,
    textAlign: 'center',
    paddingVertical: 16,
  },
});
