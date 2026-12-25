import React, { useState, useRef, useCallback, useMemo, useEffect, useLayoutEffect } from 'react';
import { Animated, View, ScrollView, BackHandler, Platform, Keyboard, DeviceEventEmitter } from 'react-native';
import { useMinuteClock } from '../../features/device/useMinuteClock.ts';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { useKawalAlert } from '../../components/ui/useKawalAlert.tsx';
import { SearchModal } from '../search/SearchModal.tsx';
import { AppUndoToast } from '../../components/ui/kawal/AppUndoToast.tsx';
import { useNavBar } from '../../components/ui/useNavBar.ts';
import { toggleTaskDoneInDb, getTasksFromDb } from '../../data/repositories/tasksRepo.ts';
import { buildHomeViewData, formatHomeDateHeader, type HomeTaskItem } from '../../data/repositories/homeRepo.ts';
import { expandOccurrences } from '../../domain/occurrences.ts';
import { getEventsFromDb, getExceptionsFromDb } from '../../data/repositories/calendarRepo.ts';
import { getCoursesFromDb } from '../../data/repositories/coursesRepo.ts';
import { filterActiveTasks, filterOverdueTasks } from '../../data/repositories/tasksRepo.ts';
import { greetingPick } from '../../data/repositories/greetingRepo.ts';
import { greetingCount, greetingState, saluteKey } from '../../domain/homeGreeting.ts';
import { checkTomorrow, markFlameSeen, refreshFlame } from '../../data/repositories/flameRepo.ts';
import { FullScreenPrompt } from '../../features/alarm/FullScreenPrompt.tsx';
import { useFlame } from '../../features/flame/useFlame.ts';
import { useSplashDone } from '../../features/splash/SplashGate.tsx';
import { refreshFrameRewards, selectFrame } from '../../data/repositories/avatarFrameRepo.ts';
import type { FrameId } from '../../domain/avatarFrame.ts';
import { getProfile } from '../../data/repositories/profileRepo.ts';
import { getSemestersFromDb } from '../../data/repositories/semestersRepo.ts';
import { localDateStr, localTodayStr } from '../../domain/time.ts';
import { addDays } from '../../domain/homeSummary.ts';
import type { Occurrence } from '../../domain/types.ts';
import { heroPush } from '../../features/splash/heroDrop.ts';
import { useAvailableUpdate } from '../../features/update/updateStore.ts';
import { TaskDetailModal, type TaskDetailModalTask } from '../tasks/TaskDetailModal.tsx';
import { CustomToast } from './components/CustomToast.tsx';
import { HomeHero } from './components/HomeHero.tsx';
import { ProfileCard } from './components/ProfileCard.tsx';
import { FrameRewardDialog } from './components/FrameRewardDialog.tsx';
import { FlameSheet, type FlameBurst } from './components/FlameSheet.tsx';
import { HomeCards } from './components/HomeCards.tsx';
import { NearestTasks } from './components/NearestTasks.tsx';
import { EmptySchedule } from './components/EmptySchedule.tsx';
import { MissionCard } from './components/MissionCard.tsx';
import type { MissionStepId } from '../../domain/mission.ts';
import { getMission } from '../../data/repositories/missionRepo.ts';
import { tutorialRepo } from '../../data/repositories/tutorialRepo.ts';
import { useTutorialTarget } from '../../features/tutorial/tutorialTargets.ts';
import { ADD_ACTION_EVENT } from '../../features/device/navEvents.ts';
import { useRouterReady } from '../../features/device/routerReady.ts';
import { useWidgetDone } from '../../features/widget/useWidgetDone.ts';
import { spanText } from './spanText.ts';
import { createStyles } from './home.styles.ts';
import { FadeScrollView } from '../../components/ui/kawal/FadeScrollView.tsx';

