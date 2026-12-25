import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Clock, MapPin, User } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { formatCourseInfo, type EnrichedCourseItem } from '../../../data/repositories/coursesRepo.ts';
import { createStyles } from '../courses.styles.ts';

interface CourseCardProps {
  course: EnrichedCourseItem;
  onPress: () => void;
}

export function CourseCard({ course, onPress }: CourseCardProps) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { colors, courses } = theme.kawal;
  const { t } = useTranslation();

  const rows = [
    { key: 'lecturer', Icon: User, value: course.lecturer },
    { key: 'schedule', Icon: Clock, value: course.scheduleSummary },
    { key: 'room', Icon: MapPin, value: course.room },
  ];

  return (
    <Pressable
      style={styles.card}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t('courses.cardA11y', {
        name: course.name,
        credits: course.credits,
        cls: course.className ? `, ${course.className}` : '',
      })}
      accessibilityHint={t('courses.hintOpen')}
    >
      <View style={styles.cardTop}>
        <Text style={styles.cardInfo} numberOfLines={1}>{formatCourseInfo(course)}</Text>
        {course.activeTaskCount > 0 && (
          <Text style={styles.cardTasks}>{t('courses.activeTasks', { count: course.activeTaskCount })}</Text>
        )}
      </View>
      <Text style={styles.cardName}>{course.name}</Text>
      <View style={styles.details}>
        {rows.map(({ key, Icon, value }) =>
          value ? (
            <View key={key} style={styles.meta}>
              <Icon size={courses.metaIcon} strokeWidth={2} color={colors.textMuted} />
              <Text style={styles.metaText} numberOfLines={1}>{value}</Text>
            </View>
          ) : null,
        )}
      </View>
    </Pressable>
  );
}
