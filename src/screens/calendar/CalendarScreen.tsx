import { isTactileEnabled } from '../../features/device/motion.ts';
import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { View, Text, ScrollView, Animated, AppState, DeviceEventEmitter } from 'react-native';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useRouter, useFocusEffect } from 'expo-router';
import {
  Calendar as CalendarIcon,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Bell,
  Search,
  User,
  AlertTriangle,
  Clock,
  MapPin,
  CalendarOff,
  Utensils,
  ExternalLink,
  Timer,
  Settings,
  Plus,
} from 'lucide-react-native';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { useKawalAlert } from '../../components/ui/useKawalAlert.tsx';
import { Card } from '../../components/ui/Card.tsx';
import { Checkbox } from '../../components/ui/Checkbox.tsx';
import { Badge } from '../../components/ui/Badge.tsx';
import { Input } from '../../components/ui/Input.tsx';
import { KawalConfirmModal } from '../../components/ui/KawalConfirmModal.tsx';
import { KawalSearchOverlay } from '../../components/ui/KawalSearchOverlay.tsx';
import { localTodayStr, isoWeekday, formatDateIndoShort } from '../../domain/time.ts';
import type { EventKind, Task } from '../../domain/types.ts';
import {
  buildCalendarViewData,
  formatMinutesToTime,
  getEventsFromDb,
  getExceptionsFromDb,
  type CalendarOccurrence,
  type ConflictPair,
} from '../../data/repositories/calendarRepo.ts';
import { getCoursesFromDb, createCourseMap } from '../../data/repositories/coursesRepo.ts';
import { getSemestersFromDb } from '../../data/repositories/semestersRepo.ts';
import {
  getTasksFromDb,
  toggleTaskDoneInDb,
} from '../../data/repositories/tasksRepo.ts';
import { NotificationSettingsModal } from '../settings/NotificationSettingsModal.tsx';
import { TaskDetailModal, type TaskDetailModalTask } from '../tasks/TaskDetailModal.tsx';
import { ClassSessionActionModal } from './components/ClassSessionActionModal.tsx';
import { BreakConfigModal } from './components/BreakConfigModal.tsx';
import { getBreakSettings } from '../../data/repositories/breakSettingsRepo.ts';
import ConflictWarningModal, { type ConflictModalData } from '../modals/ConflictWarningModal.tsx';
import { calculateCountdown } from '../home/homeUtils.ts';
import { getLocaleTag } from '../../i18n/index.ts';
import { daysShort } from '../../i18n/dateNames.ts';
import { displayBreakLabel } from '../../domain/breakLabels.ts';
import { createStyles } from './calendar.styles.ts';

const TIMELINE_START_HOUR = 7;
const TIMELINE_HOURS = [TIMELINE_START_HOUR, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];

type FilterKey = EventKind | 'ALL' | 'TASK';

const FILTER_ITEMS: { key: FilterKey; labelKey: string }[] = [
  { key: 'ALL', labelKey: 'calendar.filterAll' },
  { key: 'LECTURE', labelKey: 'calendar.filterLecture' },
  { key: 'PRACTICUM', labelKey: 'calendar.filterPracticum' },
  { key: 'EXAM', labelKey: 'calendar.filterExam' },
  { key: 'PERSONAL', labelKey: 'calendar.filterPersonal' },
  { key: 'TASK', labelKey: 'calendar.filterTask' },
];

