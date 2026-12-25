import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';
import { Calendar as CalendarIcon, Clock } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import {
  AppButton,
  AppChip,
  AppDateSheet,
  AppField,
  AppFieldGroup,
  AppReminderField,
  AppSelect,
  AppSquareCheck,
  AppStepper,
  AppTimeSheet,
  AppTopBar,
} from '../../../components/ui/kawal/index.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import type { Course, Task, TaskPriority } from '../../../domain/types.ts';
import { toAcademicTitleCase } from '../../../domain/sanitizer.ts';
import { formatDateIndoShort, formatMinutesToTime, getLocalTimezoneLabel, localTodayStr } from '../../../domain/time.ts';
import { formatCourseLabel } from '../../../domain/courseLabel.ts';
import { pickedCourse } from '../../../domain/coursePick.ts';
import { draftDueAt, isDraftChanged, newTaskDraft, type TaskDraft } from '../../../domain/taskForm.ts';
import { insertTaskSeriesToDb, insertTaskToDb, updateTaskInDb } from '../../../data/repositories/tasksRepo.ts';
import { saveTaskReminders } from '../../../data/repositories/remindersRepo.ts';
import { reconcileAlarmQueue } from '../../../data/repositories/alarmQueueRepo.ts';
import { ensureMeetingInDb, getCourseMeetings } from '../../../data/repositories/meetingsRepo.ts';
import { pickableMeetings, type MeetingItem } from '../../../domain/meetings.ts';
import { runInTransaction } from '../../../data/db/client.ts';
import { useExitGuard } from '../useExitGuard.ts';
import { meetingLabel } from '../../meetings/meetingText.ts';
import { CourseSheet } from './CourseSheet.tsx';
import { MeetingSheet } from './MeetingSheet.tsx';
import { showToast } from '../../../features/feedback/toast.ts';
import { ExitDialog, MessageDialog, NeedCourseDialog } from './FormDialogs.tsx';
import { ScreenTips } from '../../../features/tutorial/ScreenTips.tsx';
import { createStyles } from '../taskForm.styles.ts';
import { FadeScrollView } from '../../../components/ui/kawal/FadeScrollView.tsx';

const PRIORITIES: { value: TaskPriority; key: string }[] = [
  { value: 0, key: 'priority.low' },
  { value: 1, key: 'priority.medium' },
  { value: 2, key: 'priority.high' },
];

const MAX_SERIES = 16;

export interface TaskFormViewProps {
  availableCourses: Course[];
  /** Mata kuliah tugas baru bila form dibuka dari mata kuliah itu. */
  courseId?: string;
  /** Tugas yang sedang diubah; kosong berarti tugas baru. */
  task?: Task;
  /** Isian awal form ubah (dari `taskToDraft`). */
  initialDraft?: TaskDraft;
  /** Pertemuan asal yang sudah pasti (tugas dibuat dari detail pertemuan). */
  meeting?: MeetingItem;
  onBack: () => void;
  onSaved: () => void;
}

