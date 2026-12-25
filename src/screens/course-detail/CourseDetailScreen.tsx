import React, { useState, useMemo, useCallback } from 'react';
import { View, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronRight } from 'lucide-react-native';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import { AppButton } from '../../components/ui/kawal/AppButton.tsx';
import { AppKayoEmpty } from '../../components/ui/kawal/AppKayo.tsx';
import { AppDetailBar } from '../../components/ui/kawal/AppDetailBar.tsx';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { layoutAnimateNext } from '../../features/device/motion.ts';
import { useKawalAlert } from '../../components/ui/useKawalAlert.tsx';
import { AppUndoToast } from '../../components/ui/kawal/AppUndoToast.tsx';
import {
  formatCourseInfo,
  getCourseByIdFromDb,
} from '../../data/repositories/coursesRepo.ts';
import { getEventsFromDb, getExceptionsFromDb, updateEventInDb } from '../../data/repositories/calendarRepo.ts';
import { getTasksFromDb, toggleTaskDoneInDb } from '../../data/repositories/tasksRepo.ts';
import { useWidgetDone } from '../../features/widget/useWidgetDone.ts';
import { reconcileAlarmQueue } from '../../data/repositories/alarmQueueRepo.ts';
import { partitionCourseEvents, type CourseEventHistoryItem } from '../../domain/courseSchedule.ts';
import { isScheduleDone, setScheduleDone } from '../../domain/scheduleActive.ts';
import { getSemestersFromDb } from '../../data/repositories/semestersRepo.ts';
import { addDays, findNextClass } from '../../domain/homeSummary.ts';
import {
  formatDateIndoDay,
  formatDateIndoShort,
  formatMinutesToTime,
  localDateStr,
} from '../../domain/time.ts';
import type { Event, Task } from '../../domain/types.ts';
import { daysFull } from '../../i18n/dateNames.ts';
import { TaskDetailModal } from '../tasks/TaskDetailModal.tsx';
import { latestMeetings } from '../../domain/meetings.ts';
import { EMPTY_CONTENT, getCourseMeetings } from '../../data/repositories/meetingsRepo.ts';
import { MeetingRow } from '../meetings/components/MeetingRow.tsx';
import { DetailRow } from './components/DetailRow.tsx';
import { DetailTaskCard } from './components/DetailTaskCard.tsx';
import { ScreenTips } from '../../features/tutorial/ScreenTips.tsx';
import { createStyles } from './courseDetail.styles.ts';
import { FadeScrollView } from '../../components/ui/kawal/FadeScrollView.tsx';

const timeRange = (startMin: number, endMin: number) =>
  `${formatMinutesToTime(startMin)} – ${formatMinutesToTime(endMin)}`;

const joinParts = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(' · ');

