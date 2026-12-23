import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { View, Text, ScrollView, DeviceEventEmitter } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useRouter, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ChevronDown, ChevronUp, MoreHorizontal } from 'lucide-react-native';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import { AppChip } from '../../components/ui/kawal/AppChip.tsx';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { useKawalAlert } from '../../components/ui/useKawalAlert.tsx';
import { useMinuteClock } from '../../features/device/useMinuteClock.ts';
import { layoutAnimateNext } from '../../features/device/motion.ts';
import { addDays } from '../../domain/homeSummary.ts';
import { localTodayStr } from '../../domain/time.ts';
import { EARLY_END_HOUR, breakFor, buildAgenda, groupConflicts, shiftMonth, splitEarly } from '../../domain/agenda.ts';
import { displayBreakLabel } from '../../domain/breakLabels.ts';
import type { EventKind, Task } from '../../domain/types.ts';
import {
  buildCalendarViewData,
  deleteEventInDb,
  formatMinutesToTime,
  getEventsFromDb,
  getExceptionsFromDb,
  insertEventExceptionToDb,
  type CalendarOccurrence,
} from '../../data/repositories/calendarRepo.ts';
import { reconcileAlarmQueue } from '../../data/repositories/alarmQueueRepo.ts';
import { formatHomeDateHeader } from '../../data/repositories/homeRepo.ts';
import { getCoursesFromDb, createCourseMap } from '../../data/repositories/coursesRepo.ts';
import { getSemestersFromDb } from '../../data/repositories/semestersRepo.ts';
import { getTasksFromDb, toggleTaskDoneInDb } from '../../data/repositories/tasksRepo.ts';
import { getBreakSettings } from '../../data/repositories/breakSettingsRepo.ts';
import { monthsFull } from '../../i18n/dateNames.ts';
import { TaskDetailModal, type TaskDetailModalTask } from '../tasks/TaskDetailModal.tsx';
import { ClassSessionActionModal } from './components/ClassSessionActionModal.tsx';
import { BreakConfigModal } from './components/BreakConfigModal.tsx';
import { MonthCard } from './components/MonthCard.tsx';
import { AgendaRow } from './components/AgendaRow.tsx';
import { EmptyAgenda } from './components/EmptyAgenda.tsx';
import { ConflictGroup } from './components/ConflictGroup.tsx';
import { ConflictSheet } from './components/ConflictSheet.tsx';
import { ScheduleDetailSheet } from './components/ScheduleDetailSheet.tsx';
import { useCalendarGestures } from './useCalendarGestures.ts';
import { createStyles } from './calendar.styles.ts';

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
  const { colors, calendar, space } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { showAlert, alertElement } = useKawalAlert();
  const { date: paramDate } = useLocalSearchParams<{ date?: string }>();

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
  const [conflict, setConflict] = useState<ConflictSelection | null>(null);
  const [conflictOpen, setConflictOpen] = useState(false);
  const [earlyOpen, setEarlyOpen] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const { collapsed, setCollapsed, rootHandlers, scrollHandlers } = useCalendarGestures();

  const refresh = () => setRefreshKey((k) => k + 1);

  useEffect(() => {
    if (paramDate && /^\d{4}-\d{2}-\d{2}$/.test(paramDate)) setSelectedDate(paramDate);
  }, [paramDate]);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('scrollToTop_calendar', () => {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    });
    return () => sub.remove();
  }, []);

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

  const toggleTask = (task: Task) => {
    try {
      toggleTaskDoneInDb(task.id, task.status !== 'DONE');
    } catch (err: any) {
      showAlert({ title: t('home.updateFailed'), message: err?.message || t('calendar.toggleFailed'), variant: 'danger' });
      return;
    }
    refresh();
  };

  // Yang dibatalkan atau dipindah tetap memakai lembar sesi lama (pulihkan, catatan pindah).
  const openSchedule = (occ: CalendarOccurrence) => {
    if (occ.isCancelled || occ.isMoved) setSessionOcc(occ);
    else setDetailOcc(occ);
  };

  // Alasan dan catatan pembatalan masih diisi di lembar sesi lama.
  const cancelSession = (occ: CalendarOccurrence) => {
    setDetailOcc(null);
    setConflictOpen(false);
    setSessionOcc(occ);
  };

  const removeSchedule = (remove: () => void) => {
    try {
      remove();
      reconcileAlarmQueue();
    } catch (err: any) {
      showAlert({ title: t('home.updateFailed'), message: err?.message || t('calendar.deleteFailed'), variant: 'danger' });
      return;
    }
    setDetailOcc(null);
    refresh();
  };

  const [year, monthNumber] = selectedDate.split('-');
  const isOtherMonth = selectedDate.slice(0, 7) !== today.slice(0, 7);
  const isBlank = data.events.length === 0 && data.tasks.length === 0;
  const filterLabel = t(FILTERS.find((f) => f.key === filter)!.labelKey);
  const dateHeader = formatHomeDateHeader(Date.parse(`${selectedDate}T12:00:00`));
  const EarlyIcon = earlyOpen ? ChevronUp : ChevronDown;

  const renderItem = (item: (typeof items)[number], index: number) => {
    const last = index === visibleItems.length - 1;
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
          onResolve={() => {
            setConflict(item);
            setConflictOpen(true);
          }}
          onPressItem={openSchedule}
        />
      );
    }

    const occ = item.occurrence;
    const note = occ.isCancelled
      ? [t('calendar.cancelledBadge'), occ.exceptionNote].filter(Boolean).join(' · ')
      : occ.isConflicted
        ? occ.conflictDetails
        : undefined;
    return (
      <AgendaRow
        key={occ.id}
        start={start}
        end={formatMinutesToTime(occ.endMin)}
        title={occ.title}
        room={occ.room}
        note={note}
        tone={occ.isCancelled ? 'muted' : occ.isConflicted ? 'conflict' : occ.id === activeId ? 'active' : 'normal'}
        struck={occ.isCancelled}
        last={last}
        onPress={() => openSchedule(occ)}
        accessibilityLabel={
          occ.isCancelled
            ? t('calendar.cancelledA11y', { title: occ.title })
            : occ.isConflicted
              ? t('calendar.conflictCardA11y', { title: occ.title })
              : occ.courseId
                ? t('calendar.sessionA11y', { title: occ.title })
                : t('calendar.personalA11y', { title: occ.title })
        }
      />
    );
  };

  return (
    <View style={styles.screen} {...rootHandlers}>
      <View style={[styles.top, { paddingTop: Math.max(calendar.top, insets.top + space.s16) }]}>
        <View style={styles.header}>
          <View style={styles.headerTitle}>
            <Text style={styles.year}>{year}</Text>
            <Text style={styles.month} accessibilityRole="header">{monthsFull()[Number(monthNumber) - 1]}</Text>
          </View>
          {isOtherMonth && (
            <Pressable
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

        <MonthCard
          cells={view.monthMatrix}
          selected={selectedDate}
          today={today}
          collapsed={collapsed}
          hasItems={(date) => (view.monthIndicators[date]?.count ?? 0) > 0}
          onSelect={setSelectedDate}
          onShift={(offset) =>
            setSelectedDate((date) => (collapsed ? addDays(date, offset * 7) : shiftMonth(date, offset)))
          }
          onExpand={() => setCollapsed(false)}
        />
      </View>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
        {...scrollHandlers}
      >
        <View style={styles.agenda}>
          <View style={styles.agendaHeader}>
            <Text style={styles.agendaDate}>{dateHeader}</Text>
            <Text style={styles.agendaCount}>{t('calendar.agendaCount', { count: counts.ALL })}</Text>
          </View>

          <ScrollView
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
          </ScrollView>

          {items.length === 0 ? (
            isBlank ? (
              <EmptyAgenda
                title={t('calendar.noScheduleTitle')}
                body={t('calendar.noScheduleBody')}
                actionLabel={t('calendar.addSchedule')}
                actionAdds
                onAction={() => router.push('/(tabs)/add?type=schedule')}
              />
            ) : filter === 'ALL' ? (
              <EmptyAgenda title={t('calendar.emptyAllTitle')} body={t('calendar.emptyAllSub')} />
            ) : (
              <EmptyAgenda
                title={t('calendar.emptyFilterTitle', { label: filterLabel.toLowerCase() })}
                body={t('calendar.emptyFilterSub')}
                actionLabel={t('calendar.resetFilter')}
                onAction={() => setFilter('ALL')}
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
              {visibleItems.map(renderItem)}
            </View>
          )}
        </View>
      </ScrollView>

      <TaskDetailModal
        task={selectedTask}
        visible={selectedTask !== null}
        onClose={() => setSelectedTask(null)}
        onToggleDone={(task) => {
          toggleTask(task);
          setSelectedTask(null);
        }}
        onTaskUpdated={refresh}
      />

      <ScheduleDetailSheet
        occurrence={detailOcc}
        event={data.events.find((e) => e.id === detailOcc?.eventId)}
        onClose={() => setDetailOcc(null)}
        onCancelSession={cancelSession}
        onDeleteOne={(occ) =>
          removeSchedule(() =>
            insertEventExceptionToDb({
              id: `exc-${occ.eventId}-${occ.date}`,
              eventId: occ.eventId,
              date: occ.date,
              type: 'DELETED',
              createdAt: Date.now(),
            })
          )
        }
        onDeleteAll={(occ) => removeSchedule(() => deleteEventInDb(occ.eventId))}
      />

      <ConflictSheet
        visible={conflictOpen}
        dateLabel={dateHeader}
        startMin={conflict?.startMin ?? 0}
        endMin={conflict?.endMin ?? 0}
        occurrences={conflict?.occurrences ?? []}
        onClose={() => setConflictOpen(false)}
        onCancelSession={cancelSession}
      />

      <ClassSessionActionModal
        visible={sessionOcc !== null}
        occurrence={sessionOcc}
        onClose={() => setSessionOcc(null)}
        onRefresh={() => {
          reconcileAlarmQueue();
          refresh();
          setSessionOcc(null);
        }}
        onNavigateToCourse={(courseId) => router.push({ pathname: '/course/[id]', params: { id: courseId } })}
      />

      <BreakConfigModal
        visible={isBreakOpen}
        onClose={() => setIsBreakOpen(false)}
        onUpdated={() => {
          setBreakSettings(getBreakSettings());
          refresh();
        }}
      />
      {alertElement}
    </View>
  );
}