export default function CalendarScreen() {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const { showAlert, alertElement } = useKawalAlert();
  const router = useRouter();
  // Default tanggal: hari ini menurut perangkat
  const [selectedDate, setSelectedDate] = useState<string>(() => localTodayStr(Date.now()));
  const [filterKind, setFilterKind] = useState<FilterKey>('ALL');
  const [refreshKey, setRefreshKey] = useState<number>(0);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [isCalendarExpanded, setIsCalendarExpanded] = useState<boolean>(false);
  const [isBreakConfigModalOpen, setIsBreakConfigModalOpen] = useState<boolean>(false);
  const [breakSettings, setBreakSettingsState] = useState(() => getBreakSettings());

  // Scroll animation untuk header compact & ref scroll-to-top
  const scrollY = useRef(new Animated.Value(0)).current;
  const scrollViewRef = useRef<any>(null);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('scrollToTop_calendar', () => {
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    });
    return () => sub.remove();
  }, []);

  // State Modal Notifikasi & Alarm
  const [isNotifModalOpen, setIsNotifModalOpen] = useState(false);

  // State Task Detail Modal
  const [selectedTask, setSelectedTask] = useState<TaskDetailModalTask | null>(null);

  // State Modal Peringatan Bentrok In-Screen
  const [conflictModalVisible, setConflictModalVisible] = useState(false);
  const [conflictModalData, setConflictModalData] = useState<ConflictModalData | null>(null);

  // Accordion Expand kartu agenda non-matkul (acara pribadi & kegiatan non-course)
  const [expandedOccId, setExpandedOccId] = useState<string | null>(null);

  // Timer real-time waktu sekarang: Minute-Edge Alignment (Hemat Baterai & CPU)
  const [currentTime, setCurrentTime] = useState<Date>(() => new Date());

  useEffect(() => {
    let timeoutId: NodeJS.Timeout | null = null;
    let intervalId: NodeJS.Timeout | null = null;

    const syncMinuteEdge = () => {
      // 1. Perbarui waktu sekarang
      setCurrentTime(new Date());

      // 2. Bersihkan timer sebelumnya
      if (timeoutId) clearTimeout(timeoutId);
      if (intervalId) clearInterval(intervalId);

      // 3. Hitung milidetik menuju detik ke-00 menit berikutnya (+50ms padding rollover OS)
      const now = Date.now();
      const msToNextMinute = 60000 - (now % 60000) + 50;

      // 4. Bangun tepat di pergantian menit, lalu pasang interval tiap 60 detik
      timeoutId = setTimeout(() => {
        setCurrentTime(new Date());
        intervalId = setInterval(() => {
          setCurrentTime(new Date());
        }, 60000);
      }, msToNextMinute);
    };

    syncMinuteEdge();

    // Sinkronkan seketika saat aplikasi kembali aktif dari background / sleep
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') {
        syncMinuteEdge();
      }
    });

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      if (intervalId) clearInterval(intervalId);
      subscription.remove();
    };
  }, []);

  const currentHour = currentTime.getHours();
  const currentMinute = currentTime.getMinutes();
  const isCurrentDay = selectedDate === localTodayStr(currentTime.getTime());
  const currentTimeString = `${currentHour.toString().padStart(2, '0')}:${currentMinute.toString().padStart(2, '0')}`;
  // Grid hanya mencakup 07:00–24:00. Jika sekarang lebih awal, penanda "now"
  // ditempel di baris pertama agar tetap terlihat (clamp seperti time-grid lain).
  const isBeforeTimeline = isCurrentDay && currentHour < TIMELINE_START_HOUR;

  // Re-query database saat layar kalender difokuskan & sinkronkan jam seketika
  useFocusEffect(
    useCallback(() => {
      setCurrentTime(new Date());
      setBreakSettingsState(getBreakSettings());
      setRefreshKey((k) => k + 1);
    }, [])
  );

  // Ambil semester aktif dari database
  const activeSemester = useMemo(() => {
    const sems = getSemestersFromDb();
    return sems.find((s) => s.isActive) ?? sems[0];
  }, [refreshKey]);

  // Map courses untuk badge mata kuliah pada tugas
  const courses = useMemo(() => getCoursesFromDb(activeSemester?.id), [refreshKey, activeSemester]);
  const courseMap = useMemo(() => createCourseMap(courses), [courses]);

  // Modal Pengaturan Sesi Kelas / Pembatalan
  const [selectedSessionOcc, setSelectedSessionOcc] = useState<CalendarOccurrence | null>(null);
  const [isSessionModalOpen, setIsSessionModalOpen] = useState(false);

  // Query events & view data
  const calendarFilterKind: EventKind | 'ALL' = filterKind === 'TASK' ? 'ALL' : filterKind;
  const allSemesterEvents = useMemo(() => getEventsFromDb(activeSemester?.id), [activeSemester, refreshKey]);
  const viewData = useMemo(() => {
    return buildCalendarViewData({
      allEvents: allSemesterEvents,
      allExceptions: getExceptionsFromDb(),
      allCourses: courses,
      selectedDate,
      filterKind: calendarFilterKind,
    });
  }, [courses, selectedDate, calendarFilterKind, refreshKey, activeSemester, allSemesterEvents]);

  // Query tasks untuk hari yang dipilih
  const tasks = useMemo(() => getTasksFromDb(activeSemester?.id), [refreshKey, activeSemester]);
  const tasksByHour = useMemo(() => {
    const map = new Map<number, TaskDetailModalTask[]>();
    for (const h of TIMELINE_HOURS) {
      map.set(h, []);
    }

    if (filterKind !== 'ALL' && filterKind !== 'TASK') {
      return map;
    }

    const dayTasks = tasks.filter((t) => {
      if (!t.dueAt || t.deletedAt) return false;
      return localTodayStr(t.dueAt) === selectedDate;
    });

    for (const t of dayTasks) {
      const d = new Date(t.dueAt!);
      const h = d.getHours();
      const course = t.courseId ? courseMap.get(t.courseId) : undefined;
      const enriched: TaskDetailModalTask = {
        ...t,
        courseName: course?.name,
        courseColorKey: course?.colorKey,
      };
      const list = map.get(h) ?? map.get(23);
      if (list) {
        list.push(enriched);
      } else {
        map.set(h, [enriched]);
      }
    }
    return map;
  }, [tasks, selectedDate, filterKind, courseMap]);

  // Hitung jumlah agenda & tugas per kategori untuk filter chip
  const filterCounts = useMemo(() => {
    const dayTasksCount = tasks.filter((t) => {
      if (!t.dueAt || t.deletedAt) return false;
      return localTodayStr(t.dueAt) === selectedDate;
    }).length;

    const lectureCount = viewData.kindCounts?.LECTURE ?? 0;
    const practicumCount = viewData.kindCounts?.PRACTICUM ?? 0;
    const examCount = viewData.kindCounts?.EXAM ?? 0;
    const totalOccs = viewData.kindCounts?.ALL ?? 0;

    return {
      ALL: totalOccs + dayTasksCount,
      LECTURE: lectureCount,
      PRACTICUM: practicumCount,
      EXAM: examCount,
      PERSONAL: viewData.kindCounts?.PERSONAL ?? 0,
      TASK: dayTasksCount,
    };
  }, [viewData.kindCounts, tasks, selectedDate]);

  const handleToggleTask = (task: Task) => {
    const isNowDone = task.status !== 'DONE';
    try {
      toggleTaskDoneInDb(task.id, isNowDone);
    } catch (err: any) {
      showAlert({ title: t('home.updateFailed'), message: err?.message || t('calendar.toggleFailed'), variant: 'danger' });
      return;
    }
    setRefreshKey((k) => k + 1);
  };

  // Handler buka modal bentrok (In-Screen Transparent Modal)
  const openConflictModal = (conflict: ConflictPair) => {
    setConflictModalData({
      courseName: conflict.occA.courseName ?? conflict.occA.title,
      existingTime: `${formatMinutesToTime(conflict.occA.startMin)}–${formatMinutesToTime(conflict.occA.endMin)}`,
      existingRoom: conflict.occA.room ?? 'Gedung C 2.04',
      incomingName: conflict.occB.courseName ?? conflict.occB.title,
      incomingTime: `${formatMinutesToTime(conflict.occB.startMin)}–${formatMinutesToTime(conflict.occB.endMin)}`,
      incomingRoom: conflict.occB.room ?? 'Gedung B 1.12',
      overlapMinutes: conflict.overlapMinutes.toString(),
      mode: 'info',
    });
    setConflictModalVisible(true);
  };

  // Handler navigasi minggu
  const navigateWeek = (offsetDays: number) => {
    const current = new Date(selectedDate + 'T00:00:00Z');
    const target = new Date(current.getTime() + offsetDays * 86_400_000);
    setSelectedDate(target.toISOString().split('T')[0]!);
  };

  const jumpToToday = () => {
    setSelectedDate(localTodayStr(Date.now()));
  };

  // Group occurrences berdasarkan jam mulai
  const occurrencesByHour = useMemo(() => {
    const map = new Map<number, CalendarOccurrence[]>();
    for (const h of TIMELINE_HOURS) {
      map.set(h, []);
    }

    if (filterKind === 'TASK') {
      return map;
    }

    for (const occ of viewData.dayOccurrences) {
      const startHour = Math.floor(occ.startMin / 60);
      const list = map.get(startHour);
      if (list) {
        list.push(occ);
      } else {
        map.set(startHour, [occ]);
      }
    }
    return map;
  }, [viewData.dayOccurrences, filterKind]);

  // Jumlah item yang benar-benar tampil di timeline (agenda + tugas) setelah filter
  const visibleItemCount = useMemo(() => {
    let total = 0;
    occurrencesByHour.forEach((list) => {
      total += list.length;
    });
    tasksByHour.forEach((list) => {
      total += list.length;
    });
    return total;
  }, [occurrencesByHour, tasksByHour]);
  const activeFilterKey = FILTER_ITEMS.find((f) => f.key === filterKind)?.labelKey;
  const activeFilterLabel = activeFilterKey ? t(activeFilterKey) : '';

  // Interpolasi Header Compact saat Scroll
  const headerPaddingVertical = scrollY.interpolate({
    inputRange: [0, 35],
    outputRange: [14, 8],
    extrapolate: 'clamp',
  });

  const headerBorderOpacity = scrollY.interpolate({
    inputRange: [0, 35],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* 1. App Header Sticky & Compact on Scroll */}
      <Animated.View
        style={[
          styles.header,
          {
            borderBottomColor: headerBorderOpacity.interpolate({
              inputRange: [0, 35],
              outputRange: ['transparent', THEME.colors.ink],
            }),
          },
        ]}
      >
        <View style={styles.headerLeft}>
          <View style={styles.headerDot} />
          <Text style={styles.headerTitle}>{t('calendar.title')}</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            style={({ pressed }) => [
              styles.compactIconButton,
              isSearchOpen && { backgroundColor: THEME.colors.primary },
              pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
            ]}
            hitSlop={8}
            onPress={() => setIsSearchOpen((prev) => !prev)}
            accessibilityRole="button"
            accessibilityLabel={t('calendar.searchLabel')}
          >
            <Search size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>
          <Pressable
            style={({ pressed }) => [
              styles.compactIconButton,
              pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
            ]}
            hitSlop={8}
            onPress={() => setIsNotifModalOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={t('home.notifLabel')}
          >
            <Bell size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>
          <Pressable
            style={({ pressed }) => [
              styles.compactIconButton,
              pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
            ]}
            hitSlop={8}
            onPress={() => router.push('/settings')}
            accessibilityRole="button"
            accessibilityLabel={t('home.settingsLabel')}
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

      <Animated.ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
      >
        {/* 2. Month Selector & Header Controls */}
        <View style={styles.monthControlsRow}>
          <View style={styles.monthLeft}>
            <Pressable
              style={styles.monthBadge}
              onPress={() => setIsCalendarExpanded((prev) => !prev)}
              accessibilityRole="button"
              accessibilityLabel={t('calendar.toggleMonthA11y')}
            >
              <CalendarIcon size={16} color={THEME.colors.ink} strokeWidth={2.5} />
              <Text style={styles.monthText}>{viewData.monthTitle}</Text>
              <ChevronDown
                size={14}
                color={THEME.colors.ink}
                strokeWidth={2.5}
                style={{
                  transform: [{ rotate: isCalendarExpanded ? '180deg' : '0deg' }],
                }}
              />
            </Pressable>
            <View style={styles.navButtonGroup}>
              <Pressable
                style={({ pressed }) => [
                  styles.navButton,
                  pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                ]}
                onPress={() => navigateWeek(-7)}
                accessibilityLabel={t('calendar.prevWeek')}
              >
                <ChevronLeft size={18} color={THEME.colors.ink} strokeWidth={2.5} />
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.navButton,
                  pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                ]}
                onPress={() => navigateWeek(7)}
                accessibilityLabel={t('calendar.nextWeek')}
              >
                <ChevronRight size={18} color={THEME.colors.ink} strokeWidth={2.5} />
              </Pressable>
            </View>
          </View>

          <View style={styles.monthRight}>
            <Pressable
              style={({ pressed }) => [
                styles.tuneButton,
                pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              onPress={() => setIsBreakConfigModalOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={t('calendar.breakSettings', { defaultValue: 'Pengaturan jeda istirahat' })}
            >
              <MoreHorizontal size={18} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.todayButton,
                pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              onPress={jumpToToday}
              accessibilityLabel={t('calendar.todayA11y')}
            >
              <Text style={styles.todayButtonText}>{t('calendar.today')}</Text>
            </Pressable>
          </View>
        </View>

        {/* 3. Kalender: Mode Expand Bulanan vs Strip 7-Hari */}
        {isCalendarExpanded ? (
          <View style={styles.monthExpandedCard}>
            <View style={styles.monthWeekdayRow}>
              {daysShort().map((wd, wdIdx) => (
                <Text
                  key={wd}
                  style={[
                    styles.monthWeekdayHeader,
                    wdIdx === 6 && { color: THEME.colors.coral },
                  ]}
                >
                  {wd}
                </Text>
              ))}
            </View>
            <View style={styles.monthDaysGrid}>
              {viewData.monthMatrix.map((cell) => {
                const isSelected = cell.date === selectedDate;
                const isToday = cell.date === localTodayStr(Date.now());
                // Minggu bulan ini = merah penuh; bila hari ini: latar putih, tanggal merah.
                const isSunday = cell.isSunday && cell.isCurrentMonth;
                const isSundayToday = isSunday && isToday;
                const ind = viewData.monthIndicators[cell.date];

                return (
                  <Pressable
                    key={cell.date}
                    onPress={() => {
                      setSelectedDate(cell.date);
                      setIsCalendarExpanded(false);
                    }}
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
                    >
                      {cell.dayNumber}
                    </Text>
                    {/* Multi-dot category indicator */}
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

            {/* Context Summary Strip */}
            <View style={styles.monthSelectedSummary}>
              <View style={styles.monthSummaryLeft}>
                <Text style={styles.monthSummaryDate}>{formatDateIndoShort(selectedDate)}</Text>
                <Text style={styles.monthSummaryCount}>
                  {viewData.dayOccurrences.length > 0
                    ? t('calendar.todayCount', { count: viewData.dayOccurrences.length })
                    : t('calendar.freeAgenda')}
                </Text>
              </View>
              <Pressable
                onPress={() => setIsCalendarExpanded(false)}
                style={styles.monthCollapseBtn}
                accessibilityRole="button"
                accessibilityLabel={t('calendar.closeMonthA11y')}
              >
                <Text style={styles.monthCollapseBtnText}>{t('calendar.closeMonth')}</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={styles.dayStripContainer}>
            <View style={styles.dayStripGrid}>
              {viewData.weekDays.map((day) => {
                const isSelected = day.isoDate === selectedDate;
                const isSunday = isoWeekday(day.isoDate) === 7;
                // Minggu = kartu merah penuh; bila Minggu adalah hari ini: latar putih, tanggal merah.
                const isSundayToday = isSunday && day.isoDate === localTodayStr(Date.now());

                const cellStyle = isSundayToday
                  ? isSelected
                    ? styles.dayStripCellSundayTodaySelected
                    : styles.dayStripCellSundayToday
                  : isSunday
                    ? isSelected
                      ? styles.dayStripCellSundaySelected
                      : styles.dayStripCellSunday
                    : isSelected
                      ? styles.dayStripCellSelected
                      : styles.dayStripCellInactive;

                const nameStyle = isSundayToday
                  ? styles.dayNameTextSundayToday
                  : isSunday
                    ? styles.dayNameTextSunday
                    : isSelected
                      ? styles.dayNameTextSelected
                      : styles.dayNameText;

                const numStyle = isSundayToday
                  ? styles.dayNumberTextSundayToday
                  : isSunday
                    ? styles.dayNumberTextSunday
                    : isSelected
                      ? styles.dayNumberTextSelected
                      : styles.dayNumberText;

                return (
                  <Pressable
                    key={day.isoDate}
                    onPress={() => setSelectedDate(day.isoDate)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    accessibilityLabel={t('calendar.dayA11y', {
                      name: day.dayName,
                      num: day.dayNumber,
                      suffix: day.hasConflict
                        ? t('calendar.daySuffixConflict')
                        : day.dotCount > 0
                          ? t('calendar.daySuffixCount', { count: day.dotCount })
                          : t('calendar.daySuffixNone'),
                    })}
                    style={({ pressed }) => [
                      styles.dayStripCell,
                      cellStyle,
                      pressed && !isSelected && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                    ]}
                  >
                    <Text style={nameStyle}>{day.dayName}</Text>
                    <Text style={numStyle}>{day.dayNumber}</Text>

                    {/* Dot indicators */}
                    <View style={styles.dotRow}>
                      {day.dotCount > 0 ? (
                        Array.from({ length: Math.min(day.dotCount, 2) }).map((_, i) => (
                          <View
                            key={i}
                            style={[
                              styles.dot,
                              day.hasConflict && i === 1 && (!isSunday || isSundayToday)
                                ? styles.dotConflict
                                : isSunday
                                  ? isSundayToday
                                    ? styles.dotSundayToday
                                    : styles.dotSunday
                                  : isSelected
                                    ? styles.dotSelected
                                    : styles.dotNormal,
                            ]}
                          />
                        ))
                      ) : (
                        <View style={[styles.dot, styles.dotEmpty]} />
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* 4. Segmented Control Filter Tabs (Pas di Layar, Tanpa Scroll Horizontal) */}
        <View style={styles.tabsContainer} accessibilityRole="tablist">
          {FILTER_ITEMS.map((item) => {
            const isActive = filterKind === item.key;
            const count = filterCounts[item.key] ?? 0;
            return (
              <Pressable
                key={item.key}
                onPress={() => setFilterKind(item.key)}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={t('calendar.filterA11y', { label: t(item.labelKey), count })}
                style={({ pressed }) => [
                  styles.tabButton,
                  isActive && styles.tabButtonActive,
                  pressed && !isActive && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                ]}
              >
                <Text
                  style={[
                    styles.tabText,
                    isActive && styles.tabTextActive,
                  ]}
                  numberOfLines={1}
                >
                  {t(item.labelKey)} ({count})
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* 5. Agenda Conflict Warning Card (Hanya muncul jika ada bentrok) */}
        {viewData.conflicts.length > 0 && filterKind !== 'TASK' && (
          <Pressable
            style={({ pressed }) => [
              styles.alertContainer,
              pressed && isTactileEnabled() && { transform: [{ translateX: 2 }, { translateY: 2 }] },
            ]}
            onPress={() => openConflictModal(viewData.conflicts[0]!)}
            accessibilityLabel={t('calendar.conflictA11y')}
          >
            <View style={styles.alertCard}>
              <View style={styles.alertLeft}>
                <View style={styles.alertIconBox}>
                  <AlertTriangle size={18} color={THEME.colors.coral} strokeWidth={2.5} />
                </View>
                <View style={styles.alertTextGroup}>
                  <Text style={styles.alertTitle}>
                    {t('calendar.conflictTitle', { count: viewData.conflicts.length })}
                  </Text>
                  <Text style={styles.alertSubtitle}>
                    {viewData.conflictSummary}
                  </Text>
                </View>
              </View>
              <View style={styles.alertBadge}>
                <Text style={styles.alertBadgeText}>{t('calendar.conflictBadge')}</Text>
              </View>
            </View>
          </Pressable>
        )}

        {/* 6. Hourly Timeline Grid (Selalu Tampil untuk Menampung Aktivitas Pribadi & Kuliah) */}
        <View style={styles.timelineSection}>
          {TIMELINE_HOURS.map((hour) => {
              const hourFormatted = `${hour.toString().padStart(2, '0')}:00`;
              const occsInHour = occurrencesByHour.get(hour) ?? [];
              const tasksInHour = tasksByHour.get(hour) ?? [];
              const isFriday = isoWeekday(selectedDate) === 5;
              const effectiveBreakStart =
                isFriday && breakSettings.fridaySpecialEnabled
                  ? breakSettings.fridayStartMin
                  : breakSettings.startMin;
              const effectiveBreakEnd =
                isFriday && breakSettings.fridaySpecialEnabled
                  ? breakSettings.fridayEndMin
                  : breakSettings.endMin;
              const isBreakHour = hour === Math.floor(effectiveBreakStart / 60);

              // Indikator Garis Merah Real-Time
              const isThisHour = isBeforeTimeline
                ? hour === TIMELINE_START_HOUR
                : isCurrentDay && hour === currentHour;
              const minuteProgress = isBeforeTimeline
                ? 0
                : Math.min(Math.max(currentMinute / 60, 0), 0.96);
              const nowTopOffset = Math.round(minuteProgress * 65);

              return (
                <View key={hour} style={styles.timelineRow}>
                  {/* Kolom Jam */}
                  <View style={styles.hourLabelCol}>
                    <Text style={styles.hourText}>{hourFormatted}</Text>
                  </View>

                  {/* Kolom Garis & Konten */}
                  <View style={styles.hourContentCol}>
                    <View style={styles.hourDividerLine} />

                  {/* Indikator Waktu Sekarang Bergerak Sesuai Menit Real-Time */}
                  {isThisHour && (
                    <View style={[styles.nowIndicatorRow, { marginTop: nowTopOffset }]}>
                      <View style={styles.nowDot} />
                      <View style={styles.nowLine} />
                      <View style={styles.nowBadge}>
                        <Text style={styles.nowBadgeText}>{t('calendar.nowBadge', { time: currentTimeString })}</Text>
                      </View>
                    </View>
                  )}

                  {/* Jeda Istirahat / Ishoma Dinamis */}
                  {isBreakHour && breakSettings.enabled && filterKind !== 'TASK' && (
                    <Pressable
                      style={styles.ishomaBanner}
                      onPress={() => setIsBreakConfigModalOpen(true)}
                      accessibilityRole="button"
                      accessibilityLabel={t('calendar.breakA11y', { label: displayBreakLabel(breakSettings.label) })}
                    >
                      <Utensils size={14} color={THEME.colors.ink} strokeWidth={2} />
                      <Text style={styles.ishomaText}>
                        {displayBreakLabel(breakSettings.label).toUpperCase()} ({formatMinutesToTime(effectiveBreakStart)} - {formatMinutesToTime(effectiveBreakEnd)})
                      </Text>
                    </Pressable>
                  )}

                  {/* Tugas Bertenggat di Jam Ini */}
                  {tasksInHour.map((task) => {
                    const isDone = task.status === 'DONE';
                    const countdown = calculateCountdown(task.dueAt, currentTime.getTime());
                    const taskDueTime = task.dueAt
                      ? new Date(task.dueAt).toLocaleTimeString(getLocaleTag(), {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : t('home.today');

                    return (
                      <Pressable
                        key={`task-${task.id}`}
                        style={({ pressed }) => [
                          styles.timelineTaskCard,
                          isDone && styles.timelineTaskDone,
                          pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                        ]}
                        onPress={() => setSelectedTask(task)}
                        accessibilityRole="button"
                        accessibilityLabel={t('home.taskA11y', { title: task.title })}
                      >
                        <View style={styles.timelineTaskTopRow}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', flex: 1 }}>
                            {task.courseName && (
                              <Badge
                                label={task.courseName}
                                variant={(task.courseColorKey ?? 'periwinkle') as any}
                                size="sm"
                              />
                            )}
                            <View
                              style={[
                                styles.timelineTaskDueTag,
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
                              <Text style={styles.timelineTaskDueText}>{countdown.text}</Text>
                            </View>
                          </View>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                            <Clock size={11} color={THEME.colors.ink} strokeWidth={2} />
                            <Text style={styles.timelineTaskDueText}>{taskDueTime}</Text>
                          </View>
                        </View>

                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                          <Checkbox
                            checked={isDone}
                            onToggle={() => handleToggleTask(task)}
                            accessibilityLabel={t('calendar.markDoneA11y', { title: task.title })}
                          />
                          <Text
                            numberOfLines={2}
                            style={[
                              styles.timelineTaskTitle,
                              isDone && styles.timelineTaskTitleDone,
                            ]}
                          >
                            {task.title}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}

                  {/* Event Cards dalam jam ini */}
                  {occsInHour.map((occ) => {
                    return (
                      <View key={occ.id} style={styles.eventCardWrapper}>
                        {occ.isCancelled ? (
                          // Card Dibatalkan (Strikethrough) - Tekan untuk membuka modal pulihkan jadwal
                          <Pressable
                            style={({ pressed }) => [
                              styles.cancelledCard,
                              pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                            ]}
                            onPress={() => {
                              setSelectedSessionOcc(occ);
                              setIsSessionModalOpen(true);
                            }}
                            accessibilityRole="button"
                            accessibilityLabel={t('calendar.cancelledA11y', { title: occ.title })}
                          >
                            <View style={styles.cardHeader}>
                              <View style={styles.cancelledBadge}>
                                <CalendarOff size={14} color={THEME.colors.ink} strokeWidth={2.5} />
                                <Text style={styles.cancelledBadgeText}>{t('calendar.cancelledBadge')}</Text>
                              </View>
                              <View style={styles.timeTag}>
                                <Clock size={12} color={THEME.colors.ink} strokeWidth={2} />
                                <Text style={styles.timeTagTextCancelled}>
                                  {formatMinutesToTime(occ.startMin)} - {formatMinutesToTime(occ.endMin)}
                                </Text>
                              </View>
                            </View>

                            <Text style={styles.cancelledCardTitle}>
                              {occ.title}
                            </Text>

                            {occ.exceptionNote ? (
                              <Text style={styles.cancelledNote}>
                                {occ.exceptionNote}
                              </Text>
                            ) : null}

                            <View style={styles.cardFooter}>
                              <View style={styles.footerItem}>
                                <MapPin size={14} color={THEME.colors.ink} strokeWidth={2} />
                                <Text style={styles.footerTextCancelled}>
                                  {occ.room ?? t('calendar.roomUnset')}
                                </Text>
                              </View>
                              {occ.lecturer && (
                                <View style={styles.footerItem}>
                                  <User size={14} color={THEME.colors.ink} strokeWidth={2} />
                                  <Text style={styles.footerText}>
                                    {occ.lecturer}
                                  </Text>
                                </View>
                              )}
                            </View>
                          </Pressable>
                        ) : occ.isConflicted ? (
                          // Card Bentrok (Coral Tinted) - Tekan untuk membuka modal bentrok
                          <Pressable
                            style={({ pressed }) => [
                              styles.conflictedCard,
                              pressed && isTactileEnabled() && { transform: [{ translateX: 2 }, { translateY: 2 }] },
                            ]}
                            onPress={() => {
                              const pair = viewData.conflicts.find(
                                (c) => c.occA.id === occ.id || c.occB.id === occ.id
                              );
                              if (pair) {
                                openConflictModal(pair);
                              }
                            }}
                            accessibilityLabel={t('calendar.conflictCardA11y', { title: occ.title })}
                          >
                            <View style={styles.cardHeader}>
                              <View style={styles.conflictBadge}>
                                <AlertTriangle size={12} color={THEME.colors.surface} strokeWidth={2.5} />
                                <Text style={styles.conflictBadgeText}>{t('calendar.conflictBadge')}</Text>
                              </View>
                              <View style={styles.timeTag}>
                                <Clock size={12} color={THEME.colors.coral} strokeWidth={2} />
                                <Text style={styles.timeTagTextConflict}>
                                  {formatMinutesToTime(occ.startMin)} - {formatMinutesToTime(occ.endMin)}
                                </Text>
                              </View>
                            </View>

                            <View style={styles.conflictOverlapRow}>
                              <View style={styles.overlapPill}>
                                <Text style={styles.overlapPillText}>
                                  {t('calendar.overlap', { count: viewData.conflicts.find((c) => c.occA.id === occ.id || c.occB.id === occ.id)?.overlapMinutes ?? 0 })}
                                </Text>
                              </View>
                            </View>

                            <Text style={styles.conflictedCardTitle}>
                              {occ.title}
                            </Text>

                            {occ.conflictDetails ? (
                              <Text style={styles.conflictDetailsText}>
                                {occ.conflictDetails}
                              </Text>
                            ) : null}

                            <View style={styles.cardFooterConflict}>
                              <View style={styles.footerItem}>
                                <MapPin size={14} color={THEME.colors.ink} strokeWidth={2} />
                                <Text style={styles.footerText}>
                                  {occ.room ?? t('calendar.roomUnset')}
                                </Text>
                              </View>
                              {occ.lecturer && (
                                <View style={styles.footerItem}>
                                  <User size={14} color={THEME.colors.ink} strokeWidth={2} />
                                  <Text style={styles.footerText}>
                                    {occ.lecturer}
                                  </Text>
                                </View>
                              )}
                            </View>
                          </Pressable>
                        ) : (
                          // Normal Schedule Card / Personal Activity Card
                          <Pressable
                            style={({ pressed }) => [
                              styles.normalCard,
                              {
                                backgroundColor: occ.courseId
                                  ? (THEME.colors.course[
                                      (occ.courseColorKey as keyof typeof THEME.colors.course) ??
                                        'periwinkle'
                                    ] ?? THEME.colors.periwinkle)
                                  : THEME.colors.surface,
                              },
                              pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                            ]}
                            onPress={() => {
                              if (occ.courseId) {
                                // Kartu akademik: buka popup pengaturan sesi
                                setSelectedSessionOcc(occ);
                                setIsSessionModalOpen(true);
                              } else {
                                // Kartu personal (tanpa courseId): accordion expand detail
                                setExpandedOccId((prev) => (prev === occ.id ? null : occ.id));
                              }
                            }}
                            accessibilityRole="button"
                            accessibilityLabel={
                              occ.courseId
                                ? t('calendar.sessionA11y', { title: occ.title })
                                : t('calendar.personalA11y', { title: occ.title })
                            }
                          >
                            <View style={styles.cardHeader}>
                              {occ.courseId ? (
                                <View style={styles.codeBadge}>
                                  <Text style={styles.codeBadgeText}>
                                    {occ.courseCode
                                      ? `${occ.courseCode} · ${occ.kind === 'PRACTICUM' ? t('calendar.practicumLab') : t('calendar.lecture')}`
                                      : occ.title}
                                  </Text>
                                </View>
                              ) : (
                                <View style={styles.personalBadge}>
                                  <User size={12} color={THEME.colors.ink} strokeWidth={2.5} />
                                  <Text style={styles.personalBadgeText}>{t('calendar.personalBadge')}</Text>
                                </View>
                              )}
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                <View style={styles.timeTag}>
                                  <Clock size={12} color={THEME.colors.ink} strokeWidth={2} />
                                  <Text style={styles.timeTagText}>
                                    {formatMinutesToTime(occ.startMin)} - {formatMinutesToTime(occ.endMin)}
                                  </Text>
                                </View>
                                {occ.courseId ? (
                                  <ChevronRight size={16} color={THEME.colors.ink} strokeWidth={2.5} />
                                ) : (
                                  <ChevronDown
                                    size={16}
                                    color={THEME.colors.ink}
                                    strokeWidth={2.5}
                                    style={expandedOccId === occ.id ? { transform: [{ rotate: '180deg' }] } : undefined}
                                  />
                                )}
                              </View>
                            </View>

                            <Text style={styles.cardTitle}>{occ.title}</Text>

                            <View style={styles.cardFooter}>
                              <View style={styles.footerItem}>
                                <MapPin size={14} color={THEME.colors.ink} strokeWidth={2} />
                                <Text style={styles.footerTextBold}>
                                  {occ.room ?? t('calendar.roomUnset')}
                                </Text>
                              </View>
                              {occ.lecturer && (
                                <View style={styles.footerItem}>
                                  <User size={14} color={THEME.colors.ink} strokeWidth={2} />
                                  <Text style={styles.footerText}>
                                    {occ.lecturer}
                                  </Text>
                                </View>
                              )}
                            </View>

                            {/* Seksi Expand Accordion: Detail lengkap kartu non-matkul */}
                            {!occ.courseId && expandedOccId === occ.id && (
                              <View style={styles.occExpandSection}>
                                {occ.category && (
                                  <Text style={styles.occCategoryText}>
                                    {t('calendar.category', {
                                      name:
                                        occ.category === 'ORGANIZATION'
                                          ? t('calendar.catOrg')
                                          : occ.category === 'SELF_STUDY'
                                            ? t('calendar.catSelf')
                                            : occ.category === 'COMMITTEE'
                                              ? t('calendar.catCommittee')
                                              : t('calendar.catPersonal'),
                                    })}
                                  </Text>
                                )}
                                {occ.notes ? (
                                  <Text style={styles.occExpandText}>{occ.notes}</Text>
                                ) : (
                                  <Text style={styles.occExpandText}>
                                    {t('calendar.noNotes')}
                                  </Text>
                                )}
                              </View>
                            )}
                          </Pressable>
                        )}
                      </View>
                    );
                  })}
                </View>
              </View>
            );
          })}
        </View>

        {/* Empty state informatif di bagian bawah timeline bila hari ini bersih dari agenda */}
        {visibleItemCount === 0 && (
          <View style={styles.emptyContainer}>
            <Card style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>
                {filterKind === 'ALL'
                  ? t('calendar.emptyAllTitle')
                  : t('calendar.emptyFilterTitle', { label: activeFilterLabel.toLowerCase() })}
              </Text>
              <Text style={styles.emptySubtitle}>
                {filterKind === 'ALL'
                  ? t('calendar.emptyAllSub')
                  : t('calendar.emptyFilterSub')}
              </Text>
            </Card>
          </View>
        )}
      </Animated.ScrollView>

      {/* Modal Pengaturan Alarm & Notifikasi */}
      <NotificationSettingsModal
        visible={isNotifModalOpen}
        onClose={() => setIsNotifModalOpen(false)}
      />

      {/* Modal Detail Tugas */}
      <TaskDetailModal
        task={selectedTask}
        visible={selectedTask !== null}
        onClose={() => setSelectedTask(null)}
        onToggleDone={(t) => {
          handleToggleTask(t);
          setSelectedTask(null);
        }}
        onTaskUpdated={() => setRefreshKey((k) => k + 1)}
      />

      {/* Modal Peringatan Bentrok In-Screen (Transparan di atas Kalender) */}
      <ConflictWarningModal
        visible={conflictModalVisible}
        data={conflictModalData}
        onClose={() => setConflictModalVisible(false)}
      />

      {/* Modal Pengaturan Sesi Kelas / Pembatalan */}
      <ClassSessionActionModal
        visible={isSessionModalOpen}
        occurrence={selectedSessionOcc}
        onClose={() => {
          setIsSessionModalOpen(false);
          setSelectedSessionOcc(null);
        }}
        onRefresh={() => {
          // Isi modal adalah salinan sesi lama; tutup agar tidak menampilkan status basi.
          setRefreshKey((k) => k + 1);
          setIsSessionModalOpen(false);
          setSelectedSessionOcc(null);
        }}
        onNavigateToCourse={(courseId) => {
          router.push({
            pathname: '/course/[id]',
            params: { id: courseId },
          });
        }}
      />
      {/* Modal Pengaturan Jeda Istirahat / Ishoma */}
      <BreakConfigModal
        visible={isBreakConfigModalOpen}
        onClose={() => setIsBreakConfigModalOpen(false)}
        onUpdated={() => {
          setBreakSettingsState(getBreakSettings());
          setRefreshKey((k) => k + 1);
        }}
      />
      {alertElement}
    </SafeAreaView>
  );
}
