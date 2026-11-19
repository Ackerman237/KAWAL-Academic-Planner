import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  BackHandler,
  Platform,
  Animated,
  Easing,
  DeviceEventEmitter,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import {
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
import { Input } from '../../components/ui/Input.tsx';
import {
  buildCoursesViewData,
  getCoursesFromDb,
  deleteCourseInDb,
  type EnrichedCourseItem,
} from '../../data/repositories/coursesRepo.ts';
import { getEventsFromDb } from '../../data/repositories/calendarRepo.ts';
import { getTasksFromDb } from '../../data/repositories/tasksRepo.ts';
import { getSemestersFromDb } from '../../data/repositories/semestersRepo.ts';
import { NotificationSettingsModal } from '../settings/NotificationSettingsModal.tsx';
import { AddCourseSheet } from './components/AddCourseSheet.tsx';
import { KawalSemesterModal } from './components/KawalSemesterModal.tsx';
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
  const [refreshKey, setRefreshKey] = useState(0);

  // Focus effect untuk sinkronisasi SQLite
  useFocusEffect(
    useCallback(() => {
      setRefreshKey((k) => k + 1);
    }, [])
  );

  // Semester terpilih & daftar semester dari SQLite
  const allSemesters = useMemo(() => getSemestersFromDb(), [refreshKey]);
  const activeSemester = useMemo(
    () => allSemesters.find((s) => s.isActive) ?? allSemesters[0],
    [allSemesters]
  );
  const [selectedSemesterId, setSelectedSemesterId] = useState<string | undefined>(undefined);
  const [isSemesterModalOpen, setIsSemesterModalOpen] = useState(false);

  const currentSemester = useMemo(() => {
    if (selectedSemesterId) {
      return allSemesters.find((s) => s.id === selectedSemesterId) ?? activeSemester;
    }
    return activeSemester;
  }, [allSemesters, selectedSemesterId, activeSemester]);

  const currentSemesterId = currentSemester?.id ?? 'sem-5';
<<<<<<< HEAD
=======

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
>>>>>>> dev

  // Hitung view data secara reaktif
  const viewData = useMemo(() => {
    return buildCoursesViewData({
      allCourses: getCoursesFromDb(currentSemesterId),
      allEvents: getEventsFromDb(),
      allTasks: getTasksFromDb(),
      semesterId: currentSemesterId,
    });
  }, [refreshKey, currentSemesterId]);

<<<<<<< HEAD
=======
  const displayedCourses = useMemo(() => {
    if (!searchQuery.trim()) return viewData.courses;
    const q = searchQuery.trim().toLowerCase();
    return viewData.courses.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.code && c.code.toLowerCase().includes(q)) ||
        (c.lecturer && c.lecturer.toLowerCase().includes(q)) ||
        (c.room && c.room.toLowerCase().includes(q))
    );
  }, [viewData.courses, searchQuery]);

>>>>>>> dev
  // Ref scroll-to-top on tab re-tap
  const coursesScrollRef = useRef<ScrollView>(null);
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('scrollToTop_courses', () => {
      coursesScrollRef.current?.scrollTo({ y: 0, animated: true });
    });
    return () => sub.remove();
  }, []);

  // Modal Tambah MK State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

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

  // Back button handling untuk selection mode Android
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;

      const onBackPress = () => {
        if (isSelectionMode) {
          exitSelectionMode();
          return true;
        }
        return false;
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [isSelectionMode])
  );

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
        ref={coursesScrollRef}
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
                    isSearchOpen && { backgroundColor: THEME.colors.primary },
                    pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                  ]}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Cari Mata Kuliah"
                  onPress={() => {
                    setIsSearchOpen((prev) => !prev);
                    if (isSearchOpen) setSearchQuery('');
                  }}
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
                  onPress={() => router.push('/settings')}
                  accessibilityRole="button"
                  accessibilityLabel="Buka Pengaturan"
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
              onPress={() => setIsSemesterModalOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Pilih Semester"
            >
              <Text style={styles.semesterButtonText}>
                {currentSemester?.name ?? 'Semester'}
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
                <Text style={styles.summaryDot}>•</Text> {viewData.totalCredits} SKS
              </Text>
            </View>
            <Pressable
              style={({ pressed }) => [
                styles.addCourseButton,
                pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              onPress={() => {
                if (!activeSemester) {
                  Alert.alert('Perhatian', 'Belum ada semester aktif.');
                  return;
                }
                setIsAddModalOpen(true);
              }}
              accessibilityRole="button"
              accessibilityLabel="Tambah Mata Kuliah Baru"
              accessibilityHint="Membuka formulir pembuatan mata kuliah baru"
            >
              <Plus size={14} color={THEME.colors.ink} strokeWidth={3} />
              <Text style={styles.addCourseButtonText}>Tambah MK</Text>
            </Pressable>
          </View>

          {isSearchOpen && (
            <View style={styles.searchBarContainer}>
              <Input
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Cari mata kuliah, kode, atau dosen..."
                leftIcon={<Search size={18} color={THEME.colors.ink} strokeWidth={2.5} />}
                onClear={() => setSearchQuery('')}
                autoFocus
                accessibilityLabel="Kotak pencarian mata kuliah"
              />
            </View>
          )}
        </View>

        {/* Course Cards Vertical Feed */}
        <View style={styles.courseList}>
          {displayedCourses.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconBox}>
                <Layers size={24} color={THEME.colors.ink} strokeWidth={2.5} />
              </View>
              <Text style={styles.emptyTitle}>
                {searchQuery.trim() ? 'Tidak Ada Mata Kuliah Ditemukan' : 'Belum Ada Mata Kuliah'}
              </Text>
              <Text style={styles.emptySubtitle}>
                {searchQuery.trim()
                  ? `Tidak ada mata kuliah yang cocok dengan "${searchQuery.trim()}".`
                  : 'Tambahkan mata kuliah untuk semester ini.'}
              </Text>
              {!searchQuery.trim() && (
                <Pressable
                  style={({ pressed }) => [
                    styles.emptyAddButton,
                    pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                  ]}
                  onPress={() => {
                    if (!activeSemester) {
                      Alert.alert('Perhatian', 'Belum ada semester aktif.');
                      return;
                    }
                    setIsAddModalOpen(true);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Tambah Mata Kuliah"
                >
                  <Plus size={16} color={THEME.colors.ink} strokeWidth={3} />
                  <Text style={styles.emptyAddButtonText}>+ Tambah Mata Kuliah</Text>
                </Pressable>
              )}
            </View>
          ) : (
            displayedCourses.map((c) => renderCourseCard(c))
          )}
        </View>
      </ScrollView>

      {/* Sheet Modal Tambah Mata Kuliah Baru */}
      {isAddModalOpen && activeSemester && (
        <AddCourseSheet
          semester={activeSemester}
          sortOrder={(viewData.courses.length + 1) * 10}
          onClose={() => setIsAddModalOpen(false)}
          onSaved={() => setRefreshKey((k) => k + 1)}
        />
      )}

      {/* Modal Pengaturan Alarm & Notifikasi */}
      <NotificationSettingsModal
        visible={isNotifModalOpen}
        onClose={() => setIsNotifModalOpen(false)}
      />

      {/* Modal Pemilih Semester */}
      <KawalSemesterModal
        visible={isSemesterModalOpen}
        selectedSemesterId={currentSemesterId}
        onSelectSemester={(newSemId) => {
          setSelectedSemesterId(newSemId);
          setRefreshKey((k) => k + 1);
        }}
        onClose={() => setIsSemesterModalOpen(false)}
      />
    </SafeAreaView>
  );
}
