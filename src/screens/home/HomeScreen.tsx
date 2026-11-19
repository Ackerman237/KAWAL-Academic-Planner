import React, { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  BackHandler,
  Platform,
  Modal,
  Keyboard,
  AppState,
  Animated,
  TouchableWithoutFeedback,
  TextInput,
  Easing,
  DeviceEventEmitter,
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
  ChevronRight,
  MapPin,
  Calendar as CalendarIcon,
  Check,
  Clock,
  BookOpen,
  X,
  Plus,
  Minus,
  Timer,
} from 'lucide-react-native';
import { THEME } from '../../theme/tokens.ts';
import { Card, PressableCard } from '../../components/ui/Card.tsx';
import { Badge } from '../../components/ui/Badge.tsx';
import { Checkbox } from '../../components/ui/Checkbox.tsx';
import { Input } from '../../components/ui/Input.tsx';
import {
  toggleTaskDoneInDb,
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
import { localTodayStr, isoWeekday, formatDateIndoShort } from '../../domain/time.ts';
import { styles } from './home.styles.ts';
import { UndoSnackbar } from '../../components/ui/UndoSnackbar.tsx';
import { CustomToast } from './components/CustomToast.tsx';
import { calculateCountdown } from './homeUtils.ts';
import { NotificationSettingsModal } from '../settings/NotificationSettingsModal.tsx';
import { TaskDetailModal, type TaskDetailModalTask } from '../tasks/TaskDetailModal.tsx';

const WEEKDAY_NAMES_SHORT = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export default function HomeScreen() {
  const router = useRouter();
  const lastBackPressRef = useRef<number>(0);

  // State Timer Hitungan Mundur Real-time (di-tick adaptif; jeda saat background)
  const [nowTime, setNowTime] = useState<number>(Date.now());
  const todayStr = localTodayStr(nowTime);

  // Animasi Transisi Halus Header saat Scroll
  const scrollY = useRef(new Animated.Value(0)).current;
  const mainScrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('scrollToTop_home', () => {
      mainScrollRef.current?.scrollTo({ y: 0, animated: true });
    });
    return () => sub.remove();
  }, []);

  // State Kalender & Seleksi Hari
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [isCalendarExpanded, setIsCalendarExpanded] = useState<boolean>(false);
  const calendarExpandAnim = useRef(new Animated.Value(0)).current;
  const lastCalendarToggleRef = useRef<number>(0);
  const [stripHeight, setStripHeight] = useState<number>(0);
  const [monthHeight, setMonthHeight] = useState<number>(0);

  const toggleCalendarExpanded = useCallback(() => {
    const now = Date.now();
    // Guard debounce untuk mencegah glitch saat user menekan cepat berulang kali
    if (now - lastCalendarToggleRef.current < 260) {
      return;
    }
    lastCalendarToggleRef.current = now;
    calendarExpandAnim.stopAnimation();

    const next = !isCalendarExpanded;
    setIsCalendarExpanded(next);
    Animated.timing(calendarExpandAnim, {
      toValue: next ? 1 : 0,
      duration: 250,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [isCalendarExpanded, calendarExpandAnim]);

  // Tinggi accordion kalender dinamis.
  // Nilai batas minimum 66 untuk strip; monthHeight mengikuti ukuran aktual elemen agar tidak menyisakan void kosong.
  const animatedCalendarHeight = calendarExpandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [Math.max(stripHeight, 66), monthHeight > 0 ? monthHeight : 240],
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
  const [selectedTask, setSelectedTask] = useState<TaskDetailModalTask | null>(null);

  // State & Animasi Transisi Halus Search Bar
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  // Debounce: mengetik cepat tidak memicu query SQLite di setiap ketukan.
  const [debouncedQuery, setDebouncedQuery] = useState('');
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

  // State Batching Multi-Centang Tugas & Undo
  const [optimisticallyHiddenIds, setOptimisticallyHiddenIds] = useState<string[]>([]);
  const [pendingBatch, setPendingBatch] = useState<TaskDetailModalTask[]>([]);
  const [undoSnackbarVisible, setUndoSnackbarVisible] = useState<boolean>(false);
  const pendingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const pendingBatchRef = useRef<TaskDetailModalTask[]>([]);

  const [refreshKey, setRefreshKey] = useState<number>(0);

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
      try {
        for (const t of currentTasks) {
          toggleTaskDoneInDb(t.id, true);
        }
      } catch (err: any) {
        Alert.alert('Gagal Memperbarui', err?.message || 'Tidak dapat menandai tugas selesai.');
        return;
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

  // Semester aktif dari SQLite (dipakai pencarian & view data)
  const activeSemester = useMemo(
    () => getSemestersFromDb().find((s) => s.isActive),
    [refreshKey]
  );

  useEffect(() => {
    const next = searchQuery.trim();
    if (!next) {
      setDebouncedQuery('');
      return;
    }
    const timer = setTimeout(() => setDebouncedQuery(next), 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const searchResults = useMemo(() => {
    if (!debouncedQuery) return [];
    return searchAcademicEntities(debouncedQuery, activeSemester?.id ?? '');
  }, [debouncedQuery, activeSemester]);

  const currentSemesterCourses = useMemo(
    () => getCoursesFromDb(activeSemester?.id),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [refreshKey, activeSemester]
  );

  const currentSemesterTasks = useMemo(
    () => getTasksFromDb(activeSemester?.id),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [refreshKey, activeSemester]
  );

  // Data beranda reaktif dari repository
  const viewData = useMemo(() => {
    const now = Date.now();
    const nowDate = new Date(now);
    const semId = activeSemester?.id;
    return buildHomeViewData({
      allCourses: currentSemesterCourses,
      allEvents: getEventsFromDb(semId),
      allExceptions: getExceptionsFromDb(),
      allTasks: currentSemesterTasks,
      semesterId: semId ?? '',
      todayStr,
      selectedDateStr: selectedDate,
      nowTime: now,
      currentMinutesInDay: nowDate.getHours() * 60 + nowDate.getMinutes(),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey, selectedDate, todayStr, activeSemester, currentSemesterCourses, currentSemesterTasks]);

  const {
    selectedDateOccurrences,
    overdueTasks,
    nearestTasks,
    weekDots,
    monthDots,
    monthDays,
    monthMatrix,
    monthIndicators,
    currentMonthName,
  } = viewData;

  // Filter tasks yang sedang disembunyikan optimistik selama masa tunggu Undo
  const visibleOverdueTasks = useMemo(() => {
    return overdueTasks.filter((t) => !optimisticallyHiddenIds.includes(t.id));
  }, [overdueTasks, optimisticallyHiddenIds]);

  const visibleNearestTasks = useMemo(() => {
    return nearestTasks.filter((t) => !optimisticallyHiddenIds.includes(t.id));
  }, [nearestTasks, optimisticallyHiddenIds]);

  // Tick per detik hanya saat ada tugas dengan sisa < 30 menit — satu-satunya
  // tampilan countdown yang berbasis detik (calculateCountdown). Selebihnya
  // granularitasnya menit, jadi tick per menit cukup. Hemat CPU & baterai.
  const hasUrgentCountdown = useMemo(
    () =>
      visibleNearestTasks.some((t) => {
        const diff = t.dueAt - nowTime;
        return diff > 0 && diff <= 30 * 60_000;
      }),
    [visibleNearestTasks, nowTime]
  );

  // Timer hitungan mundur adaptif: bangun tepat di pergantian menit (pola yang
  // sama dengan CalendarScreen), tick per detik hanya saat countdown mendesak,
  // dan berhenti total saat aplikasi di background agar tidak memboros CPU.
  useEffect(() => {
    let minuteTimeout: NodeJS.Timeout | null = null;
    let minuteInterval: NodeJS.Timeout | null = null;
    let secondInterval: NodeJS.Timeout | null = null;

    const clearTimers = () => {
      if (minuteTimeout) {
        clearTimeout(minuteTimeout);
        minuteTimeout = null;
      }
      if (minuteInterval) {
        clearInterval(minuteInterval);
        minuteInterval = null;
      }
      if (secondInterval) {
        clearInterval(secondInterval);
        secondInterval = null;
      }
    };

    const startTimers = () => {
      clearTimers();
      if (hasUrgentCountdown) {
        secondInterval = setInterval(() => setNowTime(Date.now()), 1000);
      } else {
        // Hitung milidetik menuju detik ke-00 menit berikutnya (+50ms padding rollover OS)
        const msToNextMinute = 60_000 - (Date.now() % 60_000) + 50;
        minuteTimeout = setTimeout(() => {
          setNowTime(Date.now());
          minuteInterval = setInterval(() => setNowTime(Date.now()), 60_000);
        }, msToNextMinute);
      }
    };

    startTimers();

    // Sinkronkan seketika saat aplikasi kembali aktif; berhenti saat background
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') {
        setNowTime(Date.now());
        startTimers();
      } else {
        clearTimers();
      }
    });

    return () => {
      clearTimers();
      subscription.remove();
    };
  }, [hasUrgentCountdown]);

  // Eksekusi commit database saat waktu Undo habis (4 detik)
  const handleCommitPendingBatch = useCallback(() => {
    flushPendingBatch();
  }, [flushPendingBatch]);

  // Trigger penyelesaian tugas dengan Batching Multi-Centang
  const handleTriggerTaskDone = (task: TaskDetailModalTask) => {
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

            {debouncedQuery.length > 0 && (
              <View style={styles.searchResultsCard}>
                {searchResults.length === 0 ? (
                  <Text style={styles.emptySearchText}>
                    Tidak ditemukan hasil untuk "{debouncedQuery}"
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
        ref={mainScrollRef}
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
          <View style={styles.overdueWrapper}>
            <Pressable
              style={({ pressed }) => [
                styles.overdueBanner,
                pressed && { transform: [{ translateX: 2 }, { translateY: 2 }] },
              ]}
              accessibilityRole="button"
              accessibilityLabel={`${visibleOverdueTasks.length} tugas terlambat, tekan untuk melihat rincian`}
              onPress={() => router.push('/(tabs)/tasks')}
            >
              <View style={styles.overdueLeft}>
                <AlertTriangle size={18} color={THEME.colors.ink} strokeWidth={2.5} />
                <Text style={styles.overdueText}>
                  {visibleOverdueTasks.length} tugas terlambat
                </Text>
              </View>
              <ChevronRight size={18} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
          </View>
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
                onLayout={(e) => setStripHeight(Math.ceil(e.nativeEvent.layout.height))}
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
                onLayout={(e) => setMonthHeight(Math.ceil(e.nativeEvent.layout.height))}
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
                  {(monthMatrix ?? []).map((cell) => {
                    const isSelected = cell.date === selectedDate;
                    const isToday = cell.date === todayStr;
                    const isSunday = cell.isSunday;
                    const ind = monthIndicators?.[cell.date];

                    return (
                      <Pressable
                        key={cell.date}
                        onPress={() => setSelectedDate(cell.date)}
                        accessibilityRole="button"
                        accessibilityLabel={`Tanggal ${cell.dayNumber}`}
                        style={[
                          styles.monthCell,
                          isSelected && styles.monthCellSelected,
                          isToday && !isSelected && styles.monthCellToday,
                        ]}
                      >
                        <Text
                          style={[
                            styles.monthCellText,
                            !cell.isCurrentMonth && styles.monthCellTextInactive,
                            isSelected && styles.monthCellTextSelected,
                            cell.isCurrentMonth && isSunday && !isSelected && styles.monthCellTextSunday,
                          ]}
                          selectable={false}
                        >
                          {cell.dayNumber}
                        </Text>
                        <View style={styles.monthCellDotsRow}>
                          {ind?.hasLecture && (
                            <View style={[styles.categoryDot, { backgroundColor: THEME.colors.primary }]} />
                          )}
                          {ind?.hasPracticum && (
                            <View style={[styles.categoryDot, { backgroundColor: THEME.colors.course.sky }]} />
                          )}
                          {ind?.hasExam && (
                            <View style={[styles.categoryDot, { backgroundColor: THEME.colors.coral }]} />
                          )}
                          {!ind?.hasLecture && !ind?.hasPracticum && !ind?.hasExam && (ind?.count ?? 0) > 0 && (
                            <View style={[styles.categoryDot, { backgroundColor: THEME.colors.ink }]} />
                          )}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </Animated.View>
            </Animated.View>

            {/* Footer Kalender */}
            <View style={styles.calendarFooter}>
              {isCalendarExpanded ? (
                <Text style={{ fontSize: 11, color: THEME.colors.ink, fontWeight: '700' }} numberOfLines={1}>
                  {formatDateIndoShort(selectedDate)} • {selectedDateOccurrences.length > 0 ? `${selectedDateOccurrences.length} Kegiatan` : 'Bebas Agenda'}
                </Text>
              ) : !isViewingToday ? (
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
            {currentSemesterCourses.length === 0 ? (
              <View style={styles.emptyStateBox}>
                <BookOpen size={24} color={THEME.colors.ink} strokeWidth={2} />
                <Text style={styles.emptyStateTitle}>Belum ada mata kuliah</Text>
                <Text style={styles.emptyStateSubtitle}>
                  Tambahkan mata kuliah untuk melihat jadwal perkuliahan mingguanmu.
                </Text>
                <Pressable
                  style={styles.emptyCtaButton}
                  onPress={() => router.push('/(tabs)/courses')}
                  accessibilityRole="button"
                  accessibilityLabel="Tambah Mata Kuliah"
                >
                  <Plus size={16} color={THEME.colors.ink} strokeWidth={2.5} />
                  <Text style={styles.emptyCtaButtonText}>Tambah Mata Kuliah</Text>
                </Pressable>
              </View>
            ) : selectedDateOccurrences.length === 0 ? (
              <View style={styles.emptyStateBox}>
                <BookOpen size={24} color={THEME.colors.ink} strokeWidth={2} />
                <Text style={styles.emptyStateTitle}>Tidak ada agenda kegiatan</Text>
                <Text style={styles.emptyStateSubtitle}>
                  {isViewingToday
                    ? 'Hari ini bebas agenda kegiatan. Waktu yang tepat untuk istirahat atau belajar mandiri!'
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
            {currentSemesterTasks.length === 0 ? (
              <View style={styles.emptyStateBox}>
                <BookOpen size={24} color={THEME.colors.ink} strokeWidth={2} />
                <Text style={styles.emptyStateTitle}>Belum ada tugas</Text>
                <Text style={styles.emptyStateSubtitle}>
                  Belum ada tugas di semester ini. Mulai catat tugas pertamamu!
                </Text>
                <Pressable
                  style={styles.emptyCtaButton}
                  onPress={() => router.push('/(tabs)/add')}
                  accessibilityRole="button"
                  accessibilityLabel="Tambah Tugas"
                >
                  <Plus size={16} color={THEME.colors.ink} strokeWidth={2.5} />
                  <Text style={styles.emptyCtaButtonText}>Tambah Tugas</Text>
                </Pressable>
              </View>
            ) : visibleNearestTasks.length === 0 ? (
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
                            <View style={{ flexShrink: 1 }}>
                              <Badge
                                label={task.courseName}
                                variant={(task.courseColorKey ?? 'periwinkle') as 'periwinkle'}
                                size="sm"
                              />
                            </View>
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
      <TaskDetailModal
        task={selectedTask}
        visible={selectedTask !== null}
        onClose={() => setSelectedTask(null)}
        onToggleDone={(t) => handleTriggerTaskDone(t)}
        onTaskUpdated={() => setRefreshKey((k) => k + 1)}
      />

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