export default function CourseDetailScreen() {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { colors, courseDetail: layout } = theme.kawal;
  const { t } = useTranslation();
  const { showAlert, alertElement } = useKawalAlert();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [undoTask, setUndoTask] = useState<{ taskId: string; title: string } | null>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const refresh = useCallback(() => setRefreshKey((k) => k + 1), []);
  useFocusEffect(refresh);
  useWidgetDone(refresh);

  const data = useMemo(() => {
    const course = id ? getCourseByIdFromDb(id) : undefined;
    if (!course) return null;
    const now = Date.now();
    const today = localDateStr(now);
    const clock = new Date(now);
    const events = getEventsFromDb(course.semesterId).filter((e) => e.courseId === course.id && !e.deletedAt);
    const eventIds = new Set(events.map((e) => e.id));
    const exceptions = getExceptionsFromDb().filter((ex) => eventIds.has(ex.eventId));
    const classes = events.filter((e) => e.kind !== 'EXAM');
    const next = findNextClass(classes, exceptions, today, clock.getHours() * 60 + clock.getMinutes());
    return {
      course,
      now,
      today,
      semesterEnd: getSemestersFromDb().find((s) => s.id === course.semesterId)?.endDate,
      ...partitionCourseEvents(events, exceptions, now),
      nextClass: next.current ?? next.after,
      isOngoing: next.state === 'ongoing',
      meetings: getCourseMeetings(course.id, now),
      tasks: getTasksFromDb(course.semesterId)
        .filter((task) => task.courseId === course.id && !task.deletedAt)
        .sort((a, b) => a.dueAt - b.dueAt),
    };
  }, [id, refreshKey]);

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!data) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.notFound}>
          <AppKayoEmpty mood="calm" item="magnifier" />
          <Text style={[styles.name, styles.notFoundText]}>{t('courses.notFound')}</Text>
          <AppButton title={t('actions.back')} onPress={goBack} />
        </View>
      </SafeAreaView>
    );
  }

  const { course, now, today, routineSchedules, upcomingExams, historyItems, tasks, nextClass, isOngoing } = data;
  const activeTasks = tasks.filter((task) => task.status !== 'DONE');
  const doneTasks = tasks.filter((task) => task.status === 'DONE').reverse();

  const scheduleDay = (event: Event) =>
    event.weekday ? (daysFull()[event.weekday % 7] ?? '') : formatDateIndoDay(event.date ?? today);

  const nextDay = (date: string) =>
    date === today
      ? t('courses.today')
      : date === addDays(today, 1)
        ? t('courses.tomorrow')
        : formatDateIndoShort(date);

  const historyStatus = (item: CourseEventHistoryItem) =>
    t(
      item.status === 'CANCELLED'
        ? 'courses.statusCancelled'
        : item.status === 'MOVED'
          ? 'courses.statusMoved'
          : 'courses.statusCompleted',
    );

  const setTaskDone = (taskId: string, done: boolean): boolean => {
    try {
      toggleTaskDoneInDb(taskId, done);
    } catch (err: any) {
      showAlert({ title: t('tasks.saveFailed'), message: err?.message ?? '' });
      return false;
    }
    reconcileAlarmQueue();
    layoutAnimateNext();
    refresh();
    return true;
  };

  const toggleSchedule = (event: Event) => {
    const clock = new Date();
    const done = !isScheduleDone(event, data.semesterEnd, today);
    try {
      updateEventInDb(
        setScheduleDone(event, done, data.semesterEnd, {
          today: localDateStr(clock.getTime()),
          minutes: clock.getHours() * 60 + clock.getMinutes(),
          time: clock.getTime(),
        })
      );
    } catch (err: any) {
      showAlert({ title: t('tasks.saveFailed'), message: err?.message ?? '' });
      return;
    }
    reconcileAlarmQueue();
    refresh();
  };

  const scheduleRow = (event: Event) => {
    const weekly = event.repeat === 'WEEKLY';
    const done = isScheduleDone(event, data.semesterEnd, today);
    const tag = t(event.kind === 'PRACTICUM' ? 'courses.practicumLabel' : 'courses.lectureTag');
    return (
      <DetailRow
        key={event.id}
        title={scheduleDay(event)}
        tag={tag}
        subtitle={joinParts(timeRange(event.startMin, event.endMin), event.room)}
        note={done ? t('courses.scheduleDone') : undefined}
        toggle={
          weekly
            ? {
                value: !done,
                label: t('courses.scheduleActiveA11y', { name: `${tag} ${scheduleDay(event)}` }),
                onPress: () => toggleSchedule(event),
              }
            : undefined
        }
      />
    );
  };

  const toggleTask = (task: Task) => {
    const done = task.status !== 'DONE';
    if (setTaskDone(task.id, done) && done) setUndoTask({ taskId: task.id, title: task.title });
  };

  const taskCard = (task: Task) => (
    <DetailTaskCard
      key={task.id}
      task={task}
      now={now}
      onOpen={() => setSelectedTask(task)}
      onToggle={() => toggleTask(task)}
    />
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <FadeScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <AppDetailBar
          title={t('courses.detailTitle')}
          onBack={goBack}
          backLabel={t('actions.back')}
          onEdit={() => router.push({ pathname: '/course-form', params: { id: course.id } })}
          editLabel={t('addCourse.editTitle')}
        />

        <View style={styles.head}>
          <Text style={styles.info}>{formatCourseInfo(course)}</Text>
          <Text style={styles.name} accessibilityRole="header">{course.name}</Text>
          {!!course.lecturer && <Text style={styles.lecturer}>{course.lecturer}</Text>}
        </View>

        {nextClass && (
          <View style={styles.next}>
            <Text style={styles.nextLabel}>{t(isOngoing ? 'courses.ongoing' : 'courses.next')}</Text>
            <Text style={styles.nextTime}>
              {joinParts(nextDay(nextClass.date), timeRange(nextClass.startMin, nextClass.endMin))}
            </Text>
            {!!nextClass.room && <Text style={styles.nextRoom}>{nextClass.room}</Text>}
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('meetings.heading', { count: data.meetings?.total ?? 0 })}</Text>
          {latestMeetings(data.meetings?.items ?? [], today).map((item) => (
            <MeetingRow
              key={item.id}
              item={item}
              content={data.meetings?.contents.get(item.id) ?? EMPTY_CONTENT}
              onPress={() => router.push({ pathname: '/meeting/[id]', params: { id: item.id, courseId: course.id } })}
            />
          ))}
          <Pressable
            onPress={() => router.push({ pathname: '/meeting/list', params: { courseId: course.id } })}
            hitSlop={12}
            accessibilityRole="button"
          >
            <Text style={styles.link}>{t('meetings.seeAll')}</Text>
          </Pressable>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {t('courses.scheduleHeading', { count: routineSchedules.length })}
          </Text>
          {routineSchedules.length === 0 && <Text style={styles.sectionEmpty}>{t('courses.noSchedule')}</Text>}
          {routineSchedules.map(scheduleRow)}
        </View>

        {upcomingExams.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('courses.examHeading', { count: upcomingExams.length })}</Text>
            {upcomingExams.map((event) => (
              <DetailRow
                key={event.id}
                title={event.title}
                subtitle={joinParts(event.date ? formatDateIndoDay(event.date) : undefined, event.room)}
                right={formatMinutesToTime(event.startMin)}
              />
            ))}
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('courses.taskHeading', { count: activeTasks.length })}</Text>
          {activeTasks.length === 0 && <Text style={styles.sectionEmpty}>{t('courses.noActiveTasks')}</Text>}
          {activeTasks.map(taskCard)}
        </View>

        <AppButton
          title={t('courses.addTask')}
          size="md"
          onPress={() => router.push(`/(tabs)/add?type=task&courseId=${course.id}`)}
        />

        {(historyItems.length > 0 || doneTasks.length > 0) && (
          <View style={styles.section}>
            <Pressable
              style={styles.history}
              onPress={() => {
                layoutAnimateNext();
                setIsHistoryOpen((open) => !open);
              }}
              accessibilityRole="button"
              accessibilityState={{ expanded: isHistoryOpen }}
            >
              <Text style={styles.historyText}>{t('courses.history')}</Text>
              {isHistoryOpen ? (
                <ChevronDown size={layout.chevron} strokeWidth={2} color={colors.textMuted} />
              ) : (
                <ChevronRight size={layout.chevron} strokeWidth={2} color={colors.textMuted} />
              )}
            </Pressable>
            {isHistoryOpen && (
              <>
                {historyItems.map((item) => (
                  <DetailRow
                    key={item.id}
                    title={item.title}
                    subtitle={joinParts(historyStatus(item), formatDateIndoShort(item.date), item.room)}
                    note={item.note}
                    right={formatMinutesToTime(item.startMin)}
                  />
                ))}
                {doneTasks.map(taskCard)}
              </>
            )}
          </View>
        )}
      </FadeScrollView>

      <TaskDetailModal
        task={selectedTask}
        visible={selectedTask !== null}
        onClose={() => setSelectedTask(null)}
        onToggleDone={toggleTask}
        onTaskUpdated={refresh}
        onDeleted={refresh}
      />

      <AppUndoToast
        visible={undoTask !== null}
        message={undoTask ? t('courses.taskDoneToast', { title: undoTask.title }) : ''}
        onUndo={() => {
          if (undoTask && setTaskDone(undoTask.taskId, false)) setUndoTask(null);
        }}
        onDismiss={() => setUndoTask(null)}
      />
      <ScreenTips screen="course-detail" paused={selectedTask !== null || undoTask !== null} />
      {alertElement}
    </SafeAreaView>
  );
}
