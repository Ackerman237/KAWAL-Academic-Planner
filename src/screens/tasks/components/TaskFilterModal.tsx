import React, { useState, useEffect } from 'react';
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
  const [localFilters, setLocalFilters] = useState<TaskFilterOptions>(filters);

  useEffect(() => {
    if (visible) {
      setLocalFilters(filters);
    }
  }, [visible, filters]);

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
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Tutup filter" />
        <View style={styles.card}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Filter & Urutkan</Text>
            <Pressable
              style={({ pressed }) => [
                styles.closeButton,
                pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Tutup"
            >
              <X size={16} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
          </View>

          <ScrollView style={styles.scrollBody} showsVerticalScrollIndicator={false}>
            {/* 1. Urutkan Berdasarkan */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>URUTKAN BERDASARKAN</Text>
              <View style={styles.chipRow}>
                {[
                  { key: 'deadline' as const, label: 'Tenggat Waktu' },
                  { key: 'priority' as const, label: 'Prioritas Tertinggi' },
                  { key: 'course' as const, label: 'Nama Matkul' },
                ].map((item) => {
                  const isSelected = localFilters.sortBy === item.key;
                  return (
                    <Pressable
                      key={item.key}
                      style={[styles.chip, isSelected && styles.chipActive]}
                      onPress={() => setLocalFilters((prev) => ({ ...prev, sortBy: item.key }))}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                    >
                      <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* 2. Filter Prioritas */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>PRIORITAS</Text>
              <View style={styles.chipRow}>
                <Pressable
                  style={[styles.chip, localFilters.priority === null && styles.chipActive]}
                  onPress={() => setLocalFilters((prev) => ({ ...prev, priority: null }))}
                  accessibilityRole="button"
                  accessibilityState={{ selected: localFilters.priority === null }}
                >
                  <Text style={[styles.chipText, localFilters.priority === null && styles.chipTextActive]}>
                    Semua
                  </Text>
                </Pressable>
                {[
                  { value: 2 as TaskPriority, label: 'Tinggi' },
                  { value: 1 as TaskPriority, label: 'Sedang' },
                  { value: 0 as TaskPriority, label: 'Rendah' },
                ].map((item) => {
                  const isSelected = localFilters.priority === item.value;
                  return (
                    <Pressable
                      key={item.value}
                      style={[styles.chip, isSelected && styles.chipActive]}
                      onPress={() => setLocalFilters((prev) => ({ ...prev, priority: item.value }))}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                    >
                      <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* 3. Filter Mata Kuliah */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>MATA KULIAH</Text>
              <View style={styles.chipRow}>
                <Pressable
                  style={[styles.chip, localFilters.courseId === null && styles.chipActive]}
                  onPress={() => setLocalFilters((prev) => ({ ...prev, courseId: null }))}
                  accessibilityRole="button"
                  accessibilityState={{ selected: localFilters.courseId === null }}
                >
                  <Text style={[styles.chipText, localFilters.courseId === null && styles.chipTextActive]}>
                    Semua Mata Kuliah
                  </Text>
                </Pressable>
                {courses.map((c) => {
                  const isSelected = localFilters.courseId === c.id;
                  return (
                    <Pressable
                      key={c.id}
                      style={[styles.chip, isSelected && styles.chipActive]}
                      onPress={() => setLocalFilters((prev) => ({ ...prev, courseId: c.id }))}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                    >
                      <Text
                        style={[styles.chipText, isSelected && styles.chipTextActive]}
                        numberOfLines={1}
                      >
                        {c.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </ScrollView>

          {/* Footer Buttons */}
          <View style={styles.footerRow}>
            <Pressable
              style={({ pressed }) => [
                styles.resetButton,
                pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              onPress={handleReset}
              accessibilityRole="button"
              accessibilityLabel="Reset filter"
            >
              <Text style={styles.resetButtonText}>Reset</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.applyButton,
                pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              onPress={handleApply}
              accessibilityRole="button"
              accessibilityLabel="Terapkan filter"
            >
              <Text style={styles.applyButtonText}>Terapkan</Text>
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
    borderColor: THEME.colors.ink,
    borderRadius: THEME.shapes.radius.card,
    padding: 18,
    shadowColor: THEME.colors.ink,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1.5,
    borderBottomColor: THEME.overlay.ink(0.12),
  },
  title: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 16,
    fontWeight: '800',
    color: THEME.colors.ink,
  },
  closeButton: {
    width: 28,
    height: 28,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: THEME.colors.ink,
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
    fontWeight: '800',
    color: THEME.colors.mutedStrong,
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: THEME.colors.ink,
    backgroundColor: THEME.colors.surface,
  },
  chipActive: {
    backgroundColor: THEME.colors.primary,
    shadowColor: THEME.colors.ink,
    shadowOffset: { width: 1.5, height: 1.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  chipText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 12,
    fontWeight: '600',
    color: THEME.colors.ink,
  },
  chipTextActive: {
    fontWeight: '800',
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 12,
    borderTopWidth: 1.5,
    borderTopColor: THEME.overlay.ink(0.12),
  },
  resetButton: {
    flex: 1,
    height: 42,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: THEME.colors.ink,
    backgroundColor: THEME.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetButtonText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.ink,
  },
  applyButton: {
    flex: 2,
    height: 42,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: THEME.colors.ink,
    backgroundColor: THEME.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: THEME.colors.ink,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  applyButtonText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 13,
    fontWeight: '800',
    color: THEME.colors.ink,
  },
});
