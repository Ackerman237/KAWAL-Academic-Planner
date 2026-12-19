import { useTranslation } from 'react-i18next';
import { isTactileEnabled } from '../../../features/device/motion.ts';
import React from 'react';
import { View, Text, Animated, StyleSheet } from 'react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import {
  X,
  CheckSquare,
  Calendar,
  FlaskConical,
  User,
  ChevronRight,
} from 'lucide-react-native';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from '../add.styles.ts';

interface AddActionMenuProps {
  slideAnim: Animated.Value;
  fadeAnim: Animated.Value;
  onSelectTask: () => void;
  onSelectSchedule: () => void;
  onSelectExam: () => void;
  onSelectPersonal?: () => void;
  onClose: () => void;
}

export function AddActionMenu({
  slideAnim,
  fadeAnim,
  onSelectTask,
  onSelectSchedule,
  onSelectExam,
  onSelectPersonal,
  onClose,
}: AddActionMenuProps) {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  return (
    <View style={styles.safeArea}>
      {/* Dim Overlay Backdrop dengan Transisi Opacity */}
      <Animated.View style={[styles.backdropDim, { opacity: fadeAnim }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel={t('addMenu.closeMenuA11y')}
        />
      </Animated.View>

      {/* Action Sheet Card dengan Transisi Slide-in */}
      <Animated.View
        style={[
          styles.sheetContainer,
          { transform: [{ translateY: slideAnim }] },
        ]}
      >
        {/* Drag Handle */}
        <View style={styles.dragHandleContainer}>
          <View style={styles.dragHandle} />
        </View>

        {/* Sheet Header */}
        <View style={styles.sheetHeader}>
          <View>
            <Text style={styles.sheetTitle}>{t('addMenu.title')}</Text>
            <Text style={styles.sheetSubtitle}>
              {t('addMenu.subtitle')}
            </Text>
          </View>
          <Pressable
            style={({ pressed }) => [
              styles.closeButton,
              pressed && isTactileEnabled() && { transform: [{ translateX: 2 }, { translateY: 2 }] },
            ]}
            onPress={onClose}
            accessibilityLabel={t('courses.close')}
          >
            <X size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>
        </View>

        {/* Action Rows */}
        <View style={styles.actionList}>
          {/* Row 1: Tugas baru (Primary Yellow Card) */}
          <Pressable
            style={({ pressed }) => [
              styles.actionRow,
              styles.actionRowPrimary,
              pressed && isTactileEnabled() && { transform: [{ translateX: 2 }, { translateY: 2 }] },
            ]}
            onPress={onSelectTask}
            accessibilityLabel={t('addMenu.taskA11y')}
          >
            <View style={styles.actionLeft}>
              <View style={styles.iconBox}>
                <CheckSquare size={20} color={THEME.colors.ink} strokeWidth={2} />
              </View>
              <View style={styles.actionTextGroup}>
                <Text style={styles.actionTitle}>{t('addMenu.taskTitle')}</Text>
                <Text style={styles.actionSubtitle}>{t('addMenu.taskSub')}</Text>
              </View>
            </View>
            <ChevronRight size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>

          {/* Row 2: Jadwal kuliah */}
          <Pressable
            style={({ pressed }) => [
              styles.actionRow,
              styles.actionRowDefault,
              pressed && isTactileEnabled() && { transform: [{ translateX: 2 }, { translateY: 2 }] },
            ]}
            onPress={onSelectSchedule}
            accessibilityLabel={t('addMenu.scheduleA11y')}
          >
            <View style={styles.actionLeft}>
              <View style={styles.iconBox}>
                <Calendar size={20} color={THEME.colors.ink} strokeWidth={2} />
              </View>
              <View style={styles.actionTextGroup}>
                <Text style={styles.actionTitle}>{t('addMenu.scheduleTitle')}</Text>
                <Text style={styles.actionSubtitle}>{t('addMenu.scheduleSub')}</Text>
              </View>
            </View>
            <ChevronRight size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>

          {/* Row 3: Ujian / Praktikum */}
          <Pressable
            style={({ pressed }) => [
              styles.actionRow,
              styles.actionRowDefault,
              pressed && isTactileEnabled() && { transform: [{ translateX: 2 }, { translateY: 2 }] },
            ]}
            onPress={onSelectExam}
            accessibilityLabel={t('addMenu.examA11y')}
          >
            <View style={styles.actionLeft}>
              <View style={styles.iconBox}>
                <FlaskConical size={20} color={THEME.colors.ink} strokeWidth={2} />
              </View>
              <View style={styles.actionTextGroup}>
                <Text style={styles.actionTitle}>{t('addMenu.examTitle')}</Text>
                <Text style={styles.actionSubtitle}>{t('addMenu.examSub')}</Text>
              </View>
            </View>
            <ChevronRight size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>

          {/* Row 4: Aktivitas pribadi */}
          <Pressable
            style={({ pressed }) => [
              styles.actionRow,
              styles.actionRowDefault,
              pressed && isTactileEnabled() && { transform: [{ translateX: 2 }, { translateY: 2 }] },
            ]}
            onPress={() => {
              if (onSelectPersonal) {
                onSelectPersonal();
              }
            }}
            accessibilityLabel={t('addMenu.personalA11y')}
          >
            <View style={styles.actionLeft}>
              <View style={styles.iconBox}>
                <User size={20} color={THEME.colors.ink} strokeWidth={2} />
              </View>
              <View style={styles.actionTextGroup}>
                <Text style={styles.actionTitle}>{t('addMenu.personalTitle')}</Text>
                <Text style={styles.actionSubtitle}>{t('addMenu.personalSub')}</Text>
              </View>
            </View>
            <ChevronRight size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>
        </View>
      </Animated.View>
    </View>
  );
}
