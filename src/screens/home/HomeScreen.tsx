import { isTactileEnabled } from '../../features/device/motion.ts';
import { useTutorialTarget } from '../../features/tutorial/tutorialTargets.ts';
import React, { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import { View, Text, ScrollView, BackHandler, Platform, Modal, Keyboard, AppState, Animated, TouchableWithoutFeedback, TextInput, Easing, DeviceEventEmitter } from 'react-native';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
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
import { useMotion } from '../../features/device/useMotion.ts';
import { useKawalAlert } from '../../components/ui/useKawalAlert.tsx';
import { Card, PressableCard } from '../../components/ui/Card.tsx';
import { Badge } from '../../components/ui/Badge.tsx';
import { Checkbox } from '../../components/ui/Checkbox.tsx';
import { Input } from '../../components/ui/Input.tsx';
import { KawalSearchOverlay } from '../../components/ui/KawalSearchOverlay.tsx';
import { KawalConfirmModal } from '../../components/ui/KawalConfirmModal.tsx';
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
import { daysShort } from '../../i18n/dateNames.ts';
import { styles } from './home.styles.ts';
import { UndoSnackbar } from '../../components/ui/UndoSnackbar.tsx';
import { CustomToast } from './components/CustomToast.tsx';
import { calculateCountdown } from './homeUtils.ts';
import { NotificationSettingsModal } from '../settings/NotificationSettingsModal.tsx';
import { TaskDetailModal, type TaskDetailModalTask } from '../tasks/TaskDetailModal.tsx';

export default function HomeScreen() {
  const { t } = useTranslation();
  const weekdayNamesShort = daysShort();
  const { showAlert, alertElement } = useKawalAlert();
  const router = useRouter();
  const lastBackPressRef = useRef<number>(0);
  // Tombol cari/lonceng/pengaturan: disorot oleh tutorial pertama kali.
  const headerActionsRef = useTutorialTarget<View>('home-actions');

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
  const motion = useMotion();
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
      duration: motion.ms(250),
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [isCalendarExpanded, calendarExpandAnim, motion]);

  // Tinggi accordion kalender dinamis.
  // Nilai batas minimum 66 untuk strip; monthHeight mengikuti ukuran aktual elemen agar tidak menyisakan void kosong.
  const animatedCalendarHeight = calendarExpandAnim.interpolate({
    inputRange: [0, 1],
    // + spacing.sm: grid bulanan punya marginTop sebesar itu, tapi onLayout tidak menghitung margin,
    // sehingga baris terakhir terpotong bila tinggi hanya monthHeight.
    outputRange: [Math.max(stripHeight, 66), monthHeight > 0 ? monthHeight + THEME.spacing.sm : 240],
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

  // Tombol "Bulan / 7 Hari" meluncur ke tepi kanan menggantikan rentang tanggal yang memudar,
  // lalu kembali ke kiri saat kalender diciutkan.
  const [weekRangeWidth, setWeekRangeWidth] = useState<number>(0);
  const expandBtnShift = calendarExpandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, weekRangeWidth > 0 ? weekRangeWidth + THEME.spacing.sm : 0],
  });

  // State Task Detail Modal
  const [selectedTask, setSelectedTask] = useState<TaskDetailModalTask | null>(null);

  // State Search Bar
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isNotifModalOpen, setIsNotifModalOpen] = useState(false);

  // State Dialog Peringatan Mata Kuliah Diperlukan
  const [noCourseModalVisible, setNoCourseModalVisible] = useState<boolean>(false);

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
        showAlert({ title: t('home.updateFailed'), message: err?.message || t('home.markFailed'), variant: 'danger' });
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
        showCustomToast(t('home.pressAgainExit'), 'surface');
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
      count > 1 ? t('home.restoredMany', { count }) : t('home.undoCancelled'),
      'mint'
    );
  };

  // Label dinamis jadwal: "Hari ini" atau tanggal yang dipilih
  const isViewingToday = selectedDate === todayStr;
  const scheduleTitle = isViewingToday
    ? t('home.today')
    : t('home.scheduleOf', {
        day: formatWeekDayLabel(selectedDate),
        num: Number(selectedDate.slice(8, 10)),
      });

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
      ? t('home.undoMany', { count: pendingBatch.length })
      : pendingBatch[0]
        ? t('home.undoOne', { title: pendingBatch[0].title })
        : t('home.undoFallback');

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

        <View ref={headerActionsRef} collapsable={false} style={styles.headerActionButtons}>
          <Pressable
            style={[
              styles.compactIconButton,
              isSearchOpen && { backgroundColor: THEME.colors.primary },
            ]}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('home.searchLabel')}
            onPress={() => setIsSearchOpen((prev) => !prev)}
          >
            <Search size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>
          <Pressable
            style={styles.compactIconButton}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('home.notifLabel')}
            onPress={() => setIsNotifModalOpen(true)}
          >
            <Bell size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>
          <Pressable
            style={styles.compactIconButton}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('home.settingsLabel')}
            onPress={() => router.push('/settings')}
          >
            <Settings size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>
        </View>
      </Animated.View>

      {/* Overlay Pencarian Akademik Global Universal */}
      <KawalSearchOverlay
        visible={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        semesterId={activeSemester?.id}
      />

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
          if (isSearchOpen) {
            setIsSearchOpen(false);
          }
          Keyboard.dismiss();
        }}
      >
        {/* 2. Overdue Banner (Tugas Terlambat) */}
        {visibleOverdueTasks.length > 0 && (
          <View style={styles.overdueWrapper}>
            <Pressable
              style={({ pressed }) => [
                styles.overdueBanner,
                pressed && isTactileEnabled() && { transform: [{ translateX: 2 }, { translateY: 2 }] },
              ]}
              accessibilityRole="button"
              accessibilityLabel={t('home.overdueA11y', { count: visibleOverdueTasks.length })}
              onPress={() => router.push('/(tabs)/tasks')}
            >
              <View style={styles.overdueLeft}>
                <AlertTriangle size={18} color={THEME.colors.ink} strokeWidth={2.5} />
                <Text style={styles.overdueText}>
                  {t('home.overdueText', { count: visibleOverdueTasks.length })}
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
                    {t('home.thisWeek')}
                  </Animated.Text>
                  <Animated.Text
                    numberOfLines={1}
                    style={[
                      styles.weekTitle,
                      {
                        position: 'absolute',
                        left: 0,
                        width: 160,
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
                <Animated.View style={{ transform: [{ translateX: expandBtnShift }] }}>
                  <Pressable
                    style={styles.expandBtn}
                    onPress={toggleCalendarExpanded}
                    accessibilityRole="button"
                    accessibilityLabel={t('home.expandA11y')}
                  >
                    <Text style={styles.expandBtnText}>
                      {isCalendarExpanded ? t('home.days7') : t('home.month')}
                    </Text>
                    <Animated.View style={{ transform: [{ rotate: chevronRotate }] }}>
                      <ChevronDown size={14} color={THEME.colors.ink} strokeWidth={2.5} />
                    </Animated.View>
                  </Pressable>
                </Animated.View>
                {/* pointerEvents none: rentang yang memudar berada tepat di bawah tombol saat expand dan
                    tidak boleh menelan sentuhan, kalau tidak tombol tidak bisa ditekan untuk menciutkan. */}
                <Animated.View
                  pointerEvents="none"
                  style={{ opacity: weekRangeOpacity }}
                  onLayout={(e) => setWeekRangeWidth(Math.ceil(e.nativeEvent.layout.width))}
                >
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
                    // Minggu = merah penuh (juga saat dipilih); bila hari ini: latar putih, tanggal merah.
                    const isSundayToday = isSunday && isToday;
                    return (
                      <Pressable
                        key={date}
                        onPress={() => setSelectedDate(date)}
                        style={[
                          styles.dayCol,
                          isSelected && styles.dayColSelected,
                          isToday && !isSelected && styles.dayColActive,
                          isSunday && !isSundayToday && styles.dayColSunday,
                          isSundayToday && styles.dayColSundayToday,
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel={t('home.pickDate', { date })}
                      >
                        <Text
                          style={[
                            styles.dayLabel,
                            isSunday && !isSundayToday && styles.dayLabelSunday,
                            isSundayToday && styles.dayLabelSundayToday,
                          ]}
                          selectable={false}
                        >
                          {formatWeekDayLabel(date)}
                        </Text>
                        <Text
                          style={[
                            styles.dayNum,
                            isSunday && !isSundayToday && styles.dayNumSunday,
                            isSundayToday && styles.dayNumSundayToday,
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
                  {weekdayNamesShort.map((wd, wdIdx) => (
                    <Text
                      key={wd}
                      style={[
                        styles.monthWeekdayHeader,
                        wdIdx === 6 && { color: THEME.colors.coral },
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
                    // Minggu bulan ini = merah penuh; bila hari ini: latar putih, tanggal merah.
                    const isSunday = cell.isSunday && cell.isCurrentMonth;
                    const isSundayToday = isSunday && isToday;
                    const ind = monthIndicators?.[cell.date];

                    return (
                      <Pressable
                        key={cell.date}
                        onPress={() => setSelectedDate(cell.date)}
                        accessibilityRole="button"
                        accessibilityLabel={t('home.dateA11y', { day: cell.dayNumber })}
                        style={[
                          styles.monthCell,
                          isSelected && styles.monthCellSelected,
                          isToday && !isSelected && styles.monthCellToday,
                          isSunday && !isSundayToday && styles.monthCellSunday,
                          isSundayToday && styles.monthCellSundayToday,
                        ]}
                      >
                        <Text
                          style={[
                            styles.monthCellText,
                            !cell.isCurrentMonth && styles.monthCellTextInactive,
                            isSelected && styles.monthCellTextSelected,
                            isSunday && !isSundayToday && styles.monthCellTextSunday,
                            isSundayToday && styles.monthCellTextSundayToday,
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
                  {formatDateIndoShort(selectedDate)} • {selectedDateOccurrences.length > 0 ? t('home.activities', { count: selectedDateOccurrences.length }) : t('home.freeAgenda')}
                </Text>
              ) : !isViewingToday ? (
                <Pressable
                  style={styles.resetDateBtn}
                  onPress={() => setSelectedDate(todayStr)}
                  accessibilityRole="button"
                  accessibilityLabel={t('home.backToTodayA11y')}
                >
                  <Text style={styles.resetDateText}>{t('home.backToToday')}</Text>
                </Pressable>
              ) : (
                <Text style={{ fontSize: 11, color: THEME.colors.ink, opacity: 0.6 }}>
                  {t('home.showingToday')}
                </Text>
              )}
              <Pressable
                onPress={() => router.push('/(tabs)/calendar')}
                accessibilityRole="button"
                accessibilityLabel={t('home.fullCalendarA11y')}
              >
                <Text style={styles.calendarFooterLink}>{t('home.fullCalendar')}</Text>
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
                label={t('home.activities', { count: selectedDateOccurrences.length })}
                variant="white"
                size="sm"
              />
            )}
          </View>

          <View style={styles.timelineList}>
            {currentSemesterCourses.length === 0 ? (
              <View style={styles.emptyStateBox}>
                <BookOpen size={24} color={THEME.colors.ink} strokeWidth={2} />
                <Text style={styles.emptyStateTitle}>{t('home.noCourses')}</Text>
                <Text style={styles.emptyStateSubtitle}>
                  {t('home.noCoursesSub')}
                </Text>
                <Pressable
                  style={styles.emptyCtaButton}
                  onPress={() => router.push('/(tabs)/courses')}
                  accessibilityRole="button"
                  accessibilityLabel={t('home.addCourse')}
                >
                  <Plus size={16} color={THEME.colors.ink} strokeWidth={2.5} />
                  <Text style={styles.emptyCtaButtonText}>{t('home.addCourse')}</Text>
                </Pressable>
              </View>
            ) : selectedDateOccurrences.length === 0 ? (
              <View style={styles.emptyStateBox}>
                <BookOpen size={24} color={THEME.colors.ink} strokeWidth={2} />
                <Text style={styles.emptyStateTitle}>{t('home.noAgenda')}</Text>
                <Text style={styles.emptyStateSubtitle}>
                  {isViewingToday
                    ? t('home.noAgendaToday')
                    : t('home.noAgendaDate')}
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
                      accessibilityLabel={t('home.classA11y', { title: occ.title })}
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

        {/* 5. Section: Tenggat Terdekat (Konsistensi Desain & Shortcut Semua Tugas).
            Disembunyikan selama belum ada mata kuliah agar CTA "Tambah Mata Kuliah" tidak dobel. */}
        {currentSemesterCourses.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle} selectable={false}>
                {t('home.nearest')}
              </Text>
              <Text style={styles.sectionSubtitle} selectable={false}>
                {t('home.nearestSub')}
              </Text>
            </View>
            <Pressable
              onPress={() => router.push('/(tabs)/tasks')}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t('home.allTasksA11y')}
            >
              <Text style={styles.sectionLink}>{t('home.allTasks')}</Text>
            </Pressable>
          </View>

          <View style={styles.tasksList}>
            {currentSemesterTasks.length === 0 ? (
              <View style={styles.emptyStateBox}>
                <BookOpen size={24} color={THEME.colors.ink} strokeWidth={2} />
                <Text style={styles.emptyStateTitle}>
                  {currentSemesterCourses.length === 0 ? t('home.noCourses') : t('home.noTasks')}
                </Text>
                <Text style={styles.emptyStateSubtitle}>
                  {currentSemesterCourses.length === 0
                    ? t('home.noTasksNeedCourse')
                    : t('home.noTasksSub')}
                </Text>
                <Pressable
                  style={styles.emptyCtaButton}
                  onPress={() => {
                    if (currentSemesterCourses.length === 0) {
                      router.push('/(tabs)/courses');
                      return;
                    }
                    router.push('/(tabs)/add?type=task');
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={currentSemesterCourses.length === 0 ? t('home.addCourse') : t('home.addTask')}
                >
                  <Plus size={16} color={THEME.colors.ink} strokeWidth={2.5} />
                  <Text style={styles.emptyCtaButtonText}>
                    {currentSemesterCourses.length === 0 ? t('home.addCourse') : t('home.addTask')}
                  </Text>
                </Pressable>
              </View>
            ) : visibleNearestTasks.length === 0 ? (
              <View style={styles.emptyStateBox}>
                <Check size={24} color={THEME.colors.ink} strokeWidth={2.5} />
                <Text style={styles.emptyStateTitle}>{t('home.allDone')}</Text>
                <Text style={styles.emptyStateSubtitle}>
                  {t('home.allDoneSub')}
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
                    accessibilityLabel={t('home.taskA11y', { title: task.title })}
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
        )}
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

      {/* 9. Modal Peringatan: Mata Kuliah Diperlukan */}
      <KawalConfirmModal
        visible={noCourseModalVisible}
        title={t('tabs.needCourseTitle')}
        message={t('home.needCourseMsg')}
        variant="warning"
        confirmLabel={t('tabs.addCourse')}
        cancelLabel={t('tabs.later')}
        onConfirm={() => {
          setNoCourseModalVisible(false);
          router.push('/(tabs)/courses');
        }}
        onCancel={() => setNoCourseModalVisible(false)}
      />
      {alertElement}
    </SafeAreaView>
  );
}
