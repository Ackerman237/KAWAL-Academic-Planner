import React, { useState, useMemo, useCallback } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ChevronDown, ChevronRight, Trash2 } from 'lucide-react-native';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import { AppButton } from '../../components/ui/kawal/AppButton.tsx';
import { AppDialog } from '../../components/ui/kawal/AppDialog.tsx';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { layoutAnimateNext } from '../../features/device/motion.ts';
import { useKawalAlert } from '../../components/ui/useKawalAlert.tsx';
import { UndoSnackbar } from '../../components/ui/UndoSnackbar.tsx';
import {
  deleteCourseInDb,
  formatCourseInfo,
  getCourseByIdFromDb,
} from '../../data/repositories/coursesRepo.ts';
import { getEventsFromDb, getExceptionsFromDb } from '../../data/repositories/calendarRepo.ts';
import { getTasksFromDb, toggleTaskDoneInDb } from '../../data/repositories/tasksRepo.ts';
import { reconcileAlarmQueue } from '../../data/repositories/alarmQueueRepo.ts';
import { partitionCourseEvents, type CourseEventHistoryItem } from '../../domain/courseSchedule.ts';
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
import { DetailRow } from './components/DetailRow.tsx';
import { DetailTaskCard } from './components/DetailTaskCard.tsx';
import { createStyles } from './courseDetail.styles.ts';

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
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const refresh = useCallback(() => setRefreshKey((k) => k + 1), []);
  useFocusEffect(refresh);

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
      ...partitionCourseEvents(events, exceptions, now),
      nextClass: next.current ?? next.after,
      isOngoing: next.state === 'ongoing',
      tasks: getTasksFromDb(course.semesterId)
        .filter((task) => task.courseId === course.id && !task.deletedAt)
        .sort((a, b) => a.dueAt - b.dueAt),
    };
  }, [id, refreshKey]);

  const goBack = () => router.back();

  if (!data) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.notFound}>
          <Text style={styles.name}>{t('courses.notFound')}</Text>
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
      showAlert({ title: t('tasks.saveFailed'), message: err?.message ?? '', variant: 'danger' });
      return false;
    }
    reconcileAlarmQueue();
    layoutAnimateNext();
    refresh();
    return true;
  };

  const toggleTask = (task: Task) => {
    const done = task.status !== 'DONE';
    if (setTaskDone(task.id, done) && done) setUndoTask({ taskId: task.id, title: task.title });
  };

  const deleteCourse = () => {
    setIsDeleteOpen(false);
    try {
      deleteCourseInDb(course.id);
    } catch (err: any) {
      showAlert({ title: t('tasks.saveFailed'), message: err?.message ?? '', variant: 'danger' });
      return;
    }
    reconcileAlarmQueue();
    goBack();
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
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.bar}>
          <Pressable
            style={styles.barSlot}
            onPress={goBack}
            accessibilityRole="button"
            accessibilityLabel={t('actions.back')}
          >
            <ArrowLeft size={layout.backIcon} strokeWidth={2} color={colors.text} />
          </Pressable>
          <Text style={styles.barTitle}>{t('courses.detailTitle')}</Text>
          <Pressable
            style={[styles.barSlot, styles.barSlotRight]}
            onPress={() => setIsDeleteOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={t('courses.deleteOne')}
          >
            <Trash2 size={layout.actionIcon} strokeWidth={2} color={colors.text} />
          </Pressable>
        </View>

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
          <Text style={styles.sectionTitle}>
            {t('courses.scheduleHeading', { count: routineSchedules.length })}
          </Text>
          {routineSchedules.length === 0 && <Text style={styles.sectionEmpty}>{t('courses.noSchedule')}</Text>}
          {routineSchedules.map((event) => (
            <DetailRow
              key={event.id}
              title={scheduleDay(event)}
              subtitle={joinParts(
                event.kind === 'PRACTICUM' ? t('courses.practicumLabel') : undefined,
                event.room,
              )}
              right={timeRange(event.startMin, event.endMin)}
            />
          ))}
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
      </ScrollView>

      <AppDialog
        visible={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        closeLabel={t('actions.cancel')}
        title={t('courses.deleteOneTitle', { name: course.name })}
        message={t('courses.deleteOneMsg', {
          schedules: routineSchedules.length + upcomingExams.length,
          tasks: tasks.length,
        })}
      >
        <AppButton title={t('courses.deleteOne')} variant="danger" size="md" onPress={deleteCourse} />
        <AppButton title={t('actions.cancel')} variant="secondary" size="md" onPress={() => setIsDeleteOpen(false)} />
      </AppDialog>

      <TaskDetailModal
        task={selectedTask}
        visible={selectedTask !== null}
        onClose={() => setSelectedTask(null)}
        onToggleDone={toggleTask}
        onTaskUpdated={refresh}
        onDeleted={refresh}
      />

      <UndoSnackbar
        visible={undoTask !== null}
        message={undoTask ? t('courses.taskDoneToast', { title: undoTask.title }) : ''}
        onUndo={() => {
          if (undoTask && setTaskDone(undoTask.taskId, false)) setUndoTask(null);
        }}
        onDismiss={() => setUndoTask(null)}
      />
      {alertElement}
    </SafeAreaView>
  );
}
