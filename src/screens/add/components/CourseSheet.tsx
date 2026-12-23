import React from 'react';
import { Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { AppSheet } from '../../../components/ui/kawal/AppSheet.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { formatCourseLabel } from '../../../domain/courseLabel.ts';
import type { Course } from '../../../domain/types.ts';
import { createStyles } from '../taskForm.styles.ts';

export interface CourseSheetProps {
  visible: boolean;
  courses: Course[];
  selectedId?: string;
  onSelect: (course: Course) => void;
  onClose: () => void;
}

export function CourseSheet({ visible, courses, selectedId, onSelect, onClose }: CourseSheetProps) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { colors, form } = theme.kawal;
  const { t } = useTranslation();

  return (
    <AppSheet visible={visible} onClose={onClose} closeLabel={t('pickers.courseCloseA11y')} title={t('pickers.courseTitle')}>
      {courses.map((course) => {
        const selected = course.id === selectedId;
        return (
          <Pressable
            key={course.id}
            onPress={() => {
              onSelect(course);
              onClose();
            }}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            style={[styles.courseRow, selected && styles.courseRowSelected]}
          >
            <Text style={styles.courseName} numberOfLines={1}>{formatCourseLabel(course)}</Text>
            {selected && <Check size={form.icon} color={colors.primary} />}
          </Pressable>
        );
      })}
    </AppSheet>
  );
}