export function TaskFormView({ availableCourses, courseId, task, initialDraft, meeting, onBack, onSaved }: TaskFormViewProps) {
  const { theme } = useTheme();
  const { colors, form } = theme.kawal;
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const router = useRouter();

  const [initial, setInitial] = useState<TaskDraft>(() => initialDraft ?? newTaskDraft(Date.now(), courseId));
  const [draft, setDraft] = useState<TaskDraft>(initial);
  const [repeat, setRepeat] = useState(false);
  const [repeatWeeks, setRepeatWeeks] = useState<1 | 2>(1);
  const [repeatCount, setRepeatCount] = useState(2);
  const [picker, setPicker] = useState<'course' | 'meeting' | 'date' | 'time' | null>(null);
  const [titleError, setTitleError] = useState(false);
  const [courseError, setCourseError] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [needCourseOpen, setNeedCourseOpen] = useState(false);
  const savingRef = useRef(false);

  const course = pickedCourse(availableCourses, draft.courseId);
  const canPickMeeting = !meeting && !!course;
  const isPickingMeeting = picker === 'meeting';
  // Dibaca ulang saat lembarnya dibuka: layar ini tetap hidup selama tab lain dipakai.
  const meetings = useMemo(() => {
    if (!canPickMeeting) return [];
    const now = Date.now();
    return pickableMeetings(getCourseMeetings(course.id, now)?.items ?? [], localTodayStr(now), draft.meetingId);
  }, [canPickMeeting, course?.id, draft.meetingId, isPickingMeeting]);
  const source = meeting ?? meetings.find((item) => item.id === draft.meetingId);
  const set = (patch: Partial<TaskDraft>) => setDraft((prev) => ({ ...prev, ...patch }));

  useEffect(() => {
    if (availableCourses.length === 0) setNeedCourseOpen(true);
  }, [availableCourses.length]);

  const isDirty = !done && (isDraftChanged(initial, draft) || repeat);

  const reset = useCallback(() => {
    const next = initialDraft ?? newTaskDraft(Date.now(), courseId);
    setInitial(next);
    setDraft(next);
    setRepeat(false);
    setRepeatWeeks(1);
    setRepeatCount(2);
    setTitleError(false);
    setCourseError(false);
    setDone(false);
    savingRef.current = false;
  }, [initialDraft, courseId]);

  const exit = useExitGuard(isDirty, onBack, reset);

  const save = () => {
    if (savingRef.current) return;
    if (availableCourses.length === 0) {
      setNeedCourseOpen(true);
      return;
    }
    setCourseError(!course);
    if (!draft.title.trim()) {
      setTitleError(true);
      return;
    }
    if (!course) {
      setPicker('course');
      return;
    }

    const now = Date.now();
    const next: Task = {
      type: 'ASSIGNMENT',
      status: 'TODO',
      createdAt: now,
      ...task,
      id: task?.id ?? `task-${now}`,
      semesterId: course.semesterId,
      courseId: course.id,
      meetingId: source?.id,
      title: toAcademicTitleCase(draft.title),
      notes: draft.notes.trim() || undefined,
      dueAt: draftDueAt(draft),
      dueHasTime: !draft.allDay,
      priority: draft.priority,
      updatedAt: now,
    };

    savingRef.current = true;
    try {
      runInTransaction(() => {
        let saved = [next];
        if (source) ensureMeetingInDb(source);
        if (task) updateTaskInDb(next);
        else if (repeat) saved = insertTaskSeriesToDb(next, repeatCount, repeatWeeks);
        else insertTaskToDb(next);
        saved.forEach((item) => saveTaskReminders(item, draft.reminders));
      });
      reconcileAlarmQueue();
    } catch (err: any) {
      savingRef.current = false;
      setSaveError(err?.message || t('taskForm.saveFailed'));
      return;
    }

    // Kosongkan penjaga keluar dulu, baru tutup form; notifikasinya tampil di layar tujuan.
    setDone(true);
    setTimeout(() => {
      if (!task) reset();
      onSaved();
      showToast(task ? t('toast.changes') : repeat ? t('toast.taskSeries', { count: repeatCount }) : t('toast.task'));
    }, 0);
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <FadeScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <AppTopBar
          variant="form"
          title={t(task ? 'taskForm.editTitle' : 'taskForm.title')}
          onBack={exit.requestExit}
          backLabel={t('actions.back')}
        />

        <AppField
          label={t('taskForm.fieldTitle')}
          placeholder={t('taskForm.titlePh')}
          value={draft.title}
          onChangeText={(title) => {
            setTitleError(false);
            set({ title });
          }}
          error={titleError ? t('taskForm.titleRequired') : undefined}
          multiline
          submitBehavior="blurAndSubmit"
          style={styles.titleInput}
          spellCheck={false}
          autoComplete="off"
          importantForAutofill="no"
        />

        <AppSelect
          label={t('taskForm.course')}
          value={course ? formatCourseLabel(course) : t(availableCourses.length ? 'form.pickCourse' : 'form.noCourseYet')}
          empty={!course}
          error={courseError && !course ? t('form.courseMissing') : undefined}
          onPress={() => (availableCourses.length ? setPicker('course') : setNeedCourseOpen(true))}
        />

        {canPickMeeting && meetings.length > 0 && (
          <AppSelect
            label={t('taskForm.fromMeeting')}
            value={source ? meetingLabel(t, source) : t('taskForm.noMeeting')}
            onPress={() => setPicker('meeting')}
          />
        )}

        <AppFieldGroup label={t('taskForm.due')}>
          <View style={styles.dueRow}>
            <Pressable
              style={styles.dueBox}
              onPress={() => setPicker('date')}
              accessibilityRole="button"
              accessibilityLabel={t('taskForm.pickDateA11y')}
            >
              <CalendarIcon size={form.icon} color={colors.textMuted} />
              <View>
                <Text style={styles.dueLabel}>{t('taskForm.date')}</Text>
                <Text style={styles.dueValue}>{formatDateIndoShort(draft.dueDate)}</Text>
              </View>
            </Pressable>
            <Pressable
              style={[styles.dueBox, draft.allDay && styles.disabled]}
              disabled={draft.allDay}
              onPress={() => setPicker('time')}
              accessibilityRole="button"
              accessibilityLabel={t('taskForm.pickTimeA11y')}
            >
              <Clock size={form.icon} color={colors.textMuted} />
              <View>
                <Text style={styles.dueLabel}>{t('taskForm.at')}</Text>
                <Text style={styles.dueValue}>
                  {draft.allDay ? '--:--' : `${formatMinutesToTime(draft.dueMinutes)} ${getLocalTimezoneLabel()}`}
                </Text>
              </View>
            </Pressable>
          </View>
          <AppSquareCheck label={t('taskForm.allDay')} checked={draft.allDay} onPress={() => set({ allDay: !draft.allDay })} />
        </AppFieldGroup>

        <AppFieldGroup label={t('taskForm.priority')}>
          <View style={styles.priorityRow}>
            {PRIORITIES.map((option) => (
              <AppChip
                key={option.value}
                size="md"
                fill
                label={t(option.key)}
                selected={draft.priority === option.value}
                onPress={() => set({ priority: option.value })}
              />
            ))}
          </View>
        </AppFieldGroup>

        <AppField
          label={t('taskForm.notes')}
          placeholder={t('taskForm.notesPh')}
          value={draft.notes}
          onChangeText={(notes) => set({ notes })}
          multiline
          spellCheck={false}
          autoComplete="off"
          importantForAutofill="no"
        />

        {!task && (
          <View style={styles.repeat}>
            <AppSquareCheck label={t('taskForm.weekly')} checked={repeat} onPress={() => setRepeat(!repeat)} />
            {repeat && (
              <>
                <View style={styles.priorityRow}>
                  <AppChip fill label={t('form.everyWeek')} selected={repeatWeeks === 1} onPress={() => setRepeatWeeks(1)} />
                  <AppChip fill label={t('form.everyTwoWeeks')} selected={repeatWeeks === 2} onPress={() => setRepeatWeeks(2)} />
                </View>
                <AppStepper
                  value={repeatCount}
                  min={2}
                  max={MAX_SERIES}
                  onChange={setRepeatCount}
                  lessLabel={t('taskForm.lessA11y')}
                  moreLabel={t('taskForm.moreA11y')}
                  valueLabel={t('taskForm.moduleCount')}
                  suffix={t('taskForm.countSuffix')}
                />
                <Text style={styles.repeatInfo}>
                  {t('taskForm.info', {
                    count: repeatCount,
                    title: draft.title.trim() || t('taskForm.defaultName'),
                    every: t(repeatWeeks === 1 ? 'taskForm.everyWeekLower' : 'taskForm.everyTwoWeeksLower'),
                  })}
                </Text>
              </>
            )}
          </View>
        )}

        <AppReminderField value={draft.reminders} onChange={(reminders) => set({ reminders })} />

        <AppButton title={t(task ? 'taskForm.saveEdit' : 'taskForm.save')} onPress={save} />
      </FadeScrollView>

      <CourseSheet
        visible={picker === 'course'}
        courses={availableCourses}
        selectedId={course?.id}
        onSelect={(c) => set({ courseId: c.id, meetingId: c.id === course?.id ? draft.meetingId : undefined })}
        onClose={() => setPicker(null)}
      />
      <MeetingSheet
        visible={isPickingMeeting}
        meetings={meetings}
        selectedId={source?.id}
        onSelect={(meetingId) => set({ meetingId })}
        onClose={() => setPicker(null)}
      />
      <AppDateSheet visible={picker === 'date'} value={draft.dueDate} onChange={(dueDate) => set({ dueDate })} onClose={() => setPicker(null)} />
      <AppTimeSheet visible={picker === 'time'} value={draft.dueMinutes} onChange={(dueMinutes) => set({ dueMinutes })} onClose={() => setPicker(null)} />

      <ExitDialog title={t('taskForm.cancelTitle')} {...exit.dialog} />
      <NeedCourseDialog
        visible={needCourseOpen}
        message={t('taskForm.needCourseMsg')}
        onCreate={() => {
          setNeedCourseOpen(false);
          router.replace('/(tabs)/courses');
        }}
        onClose={() => {
          setNeedCourseOpen(false);
          onBack();
        }}
      />
      <ScreenTips screen="task-form" paused={picker !== null || needCourseOpen} />
      <MessageDialog title={t('tasks.saveFailed')} message={saveError} onDone={() => setSaveError(null)} />
    </SafeAreaView>
  );
}
