import { useTranslation } from 'react-i18next';
import React from 'react';
import {
  Modal,
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { Check } from 'lucide-react-native';
import { THEME } from '../../theme/tokens.ts';
import { modalAnimation, isTactileEnabled } from '../../features/device/motion.ts';
import type { Course } from '../../domain/types.ts';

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
}) => {  const { t } = useTranslation();

  return (
    <Modal
      visible={visible}
      transparent
      animationType={modalAnimation('slide')}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdropTouch} onPress={onClose} accessibilityLabel={t('pickers.courseCloseA11y')} />
        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>{t('pickers.courseTitle')}</Text>
            <Pressable
              style={({ pressed }) => [
                styles.closeButton,
                pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel={t('courses.close')}
            >
              <Text style={styles.closeButtonText}>X</Text>
            </Pressable>
          </View>

          <ScrollView
            style={styles.list}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          >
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
                      {course.code ? `${course.code} - ` : ''}
                      {course.name}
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
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: THEME.overlay.ink(0.5),
    justifyContent: 'flex-end',
  },
  backdropTouch: {
    flex: 1,
  },
  sheet: {
    backgroundColor: THEME.colors.paper,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderTopWidth: 2,
    borderTopColor: THEME.colors.line,
    maxHeight: '70%',
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 8,
    boxShadow: THEME.shadows.sheetTop.boxShadow,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 10,
    borderBottomWidth: 2,
    borderBottomColor: THEME.colors.line,
  },
  sheetTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 16,
    fontWeight: '600',
    color: THEME.colors.ink,
    textTransform: 'uppercase',
  },
  closeButton: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    boxShadow: THEME.shadows.sm.boxShadow,
  },
  closeButtonText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 12,
    fontWeight: '600',
    color: THEME.colors.ink,
  },
  list: {
    flexGrow: 0,
  },
  listContent: {
    padding: 14,
    gap: 10,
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
