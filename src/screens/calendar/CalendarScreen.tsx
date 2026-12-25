import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { Animated, View, Text, DeviceEventEmitter } from 'react-native';
import { useHeaderTop } from '../../components/ui/kawal/useHeaderTop.ts';
import { useTranslation } from 'react-i18next';
import { useRouter, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ChevronDown, ChevronUp, MoreHorizontal } from 'lucide-react-native';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import { AppChip } from '../../components/ui/kawal/AppChip.tsx';
import { BADGE_KEYS } from '../../components/ui/kawal/AppBadge.tsx';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { useKawalAlert } from '../../components/ui/useKawalAlert.tsx';
import { useMinuteClock } from '../../features/device/useMinuteClock.ts';
import { OPEN_ADD_MENU_EVENT } from '../../features/device/navEvents.ts';
import { layoutAnimateNext } from '../../features/device/motion.ts';
import { addDays } from '../../domain/homeSummary.ts';
import { localTodayStr } from '../../domain/time.ts';
import { EARLY_END_HOUR, breakFor, buildAgenda, groupConflicts, monthWeeks, nowLineIndex, shiftMonth, splitEarly } from '../../domain/agenda.ts';
import { displayBreakLabel } from '../../domain/breakLabels.ts';
import {
  buildMoveException,
  examCourseName,
  findMoveClashes,
  isOnlineRoom,
  isPastSession,
  onlinePlatform,
  sessionBadges,
  sessionDate,
  sessionExceptionId,
  splitCancelNote,
  type MoveTarget,
} from '../../domain/session.ts';
import type { EventKind, Task } from '../../domain/types.ts';
import {
  buildCalendarViewData,
  deleteEventExceptionByEventDateToDb,
  deleteEventInDb,
  formatMinutesToTime,
  getEventsFromDb,
  getExceptionsFromDb,
  insertEventExceptionToDb,
  type CalendarOccurrence,
} from '../../data/repositories/calendarRepo.ts';
import { getCourseMeetings } from '../../data/repositories/meetingsRepo.ts';
import { slotMeetingId } from '../../domain/meetings.ts';
import { meetingName } from '../meetings/meetingText.ts';
import { reconcileAlarmQueue } from '../../data/repositories/alarmQueueRepo.ts';
import { formatHomeDateHeader } from '../../data/repositories/homeRepo.ts';
import { getCoursesFromDb, createCourseMap } from '../../data/repositories/coursesRepo.ts';
import { getSemestersFromDb } from '../../data/repositories/semestersRepo.ts';
import { getTasksFromDb, toggleTaskDoneInDb } from '../../data/repositories/tasksRepo.ts';
import { useRouterReady } from '../../features/device/routerReady.ts';
import { useWidgetDone } from '../../features/widget/useWidgetDone.ts';
import { getBreakSettings } from '../../data/repositories/breakSettingsRepo.ts';
import { monthsFull } from '../../i18n/dateNames.ts';
import { TaskDetailModal, type TaskDetailModalTask } from '../tasks/TaskDetailModal.tsx';
import { SessionSheet } from './components/SessionSheet.tsx';
import { MoveSessionScreen } from './components/MoveSessionScreen.tsx';
import { BreakConfigModal } from './components/BreakConfigModal.tsx';
import { MonthCard } from './components/MonthCard.tsx';
import { AgendaRow } from './components/AgendaRow.tsx';
import { NowLine } from './components/NowLine.tsx';
import { EmptyAgenda } from './components/EmptyAgenda.tsx';
import { ConflictGroup } from './components/ConflictGroup.tsx';
import { ConflictSheet } from './components/ConflictSheet.tsx';
import { ScheduleDetailSheet } from './components/ScheduleDetailSheet.tsx';
import { useCalendarGestures } from './useCalendarGestures.ts';
import { ScreenTips } from '../../features/tutorial/ScreenTips.tsx';
import { useTutorialTarget } from '../../features/tutorial/tutorialTargets.ts';
import { useNavBar } from '../../components/ui/useNavBar.ts';
import { createStyles } from './calendar.styles.ts';
import { FadeScrollView } from '../../components/ui/kawal/FadeScrollView.tsx';
import { EdgeFade } from '../../components/ui/kawal/EdgeFade.tsx';

type FilterKey = EventKind | 'ALL' | 'TASK';

