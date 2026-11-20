import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  Animated,
  AppState,
  DeviceEventEmitter,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import {
  Calendar as CalendarIcon,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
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
import { THEME } from '../../theme/tokens.ts';
import { Card } from '../../components/ui/Card.tsx';
import { Checkbox } from '../../components/ui/Checkbox.tsx';
import { Badge } from '../../components/ui/Badge.tsx';
import { Input } from '../../components/ui/Input.tsx';
import { KawalConfirmModal } from '../../components/ui/KawalConfirmModal.tsx';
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
import { styles } from './calendar.styles.ts';

const TIMELINE_START_HOUR = 7;
const TIMELINE_HOURS = [TIMELINE_START_HOUR, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];

type FilterKey = EventKind | 'ALL' | 'TASK';

const FILTER_ITEMS: { key: FilterKey; label: string }[] = [
  { key: 'ALL', label: 'Semua' },
  { key: 'LECTURE', label: 'Kuliah' },
  { key: 'PRACTICUM', label: 'Praktik' },
  { key: 'EXAM', label: 'Ujian' },
  { key: 'TASK', label: 'Tugas' },
];

export default function CalendarScreen() {
  const router = useRouter();
  // Default tanggal: hari ini menurut perangkat
  const [selectedDate, setSelectedDate] = useState<string>(() => localTodayStr(Date.now()));
  const [filterKind, setFilterKind] = useState<FilterKey>('ALL');
  const [refreshKey, setRefreshKey] = useState<number>(0);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [isNoSearchModalOpen, setIsNoSearchModalOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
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

    const cleanQuery = searchQuery.trim().toLowerCase();
    const dayTasks = tasks.filter((t) => {
      if (!t.dueAt || t.deletedAt) return false;
      if (cleanQuery) {
        const course = t.courseId ? courseMap.get(t.courseId) : undefined;
        const match =
          t.title.toLowerCase().includes(cleanQuery) ||
          (course?.name && course.name.toLowerCase().includes(cleanQuery));
        if (!match) return false;
      }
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
  }, [tasks, selectedDate, filterKind, courseMap, searchQuery]);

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
      Alert.alert('Gagal Memperbarui', err?.message || 'Tidak dapat mengubah status tugas.');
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

    const cleanQuery = searchQuery.trim().toLowerCase();
    for (const occ of viewData.dayOccurrences) {
      if (cleanQuery) {
        const match =
          (occ.courseName && occ.courseName.toLowerCase().includes(cleanQuery)) ||
          (occ.room && occ.room.toLowerCase().includes(cleanQuery)) ||
          (occ.lecturer && occ.lecturer.toLowerCase().includes(cleanQuery));
        if (!match) continue;
      }
      const startHour = Math.floor(occ.startMin / 60);
      const list = map.get(startHour);
      if (list) {
        list.push(occ);
      } else {
        map.set(startHour, [occ]);
      }
    }
    return map;
  }, [viewData.dayOccurrences, filterKind, searchQuery]);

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
          <Text style={styles.headerTitle}>Agenda</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            style={({ pressed }) => [
              styles.compactIconButton,
              isSearchOpen && { backgroundColor: THEME.colors.primary },
              allSemesterEvents.length === 0 && styles.compactIconButtonDisabled,
              pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
            ]}
            hitSlop={8}
            onPress={() => {
              if (allSemesterEvents.length === 0) {
                setIsNoSearchModalOpen(true);
                return;
              }
              setIsSearchOpen((prev) => !prev);
              if (isSearchOpen) setSearchQuery('');
            }}
            accessibilityRole="button"
            accessibilityLabel="Cari agenda atau jadwal"
          >
            <Search
              size={18}
              color={allSemesterEvents.length === 0 ? THEME.colors.muted : THEME.colors.ink}
              strokeWidth={2.5}
            />
          </Pressable>
          <Pressable
            style={({ pressed }) => [
              styles.compactIconButton,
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
              styles.compactIconButton,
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
      </Animated.View>

      {isSearchOpen && (
        <View style={styles.searchBarContainer}>
          <Input
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Cari jadwal, agenda, atau matkul..."
            leftIcon={<Search size={18} color={THEME.colors.ink} strokeWidth={2.5} />}
            onClear={() => setSearchQuery('')}
            autoFocus
            accessibilityLabel="Cari agenda"
          />
        </View>
      )}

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
              accessibilityLabel="Perluas atau ciutkan kalender bulanan"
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
                  pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                ]}
                onPress={() => navigateWeek(-7)}
                accessibilityLabel="Minggu Sebelumnya"
              >
                <ChevronLeft size={18} color={THEME.colors.ink} strokeWidth={2.5} />
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.navButton,
                  pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                ]}
                onPress={() => navigateWeek(7)}
                accessibilityLabel="Minggu Berikutnya"
              >
                <ChevronRight size={18} color={THEME.colors.ink} strokeWidth={2.5} />
              </Pressable>
            </View>
          </View>

          <View style={styles.monthRight}>
            <Pressable
              style={({ pressed }) => [
                styles.todayButton,
                pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              onPress={jumpToToday}
              accessibilityLabel="Kembali ke Hari Ini"
            >
              <Text style={styles.todayButtonText}>Hari ini</Text>
            </Pressable>
          </View>
        </View>

        {/* 3. Kalender: Mode Expand Bulanan vs Strip 7-Hari */}
        {isCalendarExpanded ? (
          <View style={styles.monthExpandedCard}>
            <View style={styles.monthWeekdayRow}>
              {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((wd) => (
                <Text
                  key={wd}
                  style={[
                    styles.monthWeekdayHeader,
                    wd === 'Min' && { color: THEME.colors.coral },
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
                const isSunday = cell.isSunday;
                const ind = viewData.monthIndicators[cell.date];

                return (
                  <Pressable
                    key={cell.date}
                    onPress={() => {
                      setSelectedDate(cell.date);
                      setIsCalendarExpanded(false);
                    }}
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
                    ? `• ${viewData.dayOccurrences.length} Kegiatan Hari Ini`
                    : '• Bebas Agenda'}
                </Text>
              </View>
              <Pressable
                onPress={() => setIsCalendarExpanded(false)}
                style={styles.monthCollapseBtn}
                accessibilityRole="button"
                accessibilityLabel="Tutup kalender bulanan"
              >
                <Text style={styles.monthCollapseBtnText}>Tutup ^</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={styles.dayStripContainer}>
            <View style={styles.dayStripGrid}>
              {viewData.weekDays.map((day) => {
                const isSelected = day.isoDate === selectedDate;
                const isSunday = isoWeekday(day.isoDate) === 7;

                const cellStyle = isSunday
                  ? isSelected
                    ? styles.dayStripCellSundaySelected
                    : styles.dayStripCellSunday
                  : isSelected
                    ? styles.dayStripCellSelected
                    : styles.dayStripCellInactive;

                const nameStyle = isSunday
                  ? isSelected
                    ? styles.dayNameTextSundaySelected
                    : styles.dayNameTextSunday
                  : isSelected
                    ? styles.dayNameTextSelected
                    : styles.dayNameText;

                const numStyle = isSunday
                  ? isSelected
                    ? styles.dayNumberTextSundaySelected
                    : styles.dayNumberTextSunday
                  : isSelected
                    ? styles.dayNumberTextSelected
                    : styles.dayNumberText;

                return (
                  <Pressable
                    key={day.isoDate}
                    onPress={() => setSelectedDate(day.isoDate)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    accessibilityLabel={`${day.dayName}, tanggal ${day.dayNumber}${day.hasConflict ? ', ada jadwal bentrok' : day.dotCount > 0 ? `, ${day.dotCount} agenda` : ', tidak ada agenda'}`}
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
                              day.hasConflict && i === 1
                                ? styles.dotConflict
                                : isSunday
                                  ? isSelected
                                    ? styles.dotSundaySelected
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
                accessibilityLabel={`Filter ${item.label} (${count})`}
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
                  {item.label} ({count})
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
              pressed && { transform: [{ translateX: 2 }, { translateY: 2 }] },
            ]}
            onPress={() => openConflictModal(viewData.conflicts[0]!)}
            accessibilityLabel="Peringatan jadwal bentrok"
          >
            <View style={styles.alertCard}>
              <View style={styles.alertLeft}>
                <View style={styles.alertIconBox}>
                  <AlertTriangle size={18} color={THEME.colors.coral} strokeWidth={2.5} />
                </View>
                <View style={styles.alertTextGroup}>
                  <Text style={styles.alertTitle}>
                    {viewData.conflicts.length} Jadwal Bentrok Terdeteksi
                  </Text>
                  <Text style={styles.alertSubtitle}>
                    {viewData.conflictSummary}
                  </Text>
                </View>
              </View>
              <View style={styles.alertBadge}>
                <Text style={styles.alertBadgeText}>BENTROK</Text>
              </View>
            </View>
          </Pressable>
        )}

        {/* 6. Hourly Timeline Grid atau Zero Data State */}
        {courses.length === 0 && allSemesterEvents.length === 0 ? (
          <View style={styles.zeroDataCard}>
            <View style={styles.zeroDataIconBox}>
              <CalendarIcon size={28} color={THEME.colors.ink} strokeWidth={2.5} />
            </View>
            <Text style={styles.zeroDataTitle}>Belum Ada Agenda Semester</Text>
            <Text style={styles.zeroDataSubtitle}>
              Semester {activeSemester?.name ?? 'aktif'} belum memiliki jadwal kuliah, tugas, atau kegiatan pribadi.
            </Text>
            <Pressable
              onPress={() => router.push('/(tabs)/add')}
              style={styles.zeroDataCtaBtn}
              accessibilityRole="button"
              accessibilityLabel="Tambah Agenda Baru"
            >
              <Plus size={16} color={THEME.colors.ink} strokeWidth={2.5} />
              <Text style={styles.zeroDataCtaText}>Tambah Agenda Baru</Text>
            </Pressable>
          </View>
        ) : (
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
                        <Text style={styles.nowBadgeText}>{currentTimeString} SEKARANG</Text>
                      </View>
                    </View>
                  )}

                  {/* Jeda Istirahat / Ishoma Dinamis */}
                  {isBreakHour && breakSettings.enabled && filterKind !== 'TASK' && (
                    <Pressable
                      style={styles.ishomaBanner}
                      onPress={() => setIsBreakConfigModalOpen(true)}
                      accessibilityRole="button"
                      accessibilityLabel={`Pengaturan ${breakSettings.label}`}
                    >
                      <Utensils size={14} color={THEME.colors.ink} strokeWidth={2} />
                      <Text style={styles.ishomaText}>
                        {breakSettings.label.toUpperCase()} ({formatMinutesToTime(effectiveBreakStart)} - {formatMinutesToTime(effectiveBreakEnd)})
                      </Text>
                    </Pressable>
                  )}

                  {/* Tugas Bertenggat di Jam Ini */}
                  {tasksInHour.map((task) => {
                    const isDone = task.status === 'DONE';
                    const countdown = calculateCountdown(task.dueAt, currentTime.getTime());
                    const taskDueTime = task.dueAt
                      ? new Date(task.dueAt).toLocaleTimeString('id-ID', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : 'Hari ini';

                    return (
                      <Pressable
                        key={`task-${task.id}`}
                        style={({ pressed }) => [
                          styles.timelineTaskCard,
                          isDone && styles.timelineTaskDone,
                          pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                        ]}
                        onPress={() => setSelectedTask(task)}
                        accessibilityRole="button"
                        accessibilityLabel={`Tugas ${task.title}, ketuk untuk melihat detail`}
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
                            accessibilityLabel={`Tandai tugas ${task.title} selesai`}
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
                              pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                            ]}
                            onPress={() => {
                              setSelectedSessionOcc(occ);
                              setIsSessionModalOpen(true);
                            }}
                            accessibilityRole="button"
                            accessibilityLabel={`Jadwal dibatalkan: ${occ.title}, ketuk untuk opsi dan pemulihan`}
                          >
                            <View style={styles.cardHeader}>
                              <View style={styles.cancelledBadge}>
                                <CalendarOff size={14} color={THEME.colors.ink} strokeWidth={2.5} />
                                <Text style={styles.cancelledBadgeText}>DIBATALKAN</Text>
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
                                  {occ.room ?? 'Ruang belum ditentukan'}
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
                              pressed && { transform: [{ translateX: 2 }, { translateY: 2 }] },
                            ]}
                            onPress={() => {
                              const pair = viewData.conflicts.find(
                                (c) => c.occA.id === occ.id || c.occB.id === occ.id
                              );
                              if (pair) {
                                openConflictModal(pair);
                              }
                            }}
                            accessibilityLabel={`Jadwal bentrok ${occ.title}`}
                          >
                            <View style={styles.cardHeader}>
                              <View style={styles.conflictBadge}>
                                <AlertTriangle size={12} color={THEME.colors.surface} strokeWidth={2.5} />
                                <Text style={styles.conflictBadgeText}>BENTROK</Text>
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
                                  Tumpang tindih {viewData.conflicts.find((c) => c.occA.id === occ.id || c.occB.id === occ.id)?.overlapMinutes ?? 0} menit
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
                                  {occ.room ?? 'Ruang belum ditentukan'}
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
                              pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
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
                                ? `Jadwal ${occ.title}, buka opsi sesi`
                                : `Aktivitas pribadi ${occ.title}, buka rincian`
                            }
                          >
                            <View style={styles.cardHeader}>
                              {occ.courseId ? (
                                <View style={styles.codeBadge}>
                                  <Text style={styles.codeBadgeText}>
                                    {occ.courseCode
                                      ? `${occ.courseCode} · ${occ.kind === 'PRACTICUM' ? 'Praktikum Lab' : 'Kuliah'}`
                                      : occ.title}
                                  </Text>
                                </View>
                              ) : (
                                <View style={styles.personalBadge}>
                                  <User size={12} color={THEME.colors.ink} strokeWidth={2.5} />
                                  <Text style={styles.personalBadgeText}>PRIBADI</Text>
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
                                  {occ.room ?? 'Ruang belum ditentukan'}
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
                                    Kategori: {
                                      occ.category === 'ORGANIZATION'
                                        ? 'Organisasi / BEM'
                                        : occ.category === 'SELF_STUDY'
                                        ? 'Belajar Mandiri'
                                        : occ.category === 'COMMITTEE'
                                        ? 'Kepanitiaan'
                                        : 'Pribadi'
                                    }
                                  </Text>
                                )}
                                {occ.notes ? (
                                  <Text style={styles.occExpandText}>{occ.notes}</Text>
                                ) : (
                                  <Text style={styles.occExpandText}>
                                    Tidak ada catatan tambahan untuk agenda ini.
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
        )}

        {/* Empty state bila tidak ada agenda sama sekali hari ini (hanya jika semester sudah punya agenda) */}
        {(courses.length > 0 || allSemesterEvents.length > 0) && viewData.dayOccurrences.length === 0 && (
          <View style={styles.emptyContainer}>
            <Card style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>Tidak ada agenda kegiatan</Text>
              <Text style={styles.emptySubtitle}>
                Belum ada jadwal kuliah, tugas, atau kegiatan pribadi yang tercatat pada hari ini.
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
        onRefresh={() => setRefreshKey((k) => k + 1)}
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
      {/* Modal Peringatan: Pencarian Tidak Tersedia */}
      <KawalConfirmModal
        visible={isNoSearchModalOpen}
        title="Pencarian Tidak Tersedia"
        message="Belum ada jadwal kuliah atau kegiatan pada semester ini untuk dicari."
        variant="info"
        confirmLabel="Mengerti"
        onCancel={() => setIsNoSearchModalOpen(false)}
      />
    </SafeAreaView>
  );
}
