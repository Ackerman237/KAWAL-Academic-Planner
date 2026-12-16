import { isTactileEnabled } from '../../../features/device/motion.ts';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Animated,
  PanResponder,
  BackHandler,
  Easing,
  Keyboard,
  Dimensions,
} from 'react-native';
import { X, Clock } from 'lucide-react-native';
import { THEME } from '../../../theme/tokens.ts';
import { useMotion } from '../../../features/device/useMotion.ts';
import { useKawalAlert } from '../../../components/ui/useKawalAlert.tsx';
import { Checkbox } from '../../../components/ui/Checkbox.tsx';
import { KawalTimePickerModal } from '../../../components/ui/KawalTimePickerModal.tsx';
import type { Course, Event, Semester } from '../../../domain/types.ts';
import { formatMinutesToTime } from '../../../domain/time.ts';
import {
  MAX_CLASS_NAME_LENGTH,
  MAX_COURSE_CODE_LENGTH,
  MAX_COURSE_NAME_LENGTH,
  MAX_LECTURER_NAME_LENGTH,
} from '../../../domain/constants.ts';
import {
  buildWeeklyCourseEvent,
  resolveCourseEndMin,
} from '../../../domain/courseSchedule.ts';
import { toAcademicTitleCase, sanitizeLecturerName } from '../../../domain/sanitizer.ts';
import { insertCourseWithScheduleToDb } from '../../../data/repositories/coursesRepo.ts';
import { styles } from './addCourseSheet.styles.ts';

const COURSE_COLORS = ['periwinkle', 'lilac', 'pink', 'sky', 'peach', 'stone'] as const;

const DAY_OPTIONS = [
  { value: 1, label: 'Sen' },
  { value: 2, label: 'Sel' },
  { value: 3, label: 'Rab' },
  { value: 4, label: 'Kam' },
  { value: 5, label: 'Jum' },
  { value: 6, label: 'Sab' },
  { value: 7, label: 'Min' },
] as const;

// Rasio tinggi sheet: tidak ada referensi Stitch untuk form ini, jadi memakai
// pola action sheet yang sudah disetujui (compact -> 94% saat ditarik ke atas).
const COMPACT_HEIGHT_RATIO = 0.64;
const EXPANDED_HEIGHT_RATIO = 0.94;

function readEndMin(startMin: number, credits: number): { value: number | null; error: string | null } {
  try {
    return { value: resolveCourseEndMin(startMin, credits), error: null };
  } catch (err: any) {
    return { value: null, error: err?.message ?? 'Jadwal tidak valid.' };
  }
}

export interface AddCourseSheetProps {
  semester: Semester | null;
  sortOrder: number;
  onClose: () => void;
  onSaved: () => void;
}

