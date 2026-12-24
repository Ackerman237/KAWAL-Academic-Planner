import React, { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import { View, ScrollView, BackHandler, Platform, Keyboard, DeviceEventEmitter } from 'react-native';
import { useMinuteClock } from '../../features/device/useMinuteClock.ts';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { useKawalAlert } from '../../components/ui/useKawalAlert.tsx';
import { SearchModal } from '../search/SearchModal.tsx';
import { UndoSnackbar } from '../../components/ui/UndoSnackbar.tsx';
import { useNavBar } from '../../components/ui/useNavBar.ts';
import { toggleTaskDoneInDb, getTasksFromDb } from '../../data/repositories/tasksRepo.ts';
import { buildHomeViewData, formatHomeDateHeader, type HomeTaskItem } from '../../data/repositories/homeRepo.ts';
import { expandOccurrences } from '../../domain/occurrences.ts';
import { formatMinutesToTime, getEventsFromDb, getExceptionsFromDb } from '../../data/repositories/calendarRepo.ts';
import { getCoursesFromDb } from '../../data/repositories/coursesRepo.ts';
import { filterActiveTasks, filterOverdueTasks } from '../../data/repositories/tasksRepo.ts';
import { greetingVariant } from '../../data/repositories/greetingRepo.ts';
import { greetingCount, greetingState } from '../../domain/homeGreeting.ts';
import { getSemestersFromDb } from '../../data/repositories/semestersRepo.ts';
import { localDateStr, localTodayStr, isoWeekday } from '../../domain/time.ts';
import { addDays, dayPart, findNextClass, splitSpan } from '../../domain/homeSummary.ts';
import { daysFull } from '../../i18n/dateNames.ts';
import type { EventKind, Occurrence } from '../../domain/types.ts';
import { useAvailableUpdate } from '../../features/update/updateStore.ts';
import { TaskDetailModal, type TaskDetailModalTask } from '../tasks/TaskDetailModal.tsx';
import { CustomToast } from './components/CustomToast.tsx';
import { HomeHero } from './components/HomeHero.tsx';
import { ProfileCard } from './components/ProfileCard.tsx';
import { NextClassCard } from './components/NextClassCard.tsx';
import { BADGE_KEYS } from '../../components/ui/kawal/AppBadge.tsx';
import { isOnlineRoom, onlinePlatform, sessionBadges } from '../../domain/session.ts';
import { NearestTasks } from './components/NearestTasks.tsx';
import { EmptySchedule } from './components/EmptySchedule.tsx';
import { createStyles } from './home.styles.ts';

const NEXT_LABEL_KEYS = {
  LECTURE: 'home.nextClass',
  PRACTICUM: 'home.nextPracticum',
  EXAM: 'home.nextExam',
  PERSONAL: 'home.nextActivity',
} as const satisfies Record<EventKind, string>;

export default function HomeScreen() {
  const styles = useThemedStyles(createStyles);
  const { space, alarm } = useTheme().theme.kawal;
  const focused = useIsFocused();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { showAlert, alertElement } = useKawalAlert();
  const { clearance: navClearance } = useNavBar();
  const hasUpdate = useAvailableUpdate() !== null;
  const lastBackPressRef = useRef<number>(0);

  const [nowTime, refreshNow] = useMinuteClock();
  const todayStr = localTodayStr(nowTime);

  const mainScrollRef = useRef<ScrollView>(null);
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('scrollToTop_home', () => {
      mainScrollRef.current?.scrollTo({ y: 0, animated: true });
    });
    return () => sub.remove();
  }, []);

  const [selectedTask, setSelectedTask] = useState<TaskDetailModalTask | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [undoTasks, setUndoTasks] = useState<{ id: string; title: string }[]>([]);
  const [refreshKey, setRefreshKey] = useState<number>(0);

  useFocusEffect(
    useCallback(() => {
      setRefreshKey((k) => k + 1);
      refreshNow();

      if (Platform.OS !== 'android') return;

      const onBackPress = () => {
        const now = Date.now();
        if (now - lastBackPressRef.current < 2000) {
          BackHandler.exitApp();
          return true;
        }
        lastBackPressRef.current = now;
        setToast(t('home.pressAgainExit'));
        return true;
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [])
  );

  const data = useMemo(() => {
    const semester = getSemestersFromDb().find((s) => s.isActive);
    const courses = getCoursesFromDb(semester?.id);
    const events = getEventsFromDb(semester?.id);
    const exceptions = getExceptionsFromDb();
    return {
      semesterId: semester?.id,
      semesterName: semester?.name,
      courses,
      events: events.filter((e) => e.semesterId === (semester?.id ?? '') && !e.deletedAt),
      exceptions,
      allEvents: events,
      tasks: getTasksFromDb(semester?.id),
    };
  }, [refreshKey]);

  const now = new Date(nowTime);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const { nearestTasks } = useMemo(
    () =>
      buildHomeViewData({
        allCourses: data.courses,
        allEvents: data.allEvents,
        allExceptions: data.exceptions,
        allTasks: data.tasks,
        semesterId: data.semesterId ?? '',
        todayStr,
        nowTime,
        currentMinutesInDay: nowMinutes,
      }),
    [data, nowTime]
  );

  const next = useMemo(
    () => findNextClass(data.events, data.exceptions, todayStr, nowMinutes),
    [data, todayStr, nowMinutes]
  );

  const spanText = (ms: number, short: boolean): string => {
    const span = splitSpan(ms);
    if (span.unit === 'days') return t('home.spanDays', { count: span.days });
    if (span.unit === 'minutes') return t('home.spanMinutes', { count: span.minutes });
    const hours = t('home.spanHours', { count: span.hours });
    return short || span.minutes === 0 ? hours : `${hours} ${t('home.spanMinutes', { count: span.minutes })}`;
  };

  const eventOf = (occ: Occurrence) => data.events.find((e) => e.id === occ.eventId);
  const current = next.current;
  const currentEvent = current ? eventOf(current) : undefined;

  const afterText = (occ: Occurrence | undefined): string | undefined => {
    if (!occ) return undefined;
    const params = { title: eventOf(occ)?.title ?? '', time: formatMinutesToTime(occ.startMin) };
    if (occ.date === todayStr) return t('home.afterThis', params);
    if (occ.date === addDays(todayStr, 1)) return t('home.tomorrowClass', params);
    return t('home.dayClass', { ...params, day: daysFull()[isoWeekday(occ.date) % 7] });
  };

  const dueText = (task: HomeTaskItem) => {
    const diff = task.dueAt - nowTime;
    const span = spanText(diff, true);
    return t(diff < 0 ? 'home.lateBy' : 'home.inSpan', { span });
  };

  const handleTaskDone = (task: TaskDetailModalTask) => {
    if (selectedTask?.id === task.id) setSelectedTask(null);
    try {
      toggleTaskDoneInDb(task.id, true);
    } catch (err: any) {
      showAlert({ title: t('home.updateFailed'), message: err?.message || t('home.markFailed'), variant: 'danger' });
      return;
    }
    setRefreshKey((k) => k + 1);
    setUndoTasks((prev) =>
      prev.some((item) => item.id === task.id) ? prev : [...prev, { id: task.id, title: task.title }]
    );
  };

  const handleUndo = () => {
    try {
      for (const item of undoTasks) toggleTaskDoneInDb(item.id, false);
    } catch (err: any) {
      showAlert({ title: t('home.updateFailed'), message: err?.message || t('home.markFailed'), variant: 'danger' });
      return;
    }
    setUndoTasks([]);
    setRefreshKey((k) => k + 1);
  };

  const undoMessage =
    undoTasks.length > 1
      ? t('home.undoMany', { count: undoTasks.length })
      : undoTasks[0]
        ? t('home.undoOne', { title: undoTasks[0].title })
        : t('home.undoFallback');

  const hasCourses = data.courses.length > 0;

  const semesterId = data.semesterId ?? '';
  const openTasks = filterActiveTasks(data.tasks, semesterId);
  const overdue = filterOverdueTasks(data.tasks, semesterId, nowTime).length;
  const tomorrowStr = addDays(todayStr, 1);
  const classesLeft = expandOccurrences(data.events, data.exceptions, todayStr, todayStr).filter((occ) => {
    const kind = eventOf(occ)?.kind;
    return (kind === 'LECTURE' || kind === 'PRACTICUM') && occ.endMin > nowMinutes;
  }).length;
  const counts = {
    hasCourses,
    overdue,
    dueToday: openTasks.filter((task) => task.dueAt >= nowTime && localDateStr(task.dueAt) === todayStr).length,
    pending: openTasks.length,
    classesLeft,
  };
  const state = greetingState(counts);
  const greeting = t(`home.hello.${state}.v${greetingVariant(state)}`, {
    count: greetingCount(state, counts),
    time: t(`home.greeting.${dayPart(now.getHours())}`),
  });
  const dueTomorrow = overdue === 0 && openTasks.some((task) => localDateStr(task.dueAt) === tomorrowStr);
  const chips = !hasCourses
    ? [t('home.chipNoCourse')]
    : [
        classesLeft > 0 ? t('home.chipClasses', { count: classesLeft }) : t('home.chipNoClass'),
        state === 'pending' && dueTomorrow ? t('home.chipDueTomorrow') : t('home.chipTasks', { count: openTasks.length }),
      ];

  return (
    <View style={styles.screen}>
      {focused && <StatusBar style="light" backgroundColor={alarm.screen.bg} />}
      <HomeHero
        greeting={greeting}
        chips={chips}
        date={formatHomeDateHeader(nowTime)}
        hasUpdate={hasUpdate}
        onSearch={() => setIsSearchOpen((open) => !open)}
        onProfile={() => setIsProfileOpen(true)}
      />

      <ProfileCard
        visible={isProfileOpen}
        semesterName={data.semesterName}
        hasUpdate={hasUpdate}
        onClose={() => setIsProfileOpen(false)}
        onOpen={(route) => {
          setIsProfileOpen(false);
          router.push(route);
        }}
      />

      <ScrollView
        ref={mainScrollRef}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
        onScrollBeginDrag={() => {
          setIsSearchOpen(false);
          Keyboard.dismiss();
        }}
      >
        {data.events.length === 0 ? (
          <EmptySchedule onAddCourse={hasCourses ? undefined : () => router.push('/(tabs)/courses')} />
        ) : (
          <NextClassCard
            label={
              current
                ? t(next.state === 'ongoing' ? 'home.ongoing' : NEXT_LABEL_KEYS[currentEvent?.kind ?? 'LECTURE'])
                : t('home.today')
            }
            title={
              current
                ? (currentEvent?.title ?? '')
                : t(next.state === 'done' ? 'home.classesDone' : 'home.noClass')
            }
            countdown={
              current
                ? next.state === 'ongoing'
                  ? t('home.endsIn', { span: spanText((current.endMin - nowMinutes) * 60_000, false) })
                  : t('home.inSpan', { span: spanText((current.startMin - nowMinutes) * 60_000, false) })
                : undefined
            }
            time={current ? `${formatMinutesToTime(current.startMin)} – ${formatMinutesToTime(current.endMin)}` : undefined}
            room={current && isOnlineRoom(current.room) ? onlinePlatform(current.room) || current.room : current?.room}
            badges={current && sessionBadges(current).map((tone) => ({ tone, label: t(BADGE_KEYS[tone]) }))}
            after={afterText(next.after)}
            onPress={() => router.push('/(tabs)/calendar')}
          />
        )}

        {hasCourses && (
          <NearestTasks
            tasks={nearestTasks}
            emptyText={data.tasks.length === 0 ? t('home.noTasksSub') : t('home.allDoneSub')}
            dueText={dueText}
            onOpen={setSelectedTask}
            onSeeAll={() => router.push('/(tabs)/tasks')}
          />
        )}
      </ScrollView>

      <SearchModal
        visible={isSearchOpen}
        onClose={() => {
          setIsSearchOpen(false);
          setRefreshKey((k) => k + 1);
        }}
        semesterId={data.semesterId}
      />

      <CustomToast visible={toast !== null} message={toast ?? ''} onDismiss={() => setToast(null)} />

      <TaskDetailModal
        task={selectedTask}
        visible={selectedTask !== null}
        onClose={() => setSelectedTask(null)}
        onToggleDone={handleTaskDone}
        onTaskUpdated={() => setRefreshKey((k) => k + 1)}
        onDeleted={() => setRefreshKey((k) => k + 1)}
      />

      <UndoSnackbar
        bottomOffset={navClearance}
        key={undoTasks[undoTasks.length - 1]?.id ?? 'none'}
        visible={undoTasks.length > 0}
        message={undoMessage}
        onUndo={handleUndo}
        onDismiss={() => setUndoTasks([])}
        durationMs={4000}
      />
      {alertElement}
    </View>
  );
}
