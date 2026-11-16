import React, { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  BackHandler,
  Platform,
  Modal,
  Keyboard,
  Animated,
  TouchableWithoutFeedback,
  TextInput,
  Easing,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import {
  Search,
  Settings,
  Bell,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  MapPin,
  Calendar as CalendarIcon,
  Check,
  Clock,
  BookOpen,
  X,
  Plus,
  Minus,
  Timer,
  GraduationCap,
} from 'lucide-react-native';
import { THEME } from '../../theme/tokens.ts';
import { Card, PressableCard } from '../../components/ui/Card.tsx';
import { Badge } from '../../components/ui/Badge.tsx';
import { Checkbox } from '../../components/ui/Checkbox.tsx';
import { Input } from '../../components/ui/Input.tsx';
import {
  toggleTaskDoneInDb,
  updateTaskDueAtInDb,
  updateTaskNotesInDb,
} from '../../data/repositories/tasksRepo.ts';
import { searchAcademicEntities } from '../../data/repositories/searchRepo.ts';
import {
  buildHomeViewData,
  formatHomeDateHeader,
  formatWeekDayLabel,
  formatWeekRange,
  type HomeOccurrence,
  type HomeTaskItem,
} from '../../data/repositories/homeRepo.ts';
import {
  formatMinutesToTime,
  getEventsFromDb,
  getExceptionsFromDb,
} from '../../data/repositories/calendarRepo.ts';
import { getCoursesFromDb } from '../../data/repositories/coursesRepo.ts';
import { getTasksFromDb, formatTaskDueDate } from '../../data/repositories/tasksRepo.ts';
import { getSemestersFromDb } from '../../data/repositories/semestersRepo.ts';
import { localTodayStr, isoWeekday } from '../../domain/time.ts';
import { styles } from './home.styles.ts';
import { UndoSnackbar } from './components/UndoSnackbar.tsx';
import { CustomToast } from './components/CustomToast.tsx';
import { calculateCountdown } from './homeUtils.ts';
import { NotificationSettingsModal } from '../settings/NotificationSettingsModal.tsx';

const WEEKDAY_NAMES_SHORT = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export default function HomeScreen() {
  const router = useRouter();
  const lastBackPressRef = useRef<number>(0);
  const todayStr = useMemo(() => localTodayStr(Date.now()), []);

  // Animasi Transisi Halus Header saat Scroll
  const scrollY = useRef(new Animated.Value(0)).current;

  // State Kalender & Seleksi Hari
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [isCalendarExpanded, setIsCalendarExpanded] = useState<boolean>(false);
  const calendarExpandAnim = useRef(new Animated.Value(0)).current;

  const toggleCalendarExpanded = useCallback(() => {
    const next = !isCalendarExpanded;
    setIsCalendarExpanded(next);
    Animated.timing(calendarExpandAnim, {
      toValue: next ? 1 : 0,
      duration: 250,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [isCalendarExpanded, calendarExpandAnim]);

  // Interpolasi Animasi Transisi Kalender Presisi (Tanpa Re-render Lag)
  const animatedCalendarHeight = calendarExpandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [58, 248],
  });

  const chevronRotate = calendarExpandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  const stripOpacity = calendarExpandAnim.interpolate({
    inputRange: [0, 0.35, 1],
    outputRange: [1, 0, 0],
  });

  const stripTranslateY = calendarExpandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -8],
  });

  const monthOpacity = calendarExpandAnim.interpolate({
    inputRange: [0, 0.45, 1],
    outputRange: [0, 0, 1],
  });

  const monthTranslateY = calendarExpandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [10, 0],
  });

  const monthScale = calendarExpandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.97, 1],
  });

  const weekRangeOpacity = calendarExpandAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1, 0, 0],
  });

  // State Task Detail Modal
  const [selectedTask, setSelectedTask] = useState<HomeTaskItem | null>(null);
  const [modalFeedbackMessage, setModalFeedbackMessage] = useState<string | null>(null);
  const [isEditingNotes, setIsEditingNotes] = useState<boolean>(false);
  const [editedNotes, setEditedNotes] = useState<string>('');

  // State & Animasi Transisi Halus Search Bar
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchAnim = useRef(new Animated.Value(0)).current;
  const [isNotifModalOpen, setIsNotifModalOpen] = useState(false);

  // State Custom Toast Neo-Brutalist
  const [toastInfo, setToastInfo] = useState<{
    visible: boolean;
    message: string;
    variant?: 'primary' | 'mint' | 'coral' | 'surface';
  }>({
    visible: false,
    message: '',
    variant: 'primary',
  });

  const showCustomToast = (
    message: string,
    variant: 'primary' | 'mint' | 'coral' | 'surface' = 'primary'
  ) => {
    setToastInfo({ visible: true, message, variant });
  };

  // State Timer Hitungan Mundur Real-time
  const [nowTime, setNowTime] = useState<number>(Date.now());

  // State Batching Multi-Centang Tugas & Undo
  const [optimisticallyHiddenIds, setOptimisticallyHiddenIds] = useState<string[]>([]);
  const [pendingBatch, setPendingBatch] = useState<HomeTaskItem[]>([]);
  const [undoSnackbarVisible, setUndoSnackbarVisible] = useState<boolean>(false);
  const pendingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const pendingBatchRef = useRef<HomeTaskItem[]>([]);

  const [refreshKey, setRefreshKey] = useState<number>(0);

  // Interval real-time countdown setiap 1 detik
  useEffect(() => {
    const timer = setInterval(() => {
      setNowTime(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Animasi Halus Buka / Tutup Kolom Pencarian
  const openSearch = () => {
    setIsSearchOpen(true);
    Animated.spring(searchAnim, {
      toValue: 1,
      friction: 8,
      tension: 70,
      useNativeDriver: true,
    }).start();
  };

  const closeSearch = () => {
    Keyboard.dismiss();
    Animated.timing(searchAnim, {
      toValue: 0,
      duration: 180,
      useNativeDriver: true,
    }).start(() => {
      setIsSearchOpen(false);
      setSearchQuery('');
    });
  };

  // Sinkronisasi ref untuk pending batch
  useEffect(() => {
    pendingBatchRef.current = pendingBatch;
  }, [pendingBatch]);

  // Flush seluruh tugas yang ada di batch pending ke database
  const flushPendingBatch = useCallback(() => {
    if (pendingTimerRef.current) {
      clearTimeout(pendingTimerRef.current);
      pendingTimerRef.current = null;
    }
    const currentTasks = pendingBatchRef.current;
    if (currentTasks.length > 0) {
      for (const t of currentTasks) {
        toggleTaskDoneInDb(t.id, true);
      }
      setPendingBatch([]);
      setOptimisticallyHiddenIds([]);
      setUndoSnackbarVisible(false);
      setRefreshKey((k) => k + 1);
    }
  }, []);

  // Re-query database & penanganan double-tap back untuk keluar aplikasi
  useFocusEffect(
    useCallback(() => {
      setRefreshKey((k) => k + 1);

      if (Platform.OS !== 'android') return;

      const onBackPress = () => {
        const now = Date.now();
        if (now - lastBackPressRef.current < 2000) {
          flushPendingBatch();
          BackHandler.exitApp();
          return true;
        }
        lastBackPressRef.current = now;
        showCustomToast('Tekan sekali lagi untuk keluar', 'surface');
        return true;
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => {
        subscription.remove();
        flushPendingBatch();
      };
    }, [flushPendingBatch])
  );

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return searchAcademicEntities(searchQuery);
  }, [searchQuery]);

  // Data beranda reaktif dari repository
  const viewData = useMemo(() => {
    const now = Date.now();
    const nowDate = new Date(now);
    const activeSemester = getSemestersFromDb().find((s) => s.isActive);
    return buildHomeViewData({
      allCourses: getCoursesFromDb(),
      allEvents: getEventsFromDb(),
      allExceptions: getExceptionsFromDb(),
      allTasks: getTasksFromDb(),
      semesterId: activeSemester?.id ?? 'sem-5',
      todayStr,
      selectedDateStr: selectedDate,
      nowTime: now,
      currentMinutesInDay: nowDate.getHours() * 60 + nowDate.getMinutes(),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey, selectedDate, todayStr]);

  const {
    selectedDateOccurrences,
    overdueTasks,
    nearestTasks,
    weekDots,
    monthDots,
    monthDays,
    currentMonthName,
  } = viewData;

  const semester = getSemestersFromDb().find((s) => s.isActive);

  // Filter tasks yang sedang disembunyikan optimistik selama masa tunggu Undo
  const visibleOverdueTasks = useMemo(() => {
    return overdueTasks.filter((t) => !optimisticallyHiddenIds.includes(t.id));
  }, [overdueTasks, optimisticallyHiddenIds]);

  const visibleNearestTasks = useMemo(() => {
    return nearestTasks.filter((t) => !optimisticallyHiddenIds.includes(t.id));
  }, [nearestTasks, optimisticallyHiddenIds]);

  // Eksekusi commit database saat waktu Undo habis (4 detik)
  const handleCommitPendingBatch = useCallback(() => {
    flushPendingBatch();
  }, [flushPendingBatch]);

  // Trigger penyelesaian tugas dengan Batching Multi-Centang
  const handleTriggerTaskDone = (task: HomeTaskItem) => {
    // Jika modal detail sedang membuka tugas ini, tutup modal
    if (selectedTask?.id === task.id) {
      setSelectedTask(null);
    }

    // Tambahkan tugas ke batch dan sembunyikan secara instan
    setOptimisticallyHiddenIds((prev) => (prev.includes(task.id) ? prev : [...prev, task.id]));
    setPendingBatch((prev) => {
      const exists = prev.some((item) => item.id === task.id);
      return exists ? prev : [...prev, task];
    });

    setUndoSnackbarVisible(true);

    // Reset timer 4000ms untuk batch
    if (pendingTimerRef.current) {
      clearTimeout(pendingTimerRef.current);
    }
    pendingTimerRef.current = setTimeout(() => {
      handleCommitPendingBatch();
    }, 4000);
  };

  // Batalkan seluruh penyelesaian tugas dalam batch (Undo Multi-Tugas)
  const handleUndoTask = () => {
    if (pendingTimerRef.current) {
      clearTimeout(pendingTimerRef.current);
      pendingTimerRef.current = null;
    }
    const count = pendingBatch.length;
    setPendingBatch([]);
    setOptimisticallyHiddenIds([]);
    setUndoSnackbarVisible(false);
    showCustomToast(
      count > 1 ? `${count} tugas berhasil dipulihkan` : 'Penyelesaian tugas dibatalkan',
      'mint'
    );
  };

  // Stepper Penyesuaian Tenggat Fleksibel: +1 Hari atau -1 Hari (Kartu Tetap Terbuka!)
  const handleAdjustTaskDue = (task: HomeTaskItem, deltaDays: number) => {
    const newDue = task.dueAt + deltaDays * 86_400_000;
    updateTaskDueAtInDb(task.id, newDue);

    // Update state selectedTask secara langsung agar UI dan countdown di dalam modal ter-update seketika
    setSelectedTask((prev) => (prev ? { ...prev, dueAt: newDue } : null));
    setRefreshKey((k) => k + 1);

    // Tampilkan notifikasi feedback langsung di dalam kartu modal (bukan di bawah aplikasi)
    setModalFeedbackMessage(
      deltaDays > 0 ? 'Tenggat diperpanjang +1 Hari' : 'Tenggat dimajukan -1 Hari'
    );
    setTimeout(() => {
      setModalFeedbackMessage(null);
    }, 2200);
  };

  // Simpan Catatan Tugas yang Diedit Langsung di Modal
  const handleSaveNotes = () => {
    if (!selectedTask) return;
    updateTaskNotesInDb(selectedTask.id, editedNotes);
    setSelectedTask((prev) => (prev ? { ...prev, notes: editedNotes } : null));
    setIsEditingNotes(false);
    setRefreshKey((k) => k + 1);
    setModalFeedbackMessage('Catatan diperbarui');
    setTimeout(() => {
      setModalFeedbackMessage(null);
    }, 2200);
  };

  // Label dinamis jadwal: "Hari ini" atau tanggal yang dipilih
  const isViewingToday = selectedDate === todayStr;
  const scheduleTitle = isViewingToday
    ? 'Hari ini'
    : `Jadwal (${formatWeekDayLabel(selectedDate)}, ${Number(selectedDate.slice(8, 10))})`;

  // Interpolasi Animasi Header Lembut (0 -> 35px)
  const headerBorderOpacity = scrollY.interpolate({
    inputRange: [0, 35],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const headerPaddingVertical = scrollY.interpolate({
    inputRange: [0, 35],
    outputRange: [14, 9],
    extrapolate: 'clamp',
  });

  const headerDateScale = scrollY.interpolate({
    inputRange: [0, 35],
    outputRange: [1, 0.88],
    extrapolate: 'clamp',
  });

  // Pesan Undo Snackbar adaptif untuk multi-centang
  const undoMessage =
    pendingBatch.length > 1
      ? `${pendingBatch.length} tugas diselesaikan`
      : pendingBatch[0]
        ? `Tugas "${pendingBatch[0].title}" selesai`
        : 'Tugas diselesaikan';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      {/* Custom Toast Notifikasi Neo-Brutalist */}
      <CustomToast
        visible={toastInfo.visible}
        message={toastInfo.message}
        variant={toastInfo.variant}
        onDismiss={() => setToastInfo((prev) => ({ ...prev, visible: false }))}
      />

      {/* 1. Header Dinamis Halus (Interpolasi Mulus Range 0-35px) */}
      <Animated.View
        style={[
          styles.headerBase,
          {
            paddingVertical: headerPaddingVertical,
            borderBottomWidth: THEME.shapes.border.width,
            borderBottomColor: headerBorderOpacity.interpolate({
              inputRange: [0, 1],
              outputRange: ['transparent', THEME.colors.ink],
            }),
          },
        ]}
      >
        <View style={styles.compactHeaderLeft}>
          <Animated.Text
            numberOfLines={1}
            ellipsizeMode="tail"
            style={[
              styles.headerDateTop,
              {
                transform: [{ scale: headerDateScale }],
                transformOrigin: 'left center',
              },
            ]}
          >
            {formatHomeDateHeader(Date.now())}
          </Animated.Text>
          <View style={styles.semesterChip}>
            <GraduationCap size={13} color={THEME.colors.ink} strokeWidth={2.5} />
            <Text style={styles.semesterChipText}>
              {semester?.name ? semester.name.toUpperCase() : 'SEMESTER 5'}
            </Text>
          </View>
        </View>

        <View style={styles.headerActionButtons}>
          <Pressable
            style={[
              styles.compactIconButton,
              isSearchOpen && { backgroundColor: THEME.colors.primary },
            ]}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Cari jadwal atau tugas"
            onPress={() => {
              if (isSearchOpen) {
                closeSearch();
              } else {
                openSearch();
              }
            }}
          >
            <Search size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>
          <Pressable
            style={styles.compactIconButton}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Pengaturan Notifikasi & Alarm"
            onPress={() => setIsNotifModalOpen(true)}
          >
            <Bell size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>
          <Pressable
            style={styles.compactIconButton}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Buka Pengaturan"
            onPress={() => router.push('/settings')}
          >
            <Settings size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>
        </View>
      </Animated.View>

      {/* Transisi Halus Kolom Pencarian (Slide Down & Fade In) */}
      {isSearchOpen && (
        <>
          {/* Dim Backdrop tipis di bawah search bar: Ketuk di mana saja di luar untuk menutup */}
          <TouchableWithoutFeedback onPress={closeSearch}>
            <Animated.View
              style={[
                styles.searchBackdrop,
                {
                  opacity: searchAnim,
                },
              ]}
            />
          </TouchableWithoutFeedback>

          <Animated.View
            style={[
              styles.searchWrapper,
              {
                opacity: searchAnim,
                transform: [
                  {
                    translateY: searchAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-12, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <Input
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Cari tugas, dosen, mata kuliah, atau ruangan..."
              leftIcon={<Search size={18} color={THEME.colors.ink} strokeWidth={2.5} />}
              onClear={() => setSearchQuery('')}
              autoFocus
              autoCorrect={false}
              spellCheck={false}
              autoComplete="off"
              importantForAutofill="no"
              accessibilityLabel="Kotak pencarian akademik"
            />

            {searchQuery.trim().length > 0 && (
              <View style={styles.searchResultsCard}>
                {searchResults.length === 0 ? (
                  <Text style={styles.emptySearchText}>
                    Tidak ditemukan hasil untuk "{searchQuery}"
                  </Text>
                ) : (
                  searchResults.map((item) => (
                    <Pressable
                      key={`${item.type}-${item.id}`}
                      style={styles.searchResultItem}
                      onPress={() => {
                        closeSearch();
                        if (item.type === 'task') {
                          router.push('/(tabs)/tasks');
                        } else if (item.type === 'course') {
                          router.push({
                            pathname: '/course/[id]',
                            params: { id: item.id },
                          });
                        } else if (item.type === 'event') {
                          router.push('/(tabs)/calendar');
                        }
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`${item.type}: ${item.title}`}
                    >
                      <View style={styles.searchResultLeft}>
                        <Text style={styles.searchResultTitle} numberOfLines={1}>
                          {item.title}
                        </Text>
                        {item.subtitle && (
                          <Text style={styles.searchResultSubtitle} numberOfLines={1}>
                            {item.subtitle}
                          </Text>
                        )}
                      </View>
                      <Badge
                        label={
                          item.type === 'task'
                            ? 'TUGAS'
                            : item.type === 'course'
                              ? 'MATKUL'
                              : 'JADWAL'
                        }
                        variant={
                          item.type === 'task'
                            ? 'mint'
                            : item.type === 'course'
                              ? 'periwinkle'
                              : 'peach'
                        }
                        size="sm"
                      />
                    </Pressable>
                  ))
                )}
              </View>
            )}
          </Animated.View>
        </>
      )}

      {/* Konten Scroll Beranda */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        overScrollMode="never"
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
          useNativeDriver: false,
        })}
        onScrollBeginDrag={() => {
          if (isSearchOpen && !searchQuery.trim()) {
            closeSearch();
          } else {
            Keyboard.dismiss();
          }
        }}
      >
        {/* 2. Overdue Banner (Tugas Terlambat) */}
        {visibleOverdueTasks.length > 0 && (
          <Card backgroundColor={THEME.colors.coral} style={styles.overdueCard}>
            <Pressable
              style={styles.overdueContent}
              accessibilityRole="button"
              accessibilityLabel={`${visibleOverdueTasks.length} tugas terlambat, tekan untuk melihat rincian`}
              onPress={() => router.push('/(tabs)/tasks')}
            >
              <View style={styles.overdueLeft}>
                <AlertTriangle size={20} color={THEME.colors.ink} strokeWidth={2.5} />
                <Text style={styles.overdueText}>
                  {visibleOverdueTasks.length} tugas terlambat
                </Text>
              </View>
              <ChevronDown size={20} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
          </Card>
        )}

        {/* 3. Section Kalender Interaktif (Mingguan & Bulanan Expand) */}
        <View style={styles.section}>
          <Card style={styles.weekCard}>
            <View style={styles.weekHeader}>
              <View style={styles.weekHeaderLeft}>
                <CalendarIcon size={18} color={THEME.colors.ink} strokeWidth={2.5} />
                <View style={{ position: 'relative', justifyContent: 'center' }}>
                  <Animated.Text
                    style={[
                      styles.weekTitle,
                      {
                        opacity: calendarExpandAnim.interpolate({
                          inputRange: [0, 0.4, 1],
                          outputRange: [1, 0, 0],
                        }),
                      },
                    ]}
                  >
                    Minggu ini
                  </Animated.Text>
                  <Animated.Text
                    style={[
                      styles.weekTitle,
                      {
                        position: 'absolute',
                        left: 0,
                        opacity: calendarExpandAnim.interpolate({
                          inputRange: [0, 0.6, 1],
                          outputRange: [0, 0, 1],
                        }),
                      },
                    ]}
                  >
                    {currentMonthName}
                  </Animated.Text>
                </View>
              </View>
              <View style={styles.weekHeaderRight}>
                <Pressable
                  style={styles.expandBtn}
                  onPress={toggleCalendarExpanded}
                  accessibilityRole="button"
                  accessibilityLabel="Perluas atau ciutkan kalender"
                >
                  <Text style={styles.expandBtnText}>
                    {isCalendarExpanded ? '7 Hari' : 'Bulan'}
                  </Text>
                  <Animated.View style={{ transform: [{ rotate: chevronRotate }] }}>
                    <ChevronDown size={14} color={THEME.colors.ink} strokeWidth={2.5} />
                  </Animated.View>
                </Pressable>
                <Animated.View style={{ opacity: weekRangeOpacity }}>
                  <Text style={styles.weekRange}>
                    {formatWeekRange(
                      Object.keys(weekDots)[0] ?? todayStr,
                      Object.keys(weekDots).at(-1) ?? todayStr
                    )}
                  </Text>
                </Animated.View>
              </View>
            </View>

            {/* Kontainer Kalender Beranimasi Mulus (Accordion Expand, Fade & Unroll) */}
            <Animated.View
              style={{
                height: animatedCalendarHeight,
                overflow: 'hidden',
                position: 'relative',
              }}
            >
              {/* Mode Strip 7 Hari */}
              <Animated.View
                pointerEvents={isCalendarExpanded ? 'none' : 'auto'}
                style={[
                  styles.daysRow,
                  {
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    opacity: stripOpacity,
                    transform: [{ translateY: stripTranslateY }],
                  },
                ]}
              >
                {Object.keys(weekDots)
                  .sort()
                  .map((date) => {
                    const isSelected = date === selectedDate;
                    const isToday = date === todayStr;
                    const isSunday = isoWeekday(date) === 7;
                    return (
                      <Pressable
                        key={date}
                        onPress={() => setSelectedDate(date)}
                        style={[
                          styles.dayCol,
                          isSelected && styles.dayColSelected,
                          isToday && !isSelected && styles.dayColActive,
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel={`Pilih tanggal ${date}`}
                      >
                        <Text
                          style={[
                            styles.dayLabel,
                            isSunday && !isSelected && styles.dayLabelSunday,
                          ]}
                          selectable={false}
                        >
                          {formatWeekDayLabel(date)}
                        </Text>
                        <Text
                          style={[
                            styles.dayNum,
                            isSunday && !isSelected && styles.dayNumSunday,
                          ]}
                          selectable={false}
                        >
                          {Number(date.slice(8, 10))}
                        </Text>
                        <View style={styles.dotsContainer}>
                          {Array.from({ length: Math.min(weekDots[date] ?? 0, 3) }).map((_, dIdx) => (
                            <View key={dIdx} style={styles.dot} />
                          ))}
                        </View>
                      </Pressable>
                    );
                  })}
              </Animated.View>

              {/* Mode Grid Bulanan */}
              <Animated.View
                pointerEvents={isCalendarExpanded ? 'auto' : 'none'}
                style={[
                  styles.monthGridContainer,
                  {
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    opacity: monthOpacity,
                    transform: [
                      { translateY: monthTranslateY },
                      { scale: monthScale },
                    ],
                  },
                ]}
              >
                <View style={styles.monthWeekdayRow}>
                  {WEEKDAY_NAMES_SHORT.map((wd) => (
                    <Text
                      key={wd}
                      style={[
                        styles.monthWeekdayHeader,
                        wd === 'Min' && { color: THEME.colors.coral },
                      ]}
                      selectable={false}
                    >
                      {wd}
                    </Text>
                  ))}
                </View>
                <View style={styles.monthDaysGrid}>
                  {Array.from({
                    length: (isoWeekday(monthDays[0] ?? todayStr) - 1 + 7) % 7,
                  }).map((_, i) => (
                    <View key={`empty-${i}`} style={styles.monthCell} />
                  ))}

                  {monthDays.map((date) => {
                    const isSelected = date === selectedDate;
                    const isToday = date === todayStr;
                    const isSunday = isoWeekday(date) === 7;
                    const dotCount = monthDots[date] ?? 0;
                    return (
                      <Pressable
                        key={date}
                        onPress={() => setSelectedDate(date)}
                        style={[
                          styles.monthCell,
                          isSelected && styles.monthCellSelected,
                          isToday && !isSelected && styles.monthCellToday,
                        ]}
                      >
                        <Text
                          style={[
                            styles.monthCellText,
                            isSelected && styles.monthCellTextSelected,
                            isSunday && !isSelected && styles.monthCellTextSunday,
                          ]}
                          selectable={false}
                        >
                          {Number(date.slice(8, 10))}
                        </Text>
                        {dotCount > 0 && <View style={styles.monthCellDot} />}
                      </Pressable>
                    );
                  })}
                </View>
              </Animated.View>
            </Animated.View>

            {/* Footer Kalender */}
            <View style={styles.calendarFooter}>
              {!isViewingToday ? (
                <Pressable
                  style={styles.resetDateBtn}
                  onPress={() => setSelectedDate(todayStr)}
                  accessibilityRole="button"
                  accessibilityLabel="Kembali ke hari ini"
                >
                  <Text style={styles.resetDateText}>Kembali ke Hari Ini</Text>
                </Pressable>
              ) : (
                <Text style={{ fontSize: 11, color: THEME.colors.ink, opacity: 0.6 }}>
                  Menampilkan hari ini
                </Text>
              )}
              <Pressable
                onPress={() => router.push('/(tabs)/calendar')}
                accessibilityRole="button"
                accessibilityLabel="Lihat kalender lengkap"
              >
                <Text style={styles.calendarFooterLink}>Kalender Lengkap →</Text>
              </Pressable>
            </View>
          </Card>
        </View>

        {/* 4. Section: Jadwal Perkuliahan Hari Ini / Tanggal Terpilih */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{scheduleTitle}</Text>
            {selectedDateOccurrences.length > 0 && (
              <Badge
                label={`${selectedDateOccurrences.length} Kegiatan`}
                variant="white"
                size="sm"
              />
            )}
          </View>

          <View style={styles.timelineList}>
            {selectedDateOccurrences.length === 0 ? (
              <View style={styles.emptyStateBox}>
                <BookOpen size={24} color={THEME.colors.ink} strokeWidth={2} />
                <Text style={styles.emptyStateTitle}>Tidak ada jadwal perkuliahan</Text>
                <Text style={styles.emptyStateSubtitle}>
                  {isViewingToday
                    ? 'Hari ini bebas kelas. Waktu yang tepat untuk menuntaskan tugas!'
                    : 'Tidak ada agenda terjadwal pada tanggal ini.'}
                </Text>
              </View>
            ) : (
              selectedDateOccurrences.map((occ: HomeOccurrence) => (
                <View
                  key={`${occ.eventId}-${occ.date}-${occ.startMin}`}
                  style={styles.timelineRow}
                >
                  <View style={styles.timeColumn}>
                    <Text style={styles.timeStart}>{formatMinutesToTime(occ.startMin)}</Text>
                    <Text style={styles.timeEnd}>{formatMinutesToTime(occ.endMin)}</Text>
                  </View>
                  <View style={styles.cardColumn}>
                    <PressableCard
                      style={styles.classCard}
                      onPress={() => {
                        if (occ.courseId) {
                          router.push({
                            pathname: '/course/[id]',
                            params: { id: occ.courseId },
                          });
                        }
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`Kelas ${occ.title}`}
                    >
                      <View style={styles.chipsRow}>
                        {occ.courseName && (
                          <View style={{ flexShrink: 1, marginRight: 4 }}>
                            <Badge
                              label={occ.courseName}
                              variant={(occ.courseColorKey ?? 'periwinkle') as 'periwinkle'}
                              size="sm"
                            />
                          </View>
                        )}
                        {occ.isOngoing && (
                          <View style={styles.liveBadge}>
                            <View style={styles.liveDot} />
                            <Text style={styles.liveBadgeText}>LIVE</Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.classTitle}>{occ.title}</Text>
                      {occ.room && (
                        <View style={styles.locationRow}>
                          <MapPin size={14} color={THEME.colors.ink} strokeWidth={2} />
                          <Text style={styles.locationText}>{occ.room}</Text>
                        </View>
                      )}
                    </PressableCard>
                  </View>
                </View>
              ))
            )}
          </View>
        </View>

        {/* 5. Section: Tenggat Terdekat (Konsistensi Desain & Shortcut Semua Tugas) */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle} selectable={false}>
                Tenggat terdekat
              </Text>
              <Text style={styles.sectionSubtitle} selectable={false}>
                Ketuk kartu untuk opsi & detail
              </Text>
            </View>
            <Pressable
              onPress={() => router.push('/(tabs)/tasks')}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Buka seluruh daftar tugas"
            >
              <Text style={styles.sectionLink}>Semua Tugas →</Text>
            </Pressable>
          </View>

          <View style={styles.tasksList}>
            {visibleNearestTasks.length === 0 ? (
              <View style={styles.emptyStateBox}>
                <Check size={24} color={THEME.colors.ink} strokeWidth={2.5} />
                <Text style={styles.emptyStateTitle}>Semua tugas selesai!</Text>
                <Text style={styles.emptyStateSubtitle}>
                  Tidak ada tenggat aktif. Pertahankan studimu tetap prima!
                </Text>
              </View>
            ) : (
              visibleNearestTasks.map((task: HomeTaskItem) => {
                const countdown = calculateCountdown(task.dueAt, nowTime);
                return (
                  <PressableCard
                    key={task.id}
                    style={styles.taskCard}
                    onPress={() => setSelectedTask(task)}
                    accessibilityRole="button"
                    accessibilityLabel={`Tugas ${task.title}, ketuk untuk melihat detail`}
                  >
                    <View style={styles.taskRow}>
                      <Checkbox
                        checked={task.status === 'DONE'}
                        onToggle={() => handleTriggerTaskDone(task)}
                      />
                      <View style={styles.taskDetails}>
                        {/* PENANDA DI ATAS: Konsisten dengan Kartu Jadwal Kuliah! */}
                        <View style={styles.taskMetaRow}>
                          {task.courseName && (
                            <Badge
                              label={task.courseName}
                              variant={(task.courseColorKey ?? 'periwinkle') as 'periwinkle'}
                              size="sm"
                            />
                          )}
                          <View
                            style={[
                              styles.taskCountdownTag,
                              {
                                backgroundColor:
                                  countdown.colorKey === 'coral'
                                    ? THEME.colors.coral
                                    : countdown.colorKey === 'yellow'
                                      ? THEME.colors.primary
                                      : THEME.colors.surface,
                              },
                            ]}
                          >
                            <Timer size={11} color={THEME.colors.ink} strokeWidth={2.5} />
                            <Text style={styles.taskCountdownTagText}>{countdown.text}</Text>
                          </View>
                        </View>
                        {/* JUDUL TUGAS DI BAWAH PENANDA */}
                        <Text style={styles.taskTitle}>{task.title}</Text>
                      </View>
                    </View>
                  </PressableCard>
                );
              })
            )}
          </View>
        </View>
      </ScrollView>

      {/* 6. Task Detail Modal (Popup Kartu Besar dengan Stepper +/-, Countdown, & Backdrop Dismiss) */}
      <Modal
        visible={selectedTask !== null}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setSelectedTask(null);
          setIsEditingNotes(false);
        }}
      >
        {/* Ketuk di luar kartu (backdrop) langsung menutup modal! */}
        <TouchableWithoutFeedback
          onPress={() => {
            setSelectedTask(null);
            setIsEditingNotes(false);
          }}
        >
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
              <View style={styles.modalContent}>
                {selectedTask && (() => {
                  const countdown = calculateCountdown(selectedTask.dueAt, nowTime);
                  return (
                    <>
                      {/* Header Modal: Tipe & Prioritas & Tombol Tutup */}
                      <View style={styles.modalHeader}>
                        <View style={styles.modalHeaderBadges}>
                          <Badge
                            label={selectedTask.type}
                            variant={
                              selectedTask.type === 'ASSIGNMENT'
                                ? 'mint'
                                : selectedTask.type === 'REPORT'
                                  ? 'yellow'
                                  : selectedTask.type === 'QUIZ'
                                    ? 'coral'
                                    : 'periwinkle'
                            }
                            size="sm"
                          />
                          {selectedTask.priority === 2 && (
                            <Badge label="PRIORITAS TINGGI" variant="coral" size="sm" />
                          )}
                        </View>
                        <Pressable
                          style={styles.modalCloseBtn}
                          onPress={() => {
                            setSelectedTask(null);
                            setIsEditingNotes(false);
                          }}
                          hitSlop={8}
                          accessibilityRole="button"
                          accessibilityLabel="Tutup dialog"
                        >
                          <X size={18} color={THEME.colors.ink} strokeWidth={2.5} />
                        </Pressable>
                      </View>

                      {/* Judul Tugas */}
                      <Text style={styles.modalTitle}>{selectedTask.title}</Text>

                      {/* Notifikasi Feedback Perubahan Tenggat Langsung di Dalam Kartu */}
                      {modalFeedbackMessage && (
                        <View style={styles.modalFeedbackPill}>
                          <Check size={12} color={THEME.colors.ink} strokeWidth={3} />
                          <Text style={styles.modalFeedbackText}>{modalFeedbackMessage}</Text>
                        </View>
                      )}

                      {/* Live Countdown Box Adaptif */}
                      <View
                        style={[
                          styles.modalCountdownBox,
                          {
                            backgroundColor:
                              countdown.colorKey === 'coral'
                                ? THEME.colors.coral
                                : countdown.colorKey === 'yellow'
                                  ? THEME.colors.primary
                                  : THEME.colors.mint,
                          },
                        ]}
                      >
                        <View style={styles.modalCountdownLeft}>
                          <Timer size={18} color={THEME.colors.ink} strokeWidth={2.5} />
                          <Text style={styles.modalCountdownText}>{countdown.text}</Text>
                        </View>
                        <Badge label={countdown.badgeLabel} variant="white" size="sm" />
                      </View>

                      {/* Meta Tugas: Mata Kuliah & Tanggal Formal */}
                      <View style={styles.modalMetaRow}>
                        {selectedTask.courseName && (
                          <Badge
                            label={selectedTask.courseName}
                            variant={(selectedTask.courseColorKey ?? 'periwinkle') as 'periwinkle'}
                            size="sm"
                          />
                        )}
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <Clock size={14} color={THEME.colors.ink} strokeWidth={2} />
                          <Text style={styles.taskDueText}>
                            {formatTaskDueDate(selectedTask.dueAt, selectedTask.dueHasTime)}
                          </Text>
                        </View>
                      </View>

                      {/* Catatan / Notes dengan Fitur Edit Langsung */}
                      <View style={styles.modalNotesBox}>
                        <View style={styles.modalNotesHeader}>
                          <Text style={styles.modalNotesLabel} selectable={false}>
                            Catatan
                          </Text>
                          {!isEditingNotes && (
                            <Pressable
                              style={styles.modalNotesEditBtn}
                              onPress={() => {
                                setEditedNotes(selectedTask.notes ?? '');
                                setIsEditingNotes(true);
                              }}
                              hitSlop={6}
                              accessibilityRole="button"
                              accessibilityLabel="Ubah catatan tugas"
                            >
                              <Text style={styles.modalNotesEditText}>Ubah</Text>
                            </Pressable>
                          )}
                        </View>

                        {isEditingNotes ? (
                          <View>
                            <TextInput
                              style={styles.modalNotesInput}
                              value={editedNotes}
                              onChangeText={setEditedNotes}
                              placeholder="Tulis catatan tugas..."
                              placeholderTextColor="rgba(23, 23, 23, 0.4)"
                              multiline
                              autoFocus
                              autoComplete="off"
                              importantForAutofill="no"
                              textContentType="none"
                            />
                            <View style={styles.modalNotesActionRow}>
                              <Pressable
                                style={styles.modalNotesCancelBtn}
                                onPress={() => setIsEditingNotes(false)}
                                accessibilityRole="button"
                                accessibilityLabel="Batal ubah catatan"
                              >
                                <Text style={styles.modalNotesBtnText}>Batal</Text>
                              </Pressable>
                              <Pressable
                                style={styles.modalNotesSaveBtn}
                                onPress={handleSaveNotes}
                                accessibilityRole="button"
                                accessibilityLabel="Simpan catatan tugas"
                              >
                                <Text style={styles.modalNotesBtnText}>Simpan</Text>
                              </Pressable>
                            </View>
                          </View>
                        ) : (
                          <Text style={styles.modalNotesText} selectable={false}>
                            {selectedTask.notes && selectedTask.notes.trim().length > 0
                              ? selectedTask.notes
                              : 'Tidak ada catatan tambahan untuk tugas ini.'}
                          </Text>
                        )}
                      </View>

                      {/* Action Buttons Neo-Brutalist */}
                      <View style={styles.modalActionButtons}>
                        {/* Tombol Utama: Tandai Selesai */}
                        <Pressable
                          style={styles.modalPrimaryBtn}
                          onPress={() => handleTriggerTaskDone(selectedTask)}
                          accessibilityRole="button"
                          accessibilityLabel="Tandai tugas ini selesai"
                        >
                          <Check size={18} color={THEME.colors.ink} strokeWidth={3} />
                          <Text style={styles.modalPrimaryBtnText}>Tandai Selesai</Text>
                        </Pressable>

                        {/* Stepper Penyesuaian Tenggat: Tombol -1 Hari dan +1 Hari */}
                        <View style={styles.modalStepperRow}>
                          <Pressable
                            style={styles.modalStepperBtn}
                            onPress={() => handleAdjustTaskDue(selectedTask, -1)}
                            accessibilityRole="button"
                            accessibilityLabel="Kurangi tenggat satu hari"
                          >
                            <Minus size={15} color={THEME.colors.ink} strokeWidth={2.5} />
                            <Text style={styles.modalStepperBtnText}>-1 Hari</Text>
                          </Pressable>

                          <Pressable
                            style={styles.modalStepperBtn}
                            onPress={() => handleAdjustTaskDue(selectedTask, 1)}
                            accessibilityRole="button"
                            accessibilityLabel="Tambah tenggat satu hari"
                          >
                            <Plus size={15} color={THEME.colors.ink} strokeWidth={2.5} />
                            <Text style={styles.modalStepperBtnText}>+1 Hari (Tunda)</Text>
                          </Pressable>
                        </View>

                        {/* Pintasan ke Layar Tugas */}
                        <Pressable
                          style={styles.modalSecondaryBtn}
                          onPress={() => {
                            setSelectedTask(null);
                            router.push('/(tabs)/tasks');
                          }}
                          accessibilityRole="button"
                          accessibilityLabel="Buka di layar tugas"
                        >
                          <Text style={styles.modalSecondaryBtnText}>Buka Layar Tugas →</Text>
                        </Pressable>
                      </View>
                    </>
                  );
                })()}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* 7. UndoSnackbar Ramping Mengambang di Bawah Aplikasi (Mendukung Batching Multi-Centang) */}
      <UndoSnackbar
        visible={undoSnackbarVisible}
        message={undoMessage}
        onUndo={handleUndoTask}
        onDismiss={handleCommitPendingBatch}
        durationMs={4000}
      />
      {/* 8. Modal Pengaturan Alarm & Notifikasi */}
      <NotificationSettingsModal
        visible={isNotifModalOpen}
        onClose={() => setIsNotifModalOpen(false)}
      />
    </SafeAreaView>
  );
}