const FILTERS: { key: FilterKey; labelKey: string }[] = [
  { key: 'ALL', labelKey: 'calendar.filterAll' },
  { key: 'LECTURE', labelKey: 'calendar.filterLecture' },
  { key: 'PRACTICUM', labelKey: 'calendar.filterPracticum' },
  { key: 'EXAM', labelKey: 'calendar.filterExam' },
  { key: 'TASK', labelKey: 'calendar.filterTask' },
  { key: 'PERSONAL', labelKey: 'calendar.filterPersonal' },
];

interface ConflictSelection {
  startMin: number;
  endMin: number;
  occurrences: CalendarOccurrence[];
}

export default function CalendarScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors, calendar, space, fade } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const headerTop = useHeaderTop();
  const router = useRouter();
  const { showAlert, alertElement } = useKawalAlert();
  const { date: paramDate } = useLocalSearchParams<{ date?: string }>();
  const routerReady = useRouterReady();

  const [now, refreshNow] = useMinuteClock();
  const today = localTodayStr(now);
  const nowDate = new Date(now);
  const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();

  const [selectedDate, setSelectedDate] = useState<string>(() => localTodayStr(Date.now()));
  const [filter, setFilter] = useState<FilterKey>('ALL');
  const [refreshKey, setRefreshKey] = useState(0);
  const [breakSettings, setBreakSettings] = useState(() => getBreakSettings());
  const [isBreakOpen, setIsBreakOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskDetailModalTask | null>(null);
  const [sessionOcc, setSessionOcc] = useState<CalendarOccurrence | null>(null);
  const [detailOcc, setDetailOcc] = useState<CalendarOccurrence | null>(null);
  const [moveOcc, setMoveOcc] = useState<CalendarOccurrence | null>(null);
  const [conflict, setConflict] = useState<ConflictSelection | null>(null);
  const [conflictOpen, setConflictOpen] = useState(false);
  const [earlyOpen, setEarlyOpen] = useState(false);

  const refresh = useCallback(() => setRefreshKey((k) => k + 1), []);
  useWidgetDone(refresh);
  const { clearance: navClearance } = useNavBar();
  const monthRef = useTutorialTarget<View>('calendar-month');
  const todayRef = useTutorialTarget<View>('calendar-today');
  const agendaRef = useTutorialTarget<View>('calendar-agenda');

  useEffect(() => {
    if (!paramDate) return;
    if (/^\d{4}-\d{2}-\d{2}$/.test(paramDate)) setSelectedDate(paramDate);
    // Dikosongkan supaya tanggal yang sama dari widget tetap dibuka lagi.
    if (routerReady) router.setParams({ date: undefined });
  }, [paramDate, router, routerReady]);

  useEffect(() => setEarlyOpen(false), [selectedDate]);

  useFocusEffect(
    useCallback(() => {
      refreshNow();
      setBreakSettings(getBreakSettings());
      refresh();
    }, [])
  );

  const data = useMemo(() => {
    const semesters = getSemestersFromDb();
    const semester = semesters.find((s) => s.isActive) ?? semesters[0];
    return {
      courses: getCoursesFromDb(semester?.id),
      events: getEventsFromDb(semester?.id),
      exceptions: getExceptionsFromDb(),
      tasks: getTasksFromDb(semester?.id),
    };
  }, [refreshKey]);

  const view = useMemo(
    () =>
      buildCalendarViewData({
        allEvents: data.events,
        allExceptions: data.exceptions,
        allCourses: data.courses,
        selectedDate,
      }),
    [data, selectedDate]
  );

  const weeks = useMemo(() => monthWeeks(view.monthMatrix), [view]);
  const { collapsed, expand, monthProps, scrollProps } = useCalendarGestures(
    weeks.length,
    weeks.findIndex((week) => week.some((cell) => cell.date === selectedDate))
  );

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('scrollToTop_calendar', expand);
    return () => sub.remove();
  }, [expand]);

  // "Pertemuan 5 · 1 tugas" per kartu kelas pada tanggal terpilih.
  const meetingLines = useMemo(() => {
    const classes = view.dayOccurrences.filter((o) => o.courseId && !o.isCancelled && (o.kind === 'LECTURE' || o.kind === 'PRACTICUM'));
    const lines = new Map<string, string>();
    for (const courseId of new Set(classes.map((o) => o.courseId!))) {
      const meetings = getCourseMeetings(courseId, now, selectedDate);
      for (const occ of classes) {
        const id = slotMeetingId(occ.eventId, sessionDate(occ));
        const item = occ.courseId === courseId ? meetings?.items.find((m) => m.id === id) : undefined;
        if (item?.number === undefined) continue;
        const tasks = meetings?.contents.get(id)?.tasks.length ?? 0;
        lines.set(occ.id, [meetingName(t, item), tasks > 0 && t('meetings.tasks', { count: tasks })].filter(Boolean).join(' · '));
      }
    }
    return lines;
  }, [view, data, selectedDate, t]);

  const taskDates = useMemo(
    () => new Set(data.tasks.filter((task) => task.dueAt && !task.deletedAt).map((task) => localTodayStr(task.dueAt))),
    [data]
  );

  const dayTasks = useMemo(() => {
    const courseMap = createCourseMap(data.courses);
    return data.tasks
      .filter((task) => task.dueAt && !task.deletedAt && localTodayStr(task.dueAt) === selectedDate)
      .map((task): TaskDetailModalTask => {
        const course = task.courseId ? courseMap.get(task.courseId) : undefined;
        return { ...task, courseName: course?.name, courseColorKey: course?.colorKey };
      });
  }, [data, selectedDate]);

  const counts: Record<FilterKey, number> = {
    ...view.kindCounts,
    ALL: view.kindCounts.ALL + dayTasks.length,
    TASK: dayTasks.length,
  };

  const items = useMemo(() => {
    const occurrences =
      filter === 'ALL'
        ? view.dayOccurrences
        : view.dayOccurrences.filter((o) => o.kind === filter);
    const slot = filter === 'ALL' ? breakFor(selectedDate, breakSettings) : null;
    return groupConflicts(
      buildAgenda(
        occurrences,
        filter === 'ALL' || filter === 'TASK' ? dayTasks : [],
        slot && { ...slot, label: displayBreakLabel(breakSettings.label) }
      )
    );
  }, [view, dayTasks, filter, selectedDate, breakSettings]);

  const { early, rest } = splitEarly(items);
  const visibleItems = earlyOpen ? [...early, ...rest] : rest;
  const earlyCount = early.reduce((sum, item) => sum + (item.type === 'conflict' ? item.occurrences.length : 1), 0);

  // Jadwal yang sedang berlangsung atau berikutnya, hanya pada hari ini.
  const activeId =
    selectedDate === today
      ? view.dayOccurrences.find((o) => !o.isCancelled && o.endMin > nowMinutes)?.id
      : undefined;

  // Baris yang ditunjuk tips: bentrok kalau ada, kalau tidak jadwal pertama.
  const conflictIndex = visibleItems.findIndex((item) => item.type === 'conflict');
  const scheduleIndex = visibleItems.findIndex((item) => item.type === 'event');
  const tipIndex = conflictIndex >= 0 ? conflictIndex : scheduleIndex;

  const nowIndex = selectedDate === today ? nowLineIndex(visibleItems, nowMinutes) : -1;
  const isDone = (occ: CalendarOccurrence) => selectedDate === today && !occ.isCancelled && occ.endMin <= nowMinutes;

  const toggleTask = (task: Task) => {
    try {
      toggleTaskDoneInDb(task.id, task.status !== 'DONE');
    } catch (err: any) {
      showAlert({ title: t('home.updateFailed'), message: err?.message || t('calendar.toggleFailed') });
      return;
    }
    refresh();
  };

  // Yang dibatalkan atau dipindah langsung ke lembar sesi (ubah atau kembalikan).
  const openSchedule = (occ: CalendarOccurrence) => {
    if (occ.isCancelled || occ.isMoved) setSessionOcc(occ);
    else setDetailOcc(occ);
  };

  const openSession = (occ: CalendarOccurrence) => {
    setDetailOcc(null);
    setConflictOpen(false);
    setSessionOcc(occ);
  };

  // Sesi yang sudah lewat tidak bisa dipindah; lembar sesi menjelaskan alasannya.
  const openMove = (occ: CalendarOccurrence) => {
    if (isPastSession(occ.date, today)) return openSession(occ);
    setDetailOcc(null);
    setConflictOpen(false);
    setSessionOcc(null);
    setMoveOcc(occ);
  };

  const applyChange = (change: () => void, failedKey: string) => {
    try {
      change();
      reconcileAlarmQueue();
    } catch (err: any) {
      showAlert({ title: t('home.updateFailed'), message: err?.message || t(failedKey) });
      return;
    }
    setDetailOcc(null);
    setSessionOcc(null);
    setMoveOcc(null);
    refresh();
  };

  const restoreSession = (occ: CalendarOccurrence) =>
    applyChange(() => deleteEventExceptionByEventDateToDb(occ.eventId, sessionDate(occ)), 'session.saveFailed');

  const findClash = (occ: CalendarOccurrence, target: MoveTarget) => {
    const clash = findMoveClashes(data.events, data.exceptions, occ, target)[0];
    if (!clash) return null;
    const span = (from: number, to: number) => `${formatMinutesToTime(from)}–${formatMinutesToTime(to)}`;
    return {
      courseName: data.events.find((e) => e.id === clash.eventId)?.title,
      existingTime: span(clash.startMin, clash.endMin),
      existingRoom: clash.room,
      incomingTime: span(target.startMin, target.endMin),
      incomingRoom: target.room?.trim(),
      overlapMinutes: Math.min(target.endMin, clash.endMin) - Math.max(target.startMin, clash.startMin),
    };
  };

  const [year, monthNumber] = selectedDate.split('-');
  const isOtherMonth = selectedDate.slice(0, 7) !== today.slice(0, 7);
  const isBlank = data.events.length === 0 && data.tasks.length === 0;
  const filterLabel = t(FILTERS.find((f) => f.key === filter)!.labelKey);
  const dateHeader = formatHomeDateHeader(Date.parse(`${selectedDate}T12:00:00`));
  const EarlyIcon = earlyOpen ? ChevronUp : ChevronDown;

  const renderItem = (item: (typeof items)[number], index: number) => {
    const last = index === visibleItems.length - 1 && nowIndex !== visibleItems.length;
    const start = formatMinutesToTime(item.startMin);

    if (item.type === 'break') {
      return (
        <AgendaRow
          key="break"
          start={start}
          end={formatMinutesToTime(item.endMin)}
          title={item.label}
          tone="muted"
          last={last}
          onPress={() => setIsBreakOpen(true)}
          accessibilityLabel={t('calendar.breakA11y', { label: item.label })}
        />
      );
    }

    if (item.type === 'task') {
      const { task } = item;
      return (
        <AgendaRow
          key={`task-${task.id}`}
          start={start}
          title={task.title}
          note={[t('calendar.filterTask'), task.courseName].filter(Boolean).join(' · ')}
          tone="muted"
          struck={task.status === 'DONE'}
          last={last}
          onPress={() => setSelectedTask(task)}
          accessibilityLabel={t('home.taskA11y', { title: task.title })}
        />
      );
    }

    if (item.type === 'conflict') {
      return (
        <ConflictGroup
          key={`conflict-${item.occurrences[0]!.id}`}
          startMin={item.startMin}
          endMin={item.endMin}
          occurrences={item.occurrences}
          last={last}
          isDone={isDone}
          onResolve={() => {
            setConflict(item);
            setConflictOpen(true);
          }}
          onPressItem={openSchedule}
        />
      );
    }

    const occ = item.occurrence;
    const cancelNote = splitCancelNote(occ.exceptionNote);
    const online = isOnlineRoom(occ.room);
    const badges = sessionBadges(occ).map((tone) => ({ tone, label: t(BADGE_KEYS[tone]) }));
    const formerlyInfo = [formatMinutesToTime(occ.originalStartMin ?? occ.startMin), occ.originalRoom]
      .filter(Boolean)
      .join(' · ');
    const tone = occ.isCancelled
      ? 'outlined'
      : occ.isConflicted
        ? 'conflict'
        : occ.id === activeId
          ? 'active'
          : online
            ? 'online'
            : occ.isMoved
              ? 'outlined'
              : 'normal';
    const cancelExtra = cancelNote.extra ? t('session.noteLine', { note: cancelNote.extra }) : undefined;
    return (
      <AgendaRow
        key={occ.id}
        start={start}
        end={formatMinutesToTime(occ.endMin)}
        title={occ.title}
        room={online ? onlinePlatform(occ.room) || occ.room : occ.room}
        meeting={meetingLines.get(occ.id) ?? examCourseName(occ.kind, occ.title, occ.courseName)}
        online={online}
        badges={badges}
        formerly={occ.isMoved ? t('session.formerly', { info: formerlyInfo }) : undefined}
        reason={occ.isCancelled ? cancelNote.reason || undefined : undefined}
        note={occ.isCancelled ? cancelExtra : occ.isConflicted ? occ.conflictDetails : undefined}
        notice={occ.isMoved ? occ.exceptionNote : undefined}
        tone={tone}
        struck={occ.isCancelled}
        done={isDone(occ)}
        last={last}
        onPress={() => openSchedule(occ)}
        accessibilityLabel={[
          occ.isCancelled
            ? t('calendar.cancelledA11y', { title: occ.title })
            : occ.isConflicted
              ? t('calendar.conflictCardA11y', { title: occ.title })
              : occ.courseId
                ? t('calendar.sessionA11y', { title: occ.title })
                : t('calendar.personalA11y', { title: occ.title }),
          isDone(occ) && t('calendar.doneTag'),
        ].filter(Boolean).join(', ')}
      />
    );
  };

  return (
    <View style={styles.screen}>
      <View pointerEvents="box-none" style={[styles.top, { paddingTop: headerTop }]}>
        <View style={styles.header}>
          <View style={styles.headerTitle}>
            <Text style={styles.year}>{year}</Text>
            <Text style={styles.month} accessibilityRole="header">{monthsFull()[Number(monthNumber) - 1]}</Text>
          </View>
          <View style={styles.headerActions}>
          {isOtherMonth && (
            <Pressable
              ref={todayRef}
              collapsable={false}
              style={styles.todayPill}
              onPress={() => setSelectedDate(today)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t('calendar.todayA11y')}
            >
              <Text style={styles.todayText}>{t('calendar.today')}</Text>
            </Pressable>
          )}
          <Pressable
            style={styles.iconButton}
            onPress={() => setIsBreakOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={t('calendar.breakSettings')}
          >
            <MoreHorizontal size={20} strokeWidth={2.1} color={colors.text} />
          </Pressable>
          </View>
        </View>

        <MonthCard
          {...monthProps}
          targetRef={monthRef}
          weeks={weeks}
          selected={selectedDate}
          today={today}
          collapsed={collapsed}
          hasItems={(date) => (view.monthIndicators[date]?.count ?? 0) > 0 || taskDates.has(date)}
          onSelect={setSelectedDate}
          onShift={(offset) =>
            setSelectedDate((date) => (collapsed ? addDays(date, offset * 7) : shiftMonth(date, offset)))
          }
          onExpand={expand}
        />

        {/* Menjulur di bawah kepala, di atas agenda: muncul begitu agenda lewat di bawah kalender yang menyusut.
            Area gulirnya sengaja tidak dibungkus, karena itu membuat gulirnya berhenti di sini. */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.agendaFade,
            {
              opacity: monthProps.scrollY.interpolate({
                inputRange: [monthProps.fold.range, monthProps.fold.range + fade.size],
                outputRange: [0, 1],
                extrapolate: 'clamp',
              }),
            },
          ]}
        >
          <EdgeFade edge="top" />
        </Animated.View>
      </View>

      <Animated.ScrollView
        {...scrollProps}
        contentContainerStyle={[styles.content, scrollProps.contentContainerStyle]}
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
      >
        <View style={styles.agenda}>
          <View style={styles.agendaHeader}>
            <Text style={styles.agendaDate}>{dateHeader}</Text>
            <Text style={styles.agendaCount}>{t('calendar.agendaCount', { count: counts.ALL })}</Text>
          </View>

          <FadeScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chipScroll}
            contentContainerStyle={styles.chipRow}
          >
            {FILTERS.map((item) => {
              const selected = filter === item.key;
              const label = t(item.labelKey);
              return (
                <AppChip
                  key={item.key}
                  label={selected ? `${label} (${counts[item.key]})` : label}
                  selected={selected}
                  onPress={() => setFilter(item.key)}
                  labelStyle={selected ? undefined : styles.chipIdle}
                />
              );
            })}
          </FadeScrollView>

          {items.length === 0 ? (
            isBlank ? (
              <EmptyAgenda
                title={t('calendar.noScheduleTitle')}
                body={t('calendar.noScheduleBody')}
                actionLabel={t('calendar.addSchedule')}
                onAction={() => DeviceEventEmitter.emit(OPEN_ADD_MENU_EVENT)}
              />
            ) : filter === 'ALL' ? (
              <EmptyAgenda title={t('calendar.emptyAllTitle')} body={t('calendar.emptyAllSub')} />
            ) : (
              <EmptyAgenda
                title={t('calendar.emptyFilterTitle', { label: filterLabel.toLowerCase() })}
                body={t('calendar.emptyFilterSub')}
                actionLabel={t('calendar.resetFilter')}
                onAction={() => setFilter('ALL')}
                kayo={{ mood: 'calm', item: 'magnifier' }}
              />
            )
          ) : (
            <View style={styles.timeline}>
              {early.length > 0 && (
                <Pressable
                  style={styles.earlyRow}
                  onPress={() => {
                    layoutAnimateNext();
                    setEarlyOpen((open) => !open);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: earlyOpen }}
                  accessibilityLabel={t(earlyOpen ? 'calendar.earlyHideA11y' : 'calendar.earlyShowA11y', {
                    range: `00:00–${formatMinutesToTime(EARLY_END_HOUR * 60)}`,
                  })}
                >
                  <Text style={styles.earlyText}>{t('calendar.earlyRow', { count: earlyCount })}</Text>
                  <EarlyIcon size={18} strokeWidth={2} color={colors.text} />
                </Pressable>
              )}
              {visibleItems.map((item, index) => (
                <React.Fragment key={index}>
                  {index === nowIndex && <NowLine time={formatMinutesToTime(nowMinutes)} linked />}
                  {index === tipIndex ? (
                    <View ref={agendaRef} collapsable={false}>{renderItem(item, index)}</View>
                  ) : (
                    renderItem(item, index)
                  )}
                </React.Fragment>
              ))}
              {nowIndex === visibleItems.length && <NowLine time={formatMinutesToTime(nowMinutes)} />}
            </View>
          )}
        </View>
      </Animated.ScrollView>

      <TaskDetailModal
        task={selectedTask}
        visible={selectedTask !== null}
        onClose={() => setSelectedTask(null)}
        onToggleDone={(task) => {
          toggleTask(task);
          setSelectedTask(null);
        }}
        onTaskUpdated={refresh}
        onDeleted={refresh}
      />

      <ScheduleDetailSheet
        occurrence={detailOcc}
        event={data.events.find((e) => e.id === detailOcc?.eventId)}
        onClose={() => setDetailOcc(null)}
        onEdit={(occ) => {
          setDetailOcc(null);
          router.push({ pathname: '/schedule/[id]', params: { id: occ.eventId } });
        }}
        onCancelSession={openSession}
        onDeleteOne={(occ) =>
          applyChange(() =>
            insertEventExceptionToDb({
              id: `exc-${occ.eventId}-${occ.date}`,
              eventId: occ.eventId,
              date: occ.date,
              type: 'DELETED',
              createdAt: Date.now(),
            }), 'calendar.deleteFailed'
          )
        }
        onDeleteAll={(occ) => applyChange(() => deleteEventInDb(occ.eventId), 'calendar.deleteFailed')}
      />

      <ConflictSheet
        visible={conflictOpen}
        dateLabel={dateHeader}
        startMin={conflict?.startMin ?? 0}
        endMin={conflict?.endMin ?? 0}
        occurrences={conflict?.occurrences ?? []}
        onClose={() => setConflictOpen(false)}
        onCancelSession={openSession}
        onMove={openMove}
      />

      <SessionSheet
        occurrence={sessionOcc}
        today={today}
        onClose={() => setSessionOcc(null)}
        onMove={openMove}
        onCancelSession={(occ, note) =>
          applyChange(
            () =>
              insertEventExceptionToDb({
                id: sessionExceptionId(occ.eventId, sessionDate(occ)),
                eventId: occ.eventId,
                date: sessionDate(occ),
                type: 'CANCELLED',
                note,
                createdAt: Date.now(),
              }),
            'session.saveFailed'
          )
        }
        onRestore={restoreSession}
        onViewCourse={(courseId) => {
          setSessionOcc(null);
          router.push({ pathname: '/course/[id]', params: { id: courseId } });
        }}
      />

      <MoveSessionScreen
        occurrence={moveOcc}
        today={today}
        onClose={() => setMoveOcc(null)}
        findClash={findClash}
        onSave={(occ, target) =>
          applyChange(() => insertEventExceptionToDb(buildMoveException(occ, target, Date.now())), 'session.saveFailed')
        }
        onRestore={restoreSession}
      />

      <BreakConfigModal
        visible={isBreakOpen}
        onClose={() => setIsBreakOpen(false)}
        onUpdated={() => {
          setBreakSettings(getBreakSettings());
          refresh();
        }}
      />
      <ScreenTips
        screen="calendar"
        conditions={{
          'calendar-fold': !collapsed,
          'calendar-conflict': conflictIndex >= 0,
          'calendar-today': isOtherMonth,
          'calendar-schedule': conflictIndex < 0 && scheduleIndex >= 0,
        }}
        paused={
          isBreakOpen || conflictOpen || selectedTask !== null || sessionOcc !== null || detailOcc !== null || moveOcc !== null
        }
        bottomClearance={navClearance}
      />
      {alertElement}
    </View>
  );
}