export function AddCourseSheet({ semester, sortOrder, onClose, onSaved }: AddCourseSheetProps) {
  const { showAlert, alertElement } = useKawalAlert();
  // Portrait-locked app: simpan tinggi sekali agar sheet tidak melompat saat keyboard terbuka.
  const screenHeight = useRef(Dimensions.get('window').height).current;
  const compactHeight = Math.round(screenHeight * COMPACT_HEIGHT_RATIO);
  const expandedHeight = Math.round(screenHeight * EXPANDED_HEIGHT_RATIO);
  const expandRange = Math.max(1, expandedHeight - compactHeight);

  const [courseName, setCourseName] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [selectedCredits, setSelectedCredits] = useState<number>(3);
  const [lecturer, setLecturer] = useState('');
  const [className, setClassName] = useState('');
  const [selectedColor, setSelectedColor] = useState<string>('periwinkle');

  const [isScheduleEnabled, setIsScheduleEnabled] = useState(true);
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [startMin, setStartMin] = useState<number>(8 * 60);
  const [customEndMin, setCustomEndMin] = useState<number | null>(null);
  const [isTimePickerOpen, setIsTimePickerOpen] = useState(false);
  const [isEndTimePickerOpen, setIsEndTimePickerOpen] = useState(false);

  const [isExpanded, setIsExpanded] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLockRef = useRef(false);

  const slideAnim = useRef(new Animated.Value(400)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const expandAnim = useRef(new Animated.Value(0)).current;
  const motion = useMotion();

  const endMin = useMemo(
    () => readEndMin(startMin, selectedCredits),
    [startMin, selectedCredits]
  );

  const effectiveEndMin = customEndMin ?? (endMin.value ?? Math.min(startMin + selectedCredits * 50, 1439));

  useEffect(() => {
    Animated.parallel([
      // Satu Animated.View juga menganimasikan `height` (JS). Driver slide harus
      // JS juga, kalau tidak node-nya pindah ke native dan height ditolak.
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: motion.ms(220),
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: motion.ms(220),
        useNativeDriver: true,
      }),
    ]).start();
  }, [slideAnim, fadeAnim, motion]);

  const closeSheet = useCallback(
    (after?: () => void) => {
      Keyboard.dismiss();
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 400,
          duration: motion.ms(180),
          useNativeDriver: false,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: motion.ms(180),
          useNativeDriver: true,
        }),
      ]).start(() => {
        onClose();
        after?.();
      });
    },
    [slideAnim, fadeAnim, onClose, motion]
  );

  const snapTo = useCallback(
    (expanded: boolean) => {
      setIsExpanded(expanded);
      Animated.timing(expandAnim, {
        toValue: expanded ? 1 : 0,
        duration: motion.ms(200),
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    },
    [expandAnim, motion]
  );

  const springSlideBack = useCallback(() => {
    (motion.enabled
      ? Animated.spring(slideAnim, { toValue: 0, useNativeDriver: false, friction: 8, tension: 80 })
      : Animated.timing(slideAnim, { toValue: 0, duration: 0, useNativeDriver: false })
    ).start();
  }, [slideAnim, motion]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_evt, gesture) => Math.abs(gesture.dy) > 3,
        onPanResponderMove: (_evt, gesture) => {
          if (gesture.dy < 0) {
            const base = isExpanded ? 1 : 0;
            expandAnim.setValue(Math.min(1, base + -gesture.dy / expandRange));
          } else {
            slideAnim.setValue(gesture.dy);
          }
        },
        onPanResponderRelease: (_evt, gesture) => {
          if (gesture.dy > 90 || gesture.vy > 1.2) {
            closeSheet();
            return;
          }
          if (gesture.dy < -30 || gesture.vy < -0.7) {
            springSlideBack();
            snapTo(true);
            return;
          }
          if (isExpanded && gesture.dy > 30) {
            springSlideBack();
            snapTo(false);
            return;
          }
          springSlideBack();
          snapTo(isExpanded);
        },
        onPanResponderTerminate: () => {
          springSlideBack();
          snapTo(isExpanded);
        },
      }),
    [isExpanded, expandRange, expandAnim, slideAnim, closeSheet, snapTo, springSlideBack]
  );

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      closeSheet();
      return true;
    });
    return () => subscription.remove();
  }, [closeSheet]);

  const handleSave = () => {
    if (submitLockRef.current) return;
    if (!courseName.trim()) {
      showAlert({ title: 'Perhatian', message: 'Nama mata kuliah wajib diisi.' });
      return;
    }
    if (!semester) {
      showAlert({ title: 'Perhatian', message: 'Belum ada semester aktif.' });
      return;
    }
    if (isScheduleEnabled && !endMin.value) {
      showAlert({ title: 'Perhatian', message: endMin.error ?? 'Jadwal kuliah tidak valid.' });
      return;
    }

    const now = Date.now();
    const sanitizedName = toAcademicTitleCase(courseName);
    const sanitizedCode = courseCode.trim().toUpperCase() || undefined;
    const sanitizedLecturer = lecturer.trim() ? sanitizeLecturerName(lecturer) : undefined;
    const sanitizedClass = className.trim() ? toAcademicTitleCase(className) : undefined;

    const newCourse: Course = {
      id: 'c-' + now,
      semesterId: semester.id,
      name: sanitizedName,
      code: sanitizedCode,
      lecturer: sanitizedLecturer,
      className: sanitizedClass,
      credits: selectedCredits,
      colorKey: selectedColor,
      sortOrder,
      createdAt: now,
      updatedAt: now,
    };

    submitLockRef.current = true;
    setIsSubmitting(true);

    let scheduleEvent: Event | undefined;
    try {
      if (isScheduleEnabled) {
        scheduleEvent = buildWeeklyCourseEvent({
          course: newCourse,
          schedule: { weekday: selectedDay, startMin, endMin: effectiveEndMin },
          semester,
          now,
        });
      }
      insertCourseWithScheduleToDb(newCourse, scheduleEvent);
    } catch (err: any) {
      submitLockRef.current = false;
      setIsSubmitting(false);
      showAlert({ title: 'Gagal Menyimpan', message: err?.message || 'Tidak dapat menyimpan mata kuliah.', variant: 'danger' });
      return;
    }

    closeSheet(onSaved);
  };

  const sheetHeight = expandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [compactHeight, expandedHeight],
  });

  const canSave =
    courseName.trim().length > 0 &&
    !isSubmitting &&
    (!isScheduleEnabled || effectiveEndMin > startMin);

  return (
    <View style={styles.overlay}>
      <Animated.View style={[styles.backdrop, { opacity: fadeAnim }]}>
        <Pressable
          style={{ flex: 1 }}
          onPress={() => closeSheet()}
          accessibilityLabel="Tutup modal"
        />
      </Animated.View>

      <Animated.View
        style={[styles.sheet, { height: sheetHeight, transform: [{ translateY: slideAnim }] }]}
      >
        <View style={styles.dragHandleContainer} {...panResponder.panHandlers}>
          <View style={styles.dragHandle} />
        </View>

        <View style={styles.header}>
          <Text style={styles.title}>Tambah Mata Kuliah</Text>
          <View style={styles.closeButtonContainer}>
            <View style={styles.closeButtonShadow} />
            <Pressable
              style={({ pressed }) => [
                styles.closeButton,
                pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              onPress={() => closeSheet()}
              accessibilityRole="button"
              accessibilityLabel="Tutup"
            >
              <X size={16} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
          </View>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Nama Mata Kuliah *</Text>
            <TextInput
              style={styles.input}
              value={courseName}
              onChangeText={setCourseName}
              placeholder="Contoh: Pemrograman Web"
              placeholderTextColor={THEME.overlay.tint(0.4)}
              maxLength={MAX_COURSE_NAME_LENGTH}
              autoCorrect={false}
              spellCheck={false}
              autoComplete="off"
              importantForAutofill="no"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Kode Mata Kuliah</Text>
            <TextInput
              style={styles.input}
              value={courseCode}
              onChangeText={setCourseCode}
              placeholder="Contoh: IF2105"
              placeholderTextColor={THEME.overlay.tint(0.4)}
              maxLength={MAX_COURSE_CODE_LENGTH}
              autoCapitalize="characters"
              autoCorrect={false}
              spellCheck={false}
              autoComplete="off"
              importantForAutofill="no"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Bobot SKS</Text>
            <View style={styles.sksRow}>
              {[1, 2, 3, 4, 6].map((credit) => (
                <Pressable
                  key={credit}
                  onPress={() => setSelectedCredits(credit)}
                  style={[styles.sksChip, selectedCredits === credit && styles.sksChipActive]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: selectedCredits === credit }}
                  accessibilityLabel={`${credit} SKS`}
                >
                  <Text
                    style={[
                      styles.sksChipText,
                      selectedCredits === credit && styles.sksChipTextActive,
                    ]}
                  >
                    {credit} SKS
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Dosen Pengampu</Text>
            <TextInput
              style={styles.input}
              value={lecturer}
              onChangeText={setLecturer}
              placeholder="Contoh: Dr. Bambang, M.Kom."
              placeholderTextColor={THEME.overlay.tint(0.4)}
              maxLength={MAX_LECTURER_NAME_LENGTH}
              autoCorrect={false}
              spellCheck={false}
              autoComplete="off"
              importantForAutofill="no"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Kelas / Ruang</Text>
            <TextInput
              style={styles.input}
              value={className}
              onChangeText={setClassName}
              placeholder="Contoh: Kelas B · Lab 2"
              placeholderTextColor={THEME.overlay.tint(0.4)}
              maxLength={MAX_CLASS_NAME_LENGTH}
              autoCorrect={false}
              spellCheck={false}
              autoComplete="off"
              importantForAutofill="no"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Warna Label</Text>
            <View style={styles.colorRow}>
              {COURSE_COLORS.map((col) => {
                const isSelected = selectedColor === col;
                return (
                  <Pressable
                    key={col}
                    onPress={() => setSelectedColor(col)}
                    style={[
                      styles.colorCircle,
                      { backgroundColor: THEME.colors.course[col] },
                      isSelected && styles.colorCircleSelected,
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    accessibilityLabel={`Warna ${col}`}
                  />
                );
              })}
            </View>
          </View>

          <View style={styles.scheduleHeader}>
            <Text style={styles.scheduleHeaderLabel}>Jadwal Kuliah</Text>
            <Checkbox
              checked={isScheduleEnabled}
              onToggle={() => setIsScheduleEnabled((prev) => !prev)}
              accessibilityLabel="Tambahkan jadwal kuliah ke kalender"
            />
          </View>

          {isScheduleEnabled && (
            <View style={styles.scheduleBox}>
              <View style={styles.dayRow}>
                {DAY_OPTIONS.map((day) => {
                  const isActive = selectedDay === day.value;
                  return (
                    <Pressable
                      key={day.value}
                      onPress={() => setSelectedDay(day.value)}
                      style={[styles.dayChip, isActive && styles.dayChipActive]}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isActive }}
                      accessibilityLabel={`Hari ${day.label}`}
                    >
                      <Text style={styles.dayChipText}>{day.label}</Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.timeRows}>
                <Pressable
                  style={styles.timeField}
                  onPress={() => setIsTimePickerOpen(true)}
                  accessibilityRole="button"
                  accessibilityLabel={`Jam mulai ${formatMinutesToTime(startMin)}, ketuk untuk mengubah`}
                >
                  <View>
                    <Text style={styles.timeLabel}>Mulai</Text>
                    <Text style={styles.timeValue}>{formatMinutesToTime(startMin)}</Text>
                  </View>
                  <Clock size={16} color={THEME.colors.ink} strokeWidth={2} />
                </Pressable>

                <Pressable
                  style={styles.timeField}
                  onPress={() => setIsEndTimePickerOpen(true)}
                  accessibilityRole="button"
                  accessibilityLabel={`Jam selesai ${formatMinutesToTime(effectiveEndMin)}, ketuk untuk mengubah`}
                >
                  <View>
                    <Text style={styles.timeLabel}>Selesai</Text>
                    <Text style={styles.timeValue}>{formatMinutesToTime(effectiveEndMin)}</Text>
                  </View>
                  <Clock size={16} color={THEME.colors.ink} strokeWidth={2} />
                </Pressable>
              </View>

              {effectiveEndMin <= startMin ? (
                <Text style={styles.scheduleError}>Jam selesai harus setelah jam mulai.</Text>
              ) : (
                <Text style={styles.scheduleHint}>
                  {customEndMin !== null
                    ? `Disesuaikan manual (${Math.floor((effectiveEndMin - startMin) / 60)}j ${(effectiveEndMin - startMin) % 60}m).`
                    : `Otomatis: ${selectedCredits} SKS × 50 menit.`}
                </Text>
              )}
            </View>
          )}
        </ScrollView>

        <View style={styles.saveButtonContainer}>
          <View style={styles.saveButtonShadow} />
          <Pressable
            style={({ pressed }) => [
              styles.saveButton,
              !canSave && styles.saveButtonDisabled,
              pressed && canSave && { transform: [{ translateX: 2 }, { translateY: 2 }] },
            ]}
            onPress={handleSave}
            disabled={!canSave}
            accessibilityRole="button"
            accessibilityLabel="Simpan Mata Kuliah"
          >
            <Text style={[styles.saveButtonText, !canSave && styles.saveButtonTextDisabled]}>
              Simpan Mata Kuliah
            </Text>
          </Pressable>
        </View>
      </Animated.View>

      <KawalTimePickerModal
        visible={isTimePickerOpen}
        value={startMin}
        onChange={(val) => {
          setStartMin(val);
          // Jika custom belum di-set atau sekarang invalid, sinkronkan
          if (customEndMin === null || customEndMin <= val) {
            setCustomEndMin(null);
          }
          setIsTimePickerOpen(false);
        }}
        onClose={() => setIsTimePickerOpen(false)}
      />

      <KawalTimePickerModal
        visible={isEndTimePickerOpen}
        value={effectiveEndMin}
        onChange={(val) => {
          setCustomEndMin(val);
          setIsEndTimePickerOpen(false);
        }}
        onClose={() => setIsEndTimePickerOpen(false)}
      />
      {alertElement}
    </View>
  );
}
