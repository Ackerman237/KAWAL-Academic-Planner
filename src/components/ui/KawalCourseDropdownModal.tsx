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

export interface KawalCourseDropdownModalProps {
  visible: boolean;
  courses: Course[];
  selectedId?: string;
  onSelect: (course: Course) => void;
  onClose: () => void;
}

/**
 * Bottom sheet Neo-Brutalist untuk memilih mata kuliah dengan pencarian cepat.
 * Item menampilkan strip warna matkul, badge kode, nama, serta dosen & kelas.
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
            const accentColor = THEME.colors.course[colorKey] ?? THEME.colors.periwinkle;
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
                <View style={[styles.accentStrip, { backgroundColor: accentColor }]} />
                <View style={styles.rowBody}>
                  <View style={styles.rowTextGroup}>
                    <View style={styles.titleLine}>
                      {!!course.code && (
                        <View style={[styles.codeBadge, { backgroundColor: accentColor }]}>
                          <Text style={styles.codeBadgeText}>{course.code}</Text>
                        </View>
                      )}
                      <Text style={styles.rowTitle} numberOfLines={1}>
                        {course.name}
                      </Text>
                    </View>
                    {(course.lecturer || course.className) && (
                      <Text style={styles.rowSubtitle} numberOfLines={1}>
                        {[course.lecturer, course.className].filter(Boolean).join(' · ')}
                      </Text>
                    )}
                  </View>
                  {isActive && (
                    <View style={styles.checkBadge}>
                      <Check size={14} color={THEME.colors.onPrimary} strokeWidth={3} />
                    </View>
                  )}
                </View>
              </Pressable>
            );
          })}
      </View>
    </KawalSheet>
  );
};

const createStyles = (THEME: AppTheme) =>
  StyleSheet.create({
    listContent: {
      gap: 10,
      paddingRight: 2,
      paddingBottom: 2,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'stretch',
      borderRadius: THEME.shapes.radius.card,
      borderWidth: 2,
      borderColor: THEME.colors.line,
      backgroundColor: THEME.colors.surfacePure,
      overflow: 'hidden',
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
    accentStrip: {
      width: 8,
      borderRightWidth: 2,
      borderRightColor: THEME.colors.line,
    },
    rowBody: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingVertical: 11,
      paddingHorizontal: 12,
    },
    rowTextGroup: {
      flex: 1,
      gap: 3,
    },
    titleLine: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    codeBadge: {
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 4,
      borderWidth: 1.5,
      borderColor: THEME.colors.line,
    },
    codeBadgeText: {
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 10,
      fontWeight: '800',
      color: THEME.colors.ink,
    },
    rowTitle: {
      flex: 1,
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 14,
      fontWeight: '700',
      color: THEME.colors.ink,
    },
    rowSubtitle: {
      fontFamily: THEME.typography.fonts.body,
      fontSize: 11,
      color: THEME.colors.mutedStrong,
    },
    checkBadge: {
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: THEME.colors.primary,
      borderWidth: 2,
      borderColor: THEME.colors.line,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyText: {
      fontFamily: THEME.typography.fonts.body,
      fontSize: 13,
      color: THEME.colors.muted,
      textAlign: 'center',
      paddingVertical: 16,
    },
  });
