import React, { useState, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  BackHandler,
  ToastAndroid,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import {
  Search,
  Settings,
  AlertTriangle,
  ChevronDown,
  MapPin,
  Calendar as CalendarIcon,
} from 'lucide-react-native';
import { THEME } from '../../theme/tokens.ts';
import { Card, PressableCard } from '../../components/ui/Card.tsx';
import { Badge } from '../../components/ui/Badge.tsx';
import { Checkbox } from '../../components/ui/Checkbox.tsx';
import { Input } from '../../components/ui/Input.tsx';
import { toggleTaskDoneInDb } from '../../data/repositories/tasksRepo.ts';
import { searchAcademicEntities, SearchResultItem } from '../../data/repositories/searchRepo.ts';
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
import { localTodayStr } from '../../domain/time.ts';
import { styles } from './home.styles.ts';

export default function HomeScreen() {
  const router = useRouter();
  const lastBackPressRef = useRef<number>(0);

  // Search State
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return searchAcademicEntities(searchQuery);
  }, [searchQuery]);

  const [refreshKey, setRefreshKey] = useState<number>(0);

  // Re-query database & penanganan double-tap back untuk keluar aplikasi
  useFocusEffect(
    useCallback(() => {
      setRefreshKey((k) => k + 1);

      if (Platform.OS !== 'android') return;

      const onBackPress = () => {
        const now = Date.now();
        if (now - lastBackPressRef.current < 2000) {
          BackHandler.exitApp();
          return true;
        }
        lastBackPressRef.current = now;
        ToastAndroid.show('Tekan sekali lagi untuk keluar', ToastAndroid.SHORT);
        return true;
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [])
  );

  // Data beranda reaktif dari repository (Bulk Orchestrator)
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
      todayStr: localTodayStr(now),
      nowTime: now,
      currentMinutesInDay: nowDate.getHours() * 60 + nowDate.getMinutes(),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  const { todayOccurrences, overdueTasks, nearestTasks, weekDots } = viewData;
  const semester = getSemestersFromDb().find((s) => s.isActive);
  const todayStr = localTodayStr(Date.now());

  const toggleTask = (taskId: string, isDone: boolean) => {
    toggleTaskDoneInDb(taskId, isDone);
    setRefreshKey((k) => k + 1);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Header Beranda */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerDate}>
              {formatHomeDateHeader(Date.now())}
            </Text>
            <View style={styles.headerSubRow}>
              <Badge label={semester?.name ?? 'Semester 5'} variant="white" size="sm" />
              <Text style={styles.headerSubtitle}>
                {`Rencana Akademik · ${semester?.name ?? 'Semester 5'}`}
              </Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              style={[
                styles.iconButton,
                isSearchOpen && { backgroundColor: THEME.colors.primary },
              ]}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Cari jadwal atau tugas"
              onPress={() => setIsSearchOpen((prev) => !prev)}
            >
              <Search size={20} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
            <Pressable
              style={styles.iconButton}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Buka Pengaturan"
              onPress={() => router.push('/settings')}
            >
              <Settings size={20} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
          </View>
        </View>

        {/* Search Bar Section */}
        {isSearchOpen && (
          <View style={styles.searchContainer}>
            <Input
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Cari tugas, dosen, mata kuliah, atau ruangan..."
              leftIcon={<Search size={18} color={THEME.colors.ink} strokeWidth={2.5} />}
              onClear={() => setSearchQuery('')}
              autoFocus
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
                        if (item.type === 'task') {
                          router.push('/(tabs)/tasks');
                        } else if (item.type === 'course') {
                          router.push({
                            pathname: '/course-detail',
                            params: { courseId: item.id },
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
          </View>
        )}

        {/* 2. Overdue Banner (Tugas Terlambat) */}
        {overdueTasks.length > 0 && (
          <Card
            backgroundColor={THEME.colors.coral}
            style={styles.overdueCard}
          >
            <Pressable
              style={styles.overdueContent}
              accessibilityRole="button"
              accessibilityLabel={`${overdueTasks.length} tugas terlambat, tekan untuk melihat rincian`}
              onPress={() => router.push('/(tabs)/tasks')}
            >
              <View style={styles.overdueLeft}>
                <AlertTriangle size={20} color={THEME.colors.ink} strokeWidth={2.5} />
                <Text style={styles.overdueText}>{overdueTasks.length} tugas terlambat</Text>
              </View>
              <ChevronDown size={20} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
          </Card>
        )}

        {/* 3. Section: Hari ini */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Hari ini</Text>
            {todayOccurrences.length > 0 && (
              <Badge label={`${todayOccurrences.length} Kelas`} variant="white" size="sm" />
            )}
          </View>

          <View style={styles.timelineList}>
            {todayOccurrences.length === 0 ? (
              <Text style={styles.emptySearchText}>Tidak ada jadwal hari ini</Text>
            ) : (
              todayOccurrences.map((occ: HomeOccurrence) => (
                <View key={`${occ.eventId}-${occ.date}-${occ.startMin}`} style={styles.timelineRow}>
                  <View style={styles.timeColumn}>
                    <Text style={styles.timeStart}>{formatMinutesToTime(occ.startMin)}</Text>
                    <Text style={styles.timeEnd}>{formatMinutesToTime(occ.endMin)}</Text>
                  </View>
                  <View style={styles.cardColumn}>
                    <PressableCard style={styles.classCard}>
                      <View style={styles.chipsRow}>
                        {occ.courseName && (
                          <Badge
                            label={occ.courseName}
                            variant={(occ.courseColorKey ?? 'periwinkle') as 'periwinkle'}
                            size="sm"
                          />
                        )}
                        {occ.isOngoing && (
                          <Badge label="Sedang berlangsung" variant="yellow" size="sm" />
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

        {/* 4. Section: Tenggat Terdekat */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Tenggat terdekat</Text>
            <Text style={styles.sectionSubtitle}>Diurutkan berdasarkan urgensi</Text>
          </View>

          <View style={styles.tasksList}>
            {nearestTasks.length === 0 ? (
              <Text style={styles.emptySearchText}>Tidak ada tenggat aktif</Text>
            ) : (
              nearestTasks.map((task: HomeTaskItem) => {
                const isOverdue = task.dueAt < Date.now();
                return (
                  <PressableCard
                    key={task.id}
                    style={styles.taskCard}
                    onPress={() => toggleTask(task.id, true)}
                  >
                    <View style={styles.taskRow}>
                      <Checkbox
                        checked={false}
                        onToggle={() => toggleTask(task.id, true)}
                      />
                      <View style={styles.taskDetails}>
                        <Text style={styles.taskTitle}>{task.title}</Text>
                        <View style={styles.taskMetaRow}>
                          {task.courseName && (
                            <Badge
                              label={task.courseName}
                              variant={(task.courseColorKey ?? 'periwinkle') as 'periwinkle'}
                              size="sm"
                            />
                          )}
                          {isOverdue ? (
                            <Badge
                              label={formatTaskDueDate(task.dueAt, task.dueHasTime)}
                              variant="coral"
                              size="sm"
                            />
                          ) : (
                            <Text style={styles.taskDueText}>
                              {formatTaskDueDate(task.dueAt, task.dueHasTime)}
                            </Text>
                          )}
                        </View>
                      </View>
                    </View>
                  </PressableCard>
                );
              })
            )}
          </View>
        </View>

        {/* 5. Section: Minggu ini (Ringkasan 7 Hari) */}
        <View style={styles.section}>
          <Card style={styles.weekCard}>
            <View style={styles.weekHeader}>
              <View style={styles.weekHeaderLeft}>
                <CalendarIcon size={18} color={THEME.colors.ink} strokeWidth={2.5} />
                <Text style={styles.weekTitle}>Minggu ini</Text>
              </View>
              <Text style={styles.weekRange}>
                {formatWeekRange(Object.keys(weekDots)[0] ?? todayStr, Object.keys(weekDots).at(-1) ?? todayStr)}
              </Text>
            </View>

            <View style={styles.daysRow}>
              {Object.keys(weekDots)
                .sort()
                .map((date) => (
                  <View
                    key={date}
                    style={[
                      styles.dayCol,
                      date === todayStr && styles.dayColActive,
                    ]}
                  >
                    <Text style={styles.dayLabel}>{formatWeekDayLabel(date)}</Text>
                    <Text style={styles.dayNum}>{Number(date.slice(8, 10))}</Text>
                    <View style={styles.dotsContainer}>
                      {Array.from({ length: Math.min(weekDots[date] ?? 0, 3) }).map((_, dIdx) => (
                        <View key={dIdx} style={styles.dot} />
                      ))}
                    </View>
                  </View>
                ))}
            </View>
          </Card>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