export default function HomeScreen() {
  const styles = useThemedStyles(createStyles);
  const { space, hero } = useTheme().theme.kawal;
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
  const [newFrames, setNewFrames] = useState<FrameId[]>([]);
  const flame = useFlame();
  const splashDone = useSplashDone();
  const [flameOpen, setFlameOpen] = useState(false);
  /** Tetap benar sampai lembarnya benar-benar hilang, supaya dialog bingkai tidak menimpanya. */
  const [flameBusy, setFlameBusy] = useState(false);
  const [burst, setBurst] = useState<FlameBurst | null>(null);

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

  useWidgetDone(useCallback(() => setRefreshKey((k) => k + 1), []));

  const data = useMemo(() => {
    const semester = getSemestersFromDb().find((s) => s.isActive);
    const courses = getCoursesFromDb(semester?.id);
    const events = getEventsFromDb(semester?.id);
    const exceptions = getExceptionsFromDb();
    return {
      semester,
      profile: getProfile(),
      semesterId: semester?.id,
      semesterName: semester?.name,
      courses,
      events: events.filter((e) => e.semesterId === (semester?.id ?? '') && !e.deletedAt),
      exceptions,
      allEvents: events,
      tasks: getTasksFromDb(semester?.id),
    };
  }, [refreshKey]);

  // Lembar api muncul sendiri saat apinya menyala atau naik tingkat; menunggu Urungkan dan jendela lain selesai.
  const calm =
    focused && splashDone && selectedTask === null && undoTasks.length === 0 && newFrames.length === 0 &&
    !isSearchOpen && !isProfileOpen && tutorialRepo.hasSeenTutorial();
  const celebrateFlame = flame.celebrate && calm;
  const openFlame = () => {
    setFlameBusy(true);
    setFlameOpen(true);
  };
  useLayoutEffect(() => {
    if (!celebrateFlame) return;
    setBurst((last) => ({ id: (last?.id ?? 0) + 1, from: flame.seen }));
    openFlame();
    markFlameSeen();
  }, [celebrateFlame]);

  // Widget Runtutan membuka "/?open=flame"; menunggu pembuka dan jendela lain selesai.
  const { open } = useLocalSearchParams<{ open?: string }>();
  const routerReady = useRouterReady();
  useEffect(() => {
    if (open !== 'flame' || !calm || !routerReady) return;
    router.setParams({ open: undefined });
    if (!flameOpen) openFlame();
  }, [open, calm, routerReady]);

  // Catat hari ini dan rayakan sekali bila ada bingkai foto yang baru terbuka.
  useEffect(() => {
    refreshFlame(todayStr);
    const fresh = refreshFrameRewards(todayStr);
    if (fresh.length > 0) setNewFrames((shown) => [...shown, ...fresh]);
  }, [todayStr, refreshKey, flame.count]);

  const mission = useMemo(() => (tutorialRepo.isMissionClosed() ? null : getMission()), [refreshKey]);
  const missionOpen = mission !== null && mission.done < mission.total;
  useEffect(() => {
    if (mission && !missionOpen) tutorialRepo.closeMission();
  }, [mission, missionOpen]);
  const startMission = (step: MissionStepId) => {
    if (step === 'course') router.push('/course-form');
    else DeviceEventEmitter.emit(ADD_ACTION_EVENT, step);
  };
  const missionRef = useTutorialTarget<View>('home-mission');
  const cardsRef = useTutorialTarget<View>('home-cards');
  const emptyRef = useTutorialTarget<View>('home-empty');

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


  const eventOf = (occ: Occurrence) => data.events.find((e) => e.id === occ.eventId);

  const dueText = (task: HomeTaskItem) => {
    const diff = task.dueAt - nowTime;
    const span = spanText(t, diff, true);
    return t(diff < 0 ? 'home.lateBy' : 'home.inSpan', { span });
  };

  const handleTaskDone = (task: TaskDetailModalTask) => {
    if (selectedTask?.id === task.id) setSelectedTask(null);
    try {
      toggleTaskDoneInDb(task.id, true);
    } catch (err: any) {
      showAlert({ title: t('home.updateFailed'), message: err?.message || t('home.markFailed') });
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
      showAlert({ title: t('home.updateFailed'), message: err?.message || t('home.markFailed') });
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
  const pick = greetingPick(state, nowTime);
  const count = greetingCount(state, counts);
  const greeting = `${t(`home.hello.${state}.a${pick.a}`, { count })} ${t(`home.hello.${state}.b${pick.b}`, { count })}`;
  const salute = saluteKey(now.getHours());
  const { nickname } = data.profile;
  const dueTomorrow = overdue === 0 && openTasks.some((task) => localDateStr(task.dueAt) === tomorrowStr);
  const chips = !hasCourses
    ? [t('home.chipNoCourse')]
    : [
        classesLeft > 0 ? t('home.chipClasses', { count: classesLeft }) : t('home.chipNoClass'),
        state === 'pending' && dueTomorrow ? t('home.chipDueTomorrow') : t('home.chipTasks', { count: openTasks.length }),
      ];

  return (
    <View style={styles.screen}>
      {focused && <StatusBar style="light" backgroundColor={hero.bg} />}
      <HomeHero
        greeting={greeting}
        chips={chips}
        flame={flame}
        onFlame={() => {
          setBurst(null);
          openFlame();
        }}
        salute={nickname ? t(`home.saluteName.${salute}`, { name: nickname }) : t(`home.salute.${salute}`)}
        date={formatHomeDateHeader(nowTime)}
        profile={data.profile}
        hasUpdate={hasUpdate}
        onSearch={() => setIsSearchOpen((open) => !open)}
        onProfile={() => setIsProfileOpen(true)}
      />

      <ProfileCard
        visible={isProfileOpen}
        semesterName={data.semesterName}
        profile={data.profile}
        hasUpdate={hasUpdate}
        onClose={() => setIsProfileOpen(false)}
        onOpen={(route) => {
          setIsProfileOpen(false);
          router.push(route);
        }}
      />

      <Animated.View style={[styles.body, { transform: [{ translateY: heroPush }] }]}>
      <FadeScrollView
        ref={mainScrollRef}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
        onScrollBeginDrag={() => {
          setIsSearchOpen(false);
          Keyboard.dismiss();
        }}
      >
        {mission && missionOpen && (
          <View ref={missionRef} collapsable={false} style={styles.mission}>
            <MissionCard
              mission={mission}
              onStart={startMission}
              onClose={() => {
                tutorialRepo.closeMission();
                setRefreshKey((k) => k + 1);
              }}
            />
          </View>
        )}

        {data.events.length === 0 && data.tasks.length === 0 ? (
          <View ref={emptyRef} collapsable={false}>
            <EmptySchedule onAddCourse={hasCourses || missionOpen ? undefined : () => router.push('/course-form')} />
          </View>
        ) : (
          <View ref={cardsRef} collapsable={false}>
            <HomeCards
              courses={data.courses}
              events={data.events}
              exceptions={data.exceptions}
              tasks={data.tasks}
              semester={data.semester}
              now={nowTime}
              todayStr={todayStr}
            />
          </View>
        )}

        {hasCourses && (
          <NearestTasks
            tasks={nearestTasks}
            now={nowTime}
            emptyText={data.tasks.length === 0 ? t('home.noTasksSub') : t('home.allDoneSub')}
            dueText={dueText}
            onOpen={setSelectedTask}
            onSeeAll={() => router.push('/(tabs)/tasks')}
          />
        )}
      </FadeScrollView>
      </Animated.View>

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

      <AppUndoToast
        bottomOffset={navClearance}
        key={undoTasks[undoTasks.length - 1]?.id ?? 'none'}
        visible={undoTasks.length > 0}
        message={undoMessage}
        onUndo={handleUndo}
        onDismiss={() => setUndoTasks([])}
      />
      <FlameSheet
        visible={flameOpen}
        flame={flame}
        burst={burst}
        onClose={() => setFlameOpen(false)}
        onClosed={() => setFlameBusy(false)}
        onTasks={() => {
          setFlameOpen(false);
          router.push('/(tabs)/tasks');
        }}
        onCheck={checkTomorrow}
      />
      <FrameRewardDialog
        frames={focused && selectedTask === null && !flameBusy ? newFrames : []}
        profile={data.profile}
        onUse={(id) => {
          selectFrame(id);
          setNewFrames([]);
        }}
        onSeeAll={() => {
          setNewFrames([]);
          router.push('/avatar-frame');
        }}
        onClose={() => setNewFrames([])}
      />
      <FullScreenPrompt ready={calm && !flame.celebrate && !flameBusy} />
      {alertElement}
    </View>
  );
}
