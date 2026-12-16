import { isTactileEnabled } from '../../../features/device/motion.ts';
import React from 'react';
import {
  View,
  Text,
  Pressable,
  Animated,
  StyleSheet,
} from 'react-native';
import {
  X,
  CheckSquare,
  Calendar,
  FlaskConical,
  User,
  ChevronRight,
} from 'lucide-react-native';
import { THEME } from '../../../theme/tokens.ts';
import { styles } from '../add.styles.ts';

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
  return (
    <View style={styles.safeArea}>
      {/* Dim Overlay Backdrop dengan Transisi Opacity */}
      <Animated.View style={[styles.backdropDim, { opacity: fadeAnim }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Tutup menu"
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
            <Text style={styles.sheetTitle}>Tambah baru</Text>
            <Text style={styles.sheetSubtitle}>
              Pilih jenis agenda yang ingin ditambahkan
            </Text>
          </View>
          <Pressable
            style={({ pressed }) => [
              styles.closeButton,
              pressed && isTactileEnabled() && { transform: [{ translateX: 2 }, { translateY: 2 }] },
            ]}
            onPress={onClose}
            accessibilityLabel="Tutup"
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
            accessibilityLabel="Tambah tugas baru"
          >
            <View style={styles.actionLeft}>
              <View style={styles.iconBox}>
                <CheckSquare size={20} color={THEME.colors.ink} strokeWidth={2} />
              </View>
              <View style={styles.actionTextGroup}>
                <Text style={styles.actionTitle}>Tugas baru</Text>
                <Text style={styles.actionSubtitle}>Tugas, laporan, kuis, atau PR</Text>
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
            accessibilityLabel="Tambah jadwal kuliah"
          >
            <View style={styles.actionLeft}>
              <View style={styles.iconBox}>
                <Calendar size={20} color={THEME.colors.ink} strokeWidth={2} />
              </View>
              <View style={styles.actionTextGroup}>
                <Text style={styles.actionTitle}>Jadwal kuliah</Text>
                <Text style={styles.actionSubtitle}>Berulang tiap minggu</Text>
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
            accessibilityLabel="Tambah agenda ujian atau praktikum"
          >
            <View style={styles.actionLeft}>
              <View style={styles.iconBox}>
                <FlaskConical size={20} color={THEME.colors.ink} strokeWidth={2} />
              </View>
              <View style={styles.actionTextGroup}>
                <Text style={styles.actionTitle}>Ujian / Praktikum</Text>
                <Text style={styles.actionSubtitle}>Agenda sekali saja atau jadwal khusus</Text>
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
            accessibilityLabel="Tambah aktivitas pribadi"
          >
            <View style={styles.actionLeft}>
              <View style={styles.iconBox}>
                <User size={20} color={THEME.colors.ink} strokeWidth={2} />
              </View>
              <View style={styles.actionTextGroup}>
                <Text style={styles.actionTitle}>Aktivitas pribadi</Text>
                <Text style={styles.actionSubtitle}>Belajar mandiri, rapat, atau organisasi</Text>
              </View>
            </View>
            <ChevronRight size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>
        </View>
      </Animated.View>
    </View>
  );
}
