import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  Alert,
  BackHandler,
  Platform,
  Animated,
  StyleSheet,
  Easing,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';import {
  Search,
  Settings,
  ChevronDown,
  Layers,
  Plus,
  User,
  Clock,
  MapPin,
  X,
  Trash2,
  Bell,
} from 'lucide-react-native';
import { THEME } from '../../theme/tokens.ts';
import { Checkbox } from '../../components/ui/Checkbox.tsx';
import type { Course } from '../../domain/types.ts';
import {
  buildCoursesViewData,
  getCoursesFromDb,
  insertCourseToDb,
  deleteCourseInDb,
  type EnrichedCourseItem,
} from '../../data/repositories/coursesRepo.ts';
import { getEventsFromDb } from '../../data/repositories/calendarRepo.ts';
import { getTasksFromDb } from '../../data/repositories/tasksRepo.ts';
import { getSemestersFromDb } from '../../data/repositories/semestersRepo.ts';
import { useDeviceTier } from '../../features/device/useDeviceTier.ts';
import { NotificationSettingsModal } from '../settings/NotificationSettingsModal.tsx';
import { styles } from './courses.styles.ts';

const COURSE_COLORS = [
  'periwinkle',
  'lilac',
  'pink',
  'sky',
  'peach',
  'stone',
] as const;

