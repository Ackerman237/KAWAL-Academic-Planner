import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { View, Text, ScrollView, DeviceEventEmitter } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useRouter, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { MoreHorizontal } from 'lucide-react-native';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import { AppChip } from '../../components/ui/kawal/AppChip.tsx';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { useKawalAlert } from '../../components/ui/useKawalAlert.tsx';
import { useMinuteClock } from '../../features/device/useMinuteClock.ts';
import { localTodayStr } from '../../domain/time.ts';
import { breakFor, buildAgenda, shiftMonth } from '../../domain/agenda.ts';
import { displayBreakLabel } from '../../domain/breakLabels.ts';
import type { EventKind, Task } from '../../domain/types.ts';
import {
  buildCalendarViewData,
  formatMinutesToTime,
  getEventsFromDb,
  getExceptionsFromDb,
  type CalendarOccurrence,
} from '../../data/repositories/calendarRepo.ts';
import { formatHomeDateHeader } from '../../data/repositories/homeRepo.ts';
import { getCoursesFromDb, createCourseMap } from '../../data/repositories/coursesRepo.ts';
import { getSemestersFromDb } from '../../data/repositories/semestersRepo.ts';
import { getTasksFromDb, toggleTaskDoneInDb } from '../../data/repositories/tasksRepo.ts';
import { getBreakSettings } from '../../data/repositories/breakSettingsRepo.ts';
import { monthsFull } from '../../i18n/dateNames.ts';
import { TaskDetailModal, type TaskDetailModalTask } from '../tasks/TaskDetailModal.tsx';
import ConflictWarningModal, { type ConflictModalData } from '../modals/ConflictWarningModal.tsx';
import { ClassSessionActionModal } from './components/ClassSessionActionModal.tsx';
import { BreakConfigModal } from './components/BreakConfigModal.tsx';
import { MonthCard } from './components/MonthCard.tsx';
import { AgendaRow } from './components/AgendaRow.tsx';
import { EmptyAgenda } from './components/EmptyAgenda.tsx';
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

const CATEGORY_KEYS: Record<string, string> = {
  ORGANIZATION: 'calendar.catOrg',
  SELF_STUDY: 'calendar.catSelf',
  COMMITTEE: 'calendar.catCommittee',
  HEALTH: 'calendar.catHealth',
  WORK: 'calendar.catWork',
  OTHER: 'calendar.catOther',
  PERSONAL: 'calendar.catPersonal',
};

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
  const [conflictData, setConflictData] = useState<ConflictModalData | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const scrollRef = useRef<ScrollView>(null);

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
    return buildAgenda(
      occurrences,
      filter === 'ALL' || filter === 'TASK' ? dayTasks : [],
      slot && { ...slot, label: displayBreakLabel(breakSettings.label) }
    );
  }, [view, dayTasks, filter, selectedDate, breakSettings]);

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

  const openConflict = (occ: CalendarOccurrence) => {
    const pair = view.conflicts.find((c) => c.occA.id === occ.id || c.occB.id === occ.id);
    if (!pair) return;
    const range = (o: CalendarOccurrence) => `${formatMinutesToTime(o.startMin)}–${formatMinutesToTime(o.endMin)}`;
    setConflictData({
      courseName: pair.occA.courseName ?? pair.occA.title,
      existingTime: range(pair.occA),
      existingRoom: pair.occA.room ?? t('calendar.roomUnset'),
      incomingName: pair.occB.courseName ?? pair.occB.title,
      incomingTime: range(pair.occB),
      incomingRoom: pair.occB.room ?? t('calendar.roomUnset'),
      overlapMinutes: String(pair.overlapMinutes),
      mode: 'info',
    });
  };

  const personalNote = (occ: CalendarOccurrence) =>
    [
      occ.category && t('calendar.category', { name: t(CATEGORY_KEYS[occ.category] ?? 'calendar.catPersonal') }),
      occ.notes || t('calendar.noNotes'),
    ]
      .filter(Boolean)
      .join('\n');

  const [year, monthNumber] = selectedDate.split('-');
  const isOtherMonth = selectedDate.slice(0, 7) !== today.slice(0, 7);
  const isBlank = data.events.length === 0 && data.tasks.length === 0;
  const filterLabel = t(FILTERS.find((f) => f.key === filter)!.labelKey);

  return (
    <View style={styles.screen}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[styles.content, { paddingTop: Math.max(calendar.top, insets.top + space.s16) }]}
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
      >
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
          hasItems={(date) => (view.monthIndicators[date]?.count ?? 0) > 0}
          onSelect={setSelectedDate}
          onShiftMonth={(offset) => setSelectedDate((date) => shiftMonth(date, offset))}
        />

        <View style={styles.agenda}>
          <View style={styles.agendaHeader}>
            <Text style={styles.agendaDate}>{formatHomeDateHeader(Date.parse(`${selectedDate}T12:00:00`))}</Text>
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
              {items.map((item, index) => {
                const last = index === items.length - 1;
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

                const occ = item.occurrence;
                const status = occ.isCancelled
                  ? [t('calendar.cancelledBadge'), occ.exceptionNote].filter(Boolean).join(' · ')
                  : occ.isConflicted
                    ? occ.conflictDetails
                    : !occ.courseId && expandedId === occ.id
                      ? personalNote(occ)
                      : undefined;
                return (
                  <AgendaRow
                    key={occ.id}
                    start={start}
                    end={formatMinutesToTime(occ.endMin)}
                    title={occ.title}
                    room={occ.room}
                    note={status}
                    tone={
                      occ.isCancelled ? 'muted' : occ.isConflicted ? 'conflict' : occ.id === activeId ? 'active' : 'normal'
                    }
                    struck={occ.isCancelled}
                    last={last}
                    onPress={() => {
                      if (occ.isConflicted && !occ.isCancelled) openConflict(occ);
                      else if (occ.courseId || occ.isCancelled) setSessionOcc(occ);
                      else setExpandedId((id) => (id === occ.id ? null : occ.id));
                    }}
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
              })}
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

      <ConflictWarningModal
        visible={conflictData !== null}
        data={conflictData}
        onClose={() => setConflictData(null)}
      />

      <ClassSessionActionModal
        visible={sessionOcc !== null}
        occurrence={sessionOcc}
        onClose={() => setSessionOcc(null)}
        onRefresh={() => {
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