export default function CoursesScreen() {
  const router = useRouter();
  const { capabilities } = useDeviceTier();
  const [refreshKey, setRefreshKey] = useState(0);

  // Focus effect untuk sinkronisasi SQLite
  useFocusEffect(
    useCallback(() => {
      setRefreshKey((k) => k + 1);
    }, [])
  );

  // Semester aktif dari SQLite (bukan dataset mock)
  const activeSemester = useMemo(
    () => getSemestersFromDb().find((s) => s.isActive),
    [refreshKey]
  );

  // Hitung view data secara reaktif
  const viewData = useMemo(() => {
    return buildCoursesViewData({
      allCourses: getCoursesFromDb(),
      allEvents: getEventsFromDb(),
      allTasks: getTasksFromDb(),
      semesterId: activeSemester?.id ?? '',
    });
  }, [refreshKey, activeSemester]);

  // Modal Tambah MK State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [courseName, setCourseName] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [selectedCredits, setSelectedCredits] = useState<number>(3);
  const [lecturer, setLecturer] = useState('');
  const [className, setClassName] = useState('');
  const [selectedColor, setSelectedColor] = useState<string>('periwinkle');

  // Mode Seleksi Hapus Batch
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);
  const selectionAnim = useRef(new Animated.Value(0)).current;
  const [isNotifModalOpen, setIsNotifModalOpen] = useState(false);

  const enterSelectionMode = (initialId?: string) => {
    setIsSelectionMode(true);
    setSelectedCourseIds(initialId ? [initialId] : []);
    Animated.timing(selectionAnim, {
      toValue: 1,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };

  const exitSelectionMode = () => {
    Animated.timing(selectionAnim, {
      toValue: 0,
      duration: 180,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      setIsSelectionMode(false);
      setSelectedCourseIds([]);
    });
  };

  const toggleSelectCourse = (id: string) => {
    setSelectedCourseIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleDeleteSelectedCourses = () => {
    if (selectedCourseIds.length === 0) return;
    const count = selectedCourseIds.length;
    Alert.alert(
      'Hapus Mata Kuliah',
      `Apakah Anda yakin ingin menghapus ${count} mata kuliah terpilih? Semua tugas terkait akan dipindahkan ke arsip.`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: () => {
            try {
              selectedCourseIds.forEach((id) => deleteCourseInDb(id));
              exitSelectionMode();
              setRefreshKey((k) => k + 1);
            } catch (err: any) {
              Alert.alert('Gagal Menghapus', err?.message || 'Terjadi kesalahan saat menghapus.');
            }
          },
        },
      ]
    );
  };

  // Animasi modal
  const slideAnim = useRef(new Animated.Value(400)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isAddModalOpen) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: capabilities.sheetDuration.in,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: capabilities.sheetDuration.in,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isAddModalOpen, capabilities.sheetDuration.in]);

  const closeModal = (onDone?: () => void) => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 400,
        duration: capabilities.sheetDuration.out,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: capabilities.sheetDuration.out,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setIsAddModalOpen(false);
      onDone?.();
    });
  };

  // Back button handling untuk in-screen modal & selection mode Android
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;

      const onBackPress = () => {
        if (isAddModalOpen) {
          closeModal();
          return true;
        }
        if (isSelectionMode) {
          exitSelectionMode();
          return true;
        }
        return false;
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [isAddModalOpen, isSelectionMode])
  );

  const resetForm = () => {
    setCourseName('');
    setCourseCode('');
    setSelectedCredits(3);
    setLecturer('');
    setClassName('');
    setSelectedColor('periwinkle');
  };

  const handleSaveCourse = () => {
    if (!courseName.trim()) {
      Alert.alert('Perhatian', 'Nama mata kuliah wajib diisi.');
      return;
    }
    if (!activeSemester) {
      Alert.alert('Perhatian', 'Belum ada semester aktif.');
      return;
    }

    const newCourse: Course = {
      id: 'c-' + Date.now(),
      semesterId: activeSemester.id,
      name: courseName.trim(),
      code: courseCode.trim() || undefined,
      lecturer: lecturer.trim() || undefined,
      className: className.trim() || undefined,
      credits: selectedCredits,
      colorKey: selectedColor,
      sortOrder: (viewData.courses.length + 1) * 10,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    try {
      insertCourseToDb(newCourse);
    } catch (err: any) {
      Alert.alert('Gagal Menyimpan', err?.message || 'Tidak dapat menyimpan mata kuliah.');
      return;
    }
    closeModal(() => {
      resetForm();
      setRefreshKey((k) => k + 1);
    });
  };

  const cardScale = selectionAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.92],
  });
  const cardTranslateX = selectionAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 22],
  });
  const checkboxOpacity = selectionAnim;
  const checkboxScale = selectionAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.5, 1],
  });
  const checkboxTranslateX = selectionAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-12, 0],
  });

  const renderCourseCard = (item: EnrichedCourseItem) => {
    const courseColor =
      THEME.colors.course[
        (item.colorKey as keyof typeof THEME.colors.course) ?? 'periwinkle'
      ] ?? THEME.colors.periwinkle;
    const isSelected = selectedCourseIds.includes(item.id);

    return (
      <View key={item.id} style={styles.courseItemRow}>
        {isSelectionMode && (
          <Animated.View
            style={[
              styles.courseCheckboxCol,
              {
                opacity: checkboxOpacity,
                transform: [
                  { scale: checkboxScale },
                  { translateX: checkboxTranslateX },
                ],
              },
            ]}
          >
            <Checkbox
              checked={isSelected}
              onToggle={() => toggleSelectCourse(item.id)}
              accessibilityLabel={`Pilih ${item.name}`}
            />
          </Animated.View>
        )}

        <Animated.View
          style={[
            { flex: 1 },
            {
              transform: [
                { scale: cardScale },
                { translateX: cardTranslateX },
              ],
            },
          ]}
        >
          <Pressable
            onPress={() => {
              if (isSelectionMode) {
                toggleSelectCourse(item.id);
              } else {
                router.push(`/course/${item.id}`);
              }
            }}
            onLongPress={() => {
              if (!isSelectionMode) {
                enterSelectionMode(item.id);
              }
            }}
            accessibilityRole="button"
            accessibilityLabel={`Mata kuliah ${item.name}, ${item.credits} SKS${item.className ? `, ${item.className}` : ''}`}
            accessibilityHint={
              isSelectionMode
                ? 'Tekan untuk memilih atau membatalkan pilihan'
                : 'Tekan untuk melihat detail jadwal dan tugas mata kuliah'
            }
            style={({ pressed }) => [
              styles.courseCard,
              pressed && { transform: [{ translateX: 2 }, { translateY: 2 }] },
            ]}
          >
            {/* Pita Warna Vertikal Kiri */}
            <View style={[styles.colorStrip, { backgroundColor: courseColor }]} />

            {/* Konten Kartu */}
            <View style={styles.cardContent}>
              {/* Baris Atas: Kode MK, Kelas & SKS, Tugas Aktif Pill */}
              <View style={styles.cardTopRow}>
                <View style={styles.badgeGroup}>
                  <View style={[styles.codeBadge, { backgroundColor: courseColor }]}>
                    <Text style={styles.codeBadgeText}>{item.code ?? 'MK'}</Text>
                  </View>
                  <Text style={styles.classSksText}>
                    {item.className ? `${item.className} · ` : ''}{item.credits} SKS
                  </Text>
                </View>

                {item.activeTaskCount > 0 && (
                  <View style={styles.taskPill}>
                    <View style={styles.taskDot} />
                    <Text style={styles.taskPillText}>
                      {item.activeTaskCount} tugas aktif
                    </Text>
                  </View>
                )}
              </View>

              {/* Judul Mata Kuliah */}
              <Text style={styles.courseTitle}>{item.name}</Text>

              {/* Divider Line */}
              <View style={styles.dividerLine} />

              {/* Dosen & Jadwal Detail */}
              <View style={styles.detailsCol}>
                {item.lecturer && (
                  <View style={styles.lecturerRow}>
                    <User size={14} color={THEME.colors.ink} strokeWidth={2} />
                    <Text numberOfLines={1} style={styles.lecturerText}>
                      {item.lecturer}
                    </Text>
                  </View>
                )}

                <View style={styles.scheduleAndRoomRow}>
                  <View style={styles.metaItem}>
                    <Clock size={14} color={THEME.colors.ink} strokeWidth={2} />
                    <Text style={styles.metaText}>{item.scheduleSummary}</Text>
                  </View>

                  {item.room && (
                    <View style={styles.metaItem}>
                      <MapPin size={14} color={THEME.colors.ink} strokeWidth={2} />
                      <Text style={styles.metaText}>{item.room}</Text>
                    </View>
                  )}
                </View>
              </View>
            </View>
          </Pressable>
        </Animated.View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Controls: Header, Semester Selector, Summary Bar */}
        <View style={styles.topSection}>
          {isSelectionMode ? (
            <View style={styles.headerSelectionRow}>
              <Pressable
                onPress={exitSelectionMode}
                style={styles.cancelSelectionBtn}
                accessibilityRole="button"
                accessibilityLabel="Batal mode pilih"
              >
                <X size={14} color={THEME.colors.ink} strokeWidth={2.5} />
                <Text style={styles.cancelSelectionText}>Batal</Text>
              </Pressable>
              <Text style={styles.selectionCountText}>
                {selectedCourseIds.length} dipilih
              </Text>
              <Pressable
                onPress={handleDeleteSelectedCourses}
                disabled={selectedCourseIds.length === 0}
                style={[
                  styles.deleteSelectedBtn,
                  selectedCourseIds.length === 0 && styles.deleteSelectedBtnDisabled,
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Hapus ${selectedCourseIds.length} mata kuliah`}
              >
                <Trash2 size={14} color={THEME.colors.ink} strokeWidth={2.5} />
                <Text style={styles.deleteSelectedText}>
                  Hapus ({selectedCourseIds.length})
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.headerRow}>
              <Text style={styles.headerTitle}>Mata Kuliah</Text>
              <View style={styles.headerActions}>
                <Pressable
                  style={({ pressed }) => [
                    styles.iconButton,
                    pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                  ]}
                  hitSlop={8}
                  onPress={() => enterSelectionMode()}
                  accessibilityRole="button"
                  accessibilityLabel="Kelola atau Hapus Mata Kuliah"
                >
                  <Trash2 size={18} color={THEME.colors.ink} strokeWidth={2.2} />
                </Pressable>
                <Pressable
                  style={({ pressed }) => [
                    styles.iconButton,
                    pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                  ]}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Cari Mata Kuliah"
                >
                  <Search size={18} color={THEME.colors.ink} strokeWidth={2.5} />
                </Pressable>
                <Pressable
                  style={({ pressed }) => [
                    styles.iconButton,
                    pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                  ]}
                  hitSlop={8}
                  onPress={() => setIsNotifModalOpen(true)}
                  accessibilityRole="button"
                  accessibilityLabel="Pengaturan Notifikasi & Alarm"
                >
                  <Bell size={18} color={THEME.colors.ink} strokeWidth={2.5} />
                </Pressable>
                <Pressable
                  style={({ pressed }) => [
                    styles.iconButton,
                    pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                  ]}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Pengaturan Mata Kuliah"
                >
                  <Settings size={18} color={THEME.colors.ink} strokeWidth={2.5} />
                </Pressable>
              </View>
            </View>
          )}

          {/* Semester Selector */}
          <View style={styles.semesterButtonRow}>
            <Pressable
              style={({ pressed }) => [
                styles.semesterButton,
                pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Pilih Semester"
            >
              <Text style={styles.semesterButtonText}>
                {activeSemester?.name ?? 'Semester'}
              </Text>
              <ChevronDown size={16} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
          </View>

          {/* Summary Stat Bar */}
          <View style={styles.summaryBar}>
            <View style={styles.summaryLeft}>
              <Layers size={18} color={THEME.colors.ink} strokeWidth={2.5} />
              <Text style={styles.summaryText}>
                Total {viewData.totalCourses} Mata Kuliah{' '}
                <Text style={styles.summaryDot}>Â·</Text> {viewData.totalCredits} SKS
              </Text>
            </View>
            <Pressable
              style={({ pressed }) => [
                styles.addCourseButton,
                pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              onPress={() => setIsAddModalOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Tambah Mata Kuliah Baru"
              accessibilityHint="Membuka formulir pembuatan mata kuliah baru"
            >
              <Plus size={14} color={THEME.colors.ink} strokeWidth={3} />
              <Text style={styles.addCourseButtonText}>Tambah MK</Text>
            </Pressable>
          </View>
        </View>

        {/* Course Cards Vertical Feed */}
        <View style={styles.courseList}>
          {viewData.courses.map((c) => renderCourseCard(c))}
        </View>
      </ScrollView>

      {/* Sheet Modal Tambah Mata Kuliah Baru */}
      {isAddModalOpen && (
        <View style={styles.modalOverlay}>
          <Animated.View style={[styles.modalBackdrop, { opacity: fadeAnim }]}>
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={() => closeModal()}
              accessibilityLabel="Tutup modal"
            />
          </Animated.View>

          <Animated.View
            style={[
              styles.modalSheet,
              { transform: [{ translateY: slideAnim }] },
            ]}
          >
            {/* Drag Handle */}
            <View style={styles.modalDragHandleContainer}>
              <View style={styles.modalDragHandle} />
            </View>

            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Tambah Mata Kuliah</Text>
              <View style={styles.modalCloseButtonContainer}>
                <View style={styles.modalCloseButtonShadow} />
                <Pressable
                  style={({ pressed }) => [
                    styles.modalCloseButton,
                    pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                  ]}
                  onPress={() => closeModal()}
                  accessibilityLabel="Tutup"
                >
                  <X size={16} color={THEME.colors.ink} strokeWidth={2.5} />
                </Pressable>
              </View>
            </View>

            {/* Form Fields */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Nama Mata Kuliah *</Text>
              <TextInput
                style={styles.modalInput}
                value={courseName}
                onChangeText={setCourseName}
                placeholder="Contoh: Pemrograman Web"
                placeholderTextColor={THEME.overlay.ink(0.4)}
                autoCorrect={false}
                spellCheck={false}
                autoComplete="off"
                importantForAutofill="no"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Kode Mata Kuliah</Text>
              <TextInput
                style={styles.modalInput}
                value={courseCode}
                onChangeText={setCourseCode}
                placeholder="Contoh: IF2105"
                placeholderTextColor={THEME.overlay.ink(0.4)}
                autoCapitalize="characters"
                autoCorrect={false}
                spellCheck={false}
                autoComplete="off"
                importantForAutofill="no"
              />
            </View>

            {/* SKS Selector */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Bobot SKS</Text>
              <View style={styles.sksRow}>
                {[1, 2, 3, 4, 6].map((credit) => (
                  <Pressable
                    key={credit}
                    onPress={() => setSelectedCredits(credit)}
                    style={[
                      styles.sksChip,
                      selectedCredits === credit && styles.sksChipActive,
                    ]}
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

            {/* Dosen & Ruang Row */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Dosen Pengampu</Text>
              <TextInput
                style={styles.modalInput}
                value={lecturer}
                onChangeText={setLecturer}
                placeholder="Contoh: Dr. Bambang, M.Kom."
                placeholderTextColor={THEME.overlay.ink(0.4)}
                autoCorrect={false}
                spellCheck={false}
                autoComplete="off"
                importantForAutofill="no"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Kelas / Ruang</Text>
              <TextInput
                style={styles.modalInput}
                value={className}
                onChangeText={setClassName}
                placeholder="Contoh: Kelas B · Lab 2"
                placeholderTextColor={THEME.overlay.ink(0.4)}
                autoCorrect={false}
                spellCheck={false}
                autoComplete="off"
                importantForAutofill="no"
              />
            </View>

            {/* Warna Tag MK */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Warna Label</Text>
              <View style={styles.colorRow}>
                {COURSE_COLORS.map((col) => {
                  const isSelected = selectedColor === col;
                  const bg = THEME.colors.course[col];
                  return (
                    <Pressable
                      key={col}
                      onPress={() => setSelectedColor(col)}
                      style={[
                        styles.colorCircle,
                        { backgroundColor: bg },
                        isSelected && styles.colorCircleSelected,
                      ]}
                      accessibilityLabel={`Warna ${col}`}
                    />
                  );
                })}
              </View>
            </View>

            {/* Tombol Simpan */}
            <View style={styles.saveButtonContainer}>
              <View style={styles.saveButtonShadow} />
              <Pressable
                style={({ pressed }) => [
                  styles.modalSaveButton,
                  !courseName.trim() && styles.modalSaveButtonDisabled,
                  pressed &&
                    courseName.trim() && {
                      transform: [{ translateX: 2 }, { translateY: 2 }],
                    },
                ]}
                onPress={handleSaveCourse}
                disabled={!courseName.trim()}
                accessibilityLabel="Simpan Mata Kuliah"
              >
                <Text
                  style={[
                    styles.modalSaveButtonText,
                    !courseName.trim() && styles.modalSaveButtonTextDisabled,
                  ]}
                >
                  Simpan Mata Kuliah
                </Text>
              </Pressable>
            </View>
          </Animated.View>
        </View>
      )}

      {/* Modal Pengaturan Alarm & Notifikasi */}
      <NotificationSettingsModal
        visible={isNotifModalOpen}
        onClose={() => setIsNotifModalOpen(false)}
      />
    </SafeAreaView>
  );
}
