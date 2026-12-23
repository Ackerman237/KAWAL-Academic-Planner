import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useFocusEffect, useRouter } from 'expo-router';
import { useNavigation, usePreventRemove } from '@react-navigation/native';
import { Calendar as CalendarIcon, Clock } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import {
  AppButton,
  AppChip,
  AppDateSheet,
  AppDialog,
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
import { formatDateIndoShort, formatMinutesToTime, getLocalTimezoneLabel } from '../../../domain/time.ts';
import { formatCourseLabel } from '../../../domain/courseLabel.ts';
import { draftDueAt, isDraftChanged, newTaskDraft, type TaskDraft } from '../../../domain/taskForm.ts';
import { insertTaskSeriesToDb, insertTaskToDb, updateTaskInDb } from '../../../data/repositories/tasksRepo.ts';
import { saveTaskReminders } from '../../../data/repositories/remindersRepo.ts';
import { reconcileAlarmQueue } from '../../../data/repositories/alarmQueueRepo.ts';
import { runInTransaction } from '../../../data/db/client.ts';
import { CourseSheet } from './CourseSheet.tsx';
import { createStyles } from '../taskForm.styles.ts';

type ExitAction = Parameters<Parameters<typeof usePreventRemove>[1]>[0]['data']['action'];

const PRIORITIES: { value: TaskPriority; key: string }[] = [
  { value: 0, key: 'priority.low' },
  { value: 1, key: 'priority.medium' },
  { value: 2, key: 'priority.high' },
];

const MAX_SERIES = 16;

export interface TaskFormViewProps {
  availableCourses: Course[];
  /** Tugas yang sedang diubah; kosong berarti tugas baru. */
  task?: Task;
  /** Isian awal form ubah (dari `taskToDraft`). */
  initialDraft?: TaskDraft;
  onBack: () => void;
  onSaved: () => void;
}

export function TaskFormView({ availableCourses, task, initialDraft, onBack, onSaved }: TaskFormViewProps) {
  const { theme } = useTheme();
  const { colors, form } = theme.kawal;
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const navigation = useNavigation();
  const router = useRouter();

  const [initial, setInitial] = useState<TaskDraft>(() => initialDraft ?? newTaskDraft(Date.now()));
  const [draft, setDraft] = useState<TaskDraft>(initial);
  const [repeat, setRepeat] = useState(false);
  const [repeatWeeks, setRepeatWeeks] = useState<1 | 2>(1);
  const [repeatCount, setRepeatCount] = useState(2);
  const [picker, setPicker] = useState<'course' | 'date' | 'time' | null>(null);
  const [titleError, setTitleError] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [exitOpen, setExitOpen] = useState(false);
  const [needCourseOpen, setNeedCourseOpen] = useState(false);
  const exitActionRef = useRef<ExitAction | null>(null);
  const savingRef = useRef(false);

  const course = availableCourses.find((c) => c.id === draft.courseId) ?? availableCourses[0];
  const set = (patch: Partial<TaskDraft>) => setDraft((prev) => ({ ...prev, ...patch }));

  useEffect(() => {
    if (availableCourses.length === 0) setNeedCourseOpen(true);
  }, [availableCourses.length]);

  const isDirty = savedMessage === null && (isDraftChanged(initial, draft) || repeat);

  const reset = useCallback(() => {
    const next = initialDraft ?? newTaskDraft(Date.now());
    setInitial(next);
    setDraft(next);
    setRepeat(false);
    setRepeatWeeks(1);
    setRepeatCount(2);
    setTitleError(false);
    setSavedMessage(null);
    savingRef.current = false;
  }, [initialDraft]);

  const requestExit = useCallback(
    (action?: ExitAction) => {
      if (isDirty) {
        exitActionRef.current = action ?? null;
        setExitOpen(true);
        return;
      }
      if (action) navigation.dispatch(action);
      else {
        reset();
        onBack();
      }
    },
    [isDirty, navigation, onBack, reset]
  );

  const confirmExit = () => {
    setExitOpen(false);
    const action = exitActionRef.current;
    exitActionRef.current = null;
    reset();
    // Tombol kembali: tunggu `reset` terpasang supaya penjaga keluar tidak menahan lagi.
    setTimeout(() => (action ? navigation.dispatch(action) : onBack()), 0);
  };

  usePreventRemove(isDirty, ({ data }) => requestExit(data.action));

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        requestExit();
        return true;
      });
      return () => subscription.remove();
    }, [requestExit])
  );

  const save = () => {
    if (savingRef.current) return;
    if (!course) {
      setNeedCourseOpen(true);
      return;
    }
    if (!draft.title.trim()) {
      setTitleError(true);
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

    if (task) {
      // Langsung kembali ke layar asal; perubahan terlihat di sana.
      setSavedMessage('');
      setTimeout(onSaved, 0);
      return;
    }
    setSavedMessage(
      repeat
        ? t('taskForm.savedSeries', { count: repeatCount, course: course.name })
        : t('taskForm.savedOne', { title: next.title, course: course.name })
    );
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <AppTopBar
          variant="form"
          title={t(task ? 'taskForm.editTitle' : 'taskForm.title')}
          onBack={() => requestExit()}
          backLabel={t('actions.back')}
          actionLabel={t('actions.reset')}
          onAction={reset}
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
          value={course ? formatCourseLabel(course) : t('form.noCourseYet')}
          onPress={() => (course ? setPicker('course') : setNeedCourseOpen(true))}
        />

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
      </ScrollView>

      <CourseSheet
        visible={picker === 'course'}
        courses={availableCourses}
        selectedId={course?.id}
        onSelect={(c) => set({ courseId: c.id })}
        onClose={() => setPicker(null)}
      />
      <AppDateSheet visible={picker === 'date'} value={draft.dueDate} onChange={(dueDate) => set({ dueDate })} onClose={() => setPicker(null)} />
      <AppTimeSheet visible={picker === 'time'} value={draft.dueMinutes} onChange={(dueMinutes) => set({ dueMinutes })} onClose={() => setPicker(null)} />

      <AppDialog
        visible={exitOpen}
        onClose={() => setExitOpen(false)}
        closeLabel={t('form.continueFilling')}
        title={t('taskForm.cancelTitle')}
        message={t('form.unsaved')}
      >
        <AppButton title={t('form.cancelExit')} variant="danger" size="md" onPress={confirmExit} />
        <AppButton title={t('form.continueFilling')} variant="secondary" size="md" onPress={() => setExitOpen(false)} />
      </AppDialog>

      <AppDialog
        visible={needCourseOpen}
        onClose={() => {
          setNeedCourseOpen(false);
          onBack();
        }}
        closeLabel={t('actions.back')}
        title={t('form.courseNeeded')}
        message={t('taskForm.needCourseMsg')}
      >
        <AppButton
          title={t('form.createCourse')}
          size="md"
          onPress={() => {
            setNeedCourseOpen(false);
            router.replace('/(tabs)/courses');
          }}
        />
        <AppButton
          title={t('actions.back')}
          variant="secondary"
          size="md"
          onPress={() => {
            setNeedCourseOpen(false);
            onBack();
          }}
        />
      </AppDialog>

      <AppDialog
        visible={saveError !== null}
        onClose={() => setSaveError(null)}
        closeLabel={t('actions.understood')}
        title={t('tasks.saveFailed')}
        message={saveError ?? undefined}
      >
        <AppButton title={t('actions.understood')} size="md" onPress={() => setSaveError(null)} />
      </AppDialog>

      <AppDialog
        visible={!task && savedMessage !== null}
        onClose={() => {}}
        closeLabel={t('actions.understood')}
        title={t('form.saved')}
        message={savedMessage ?? undefined}
        dismissOnScrim={false}
      >
        <AppButton
          title={t('actions.understood')}
          size="md"
          onPress={() => {
            reset();
            onSaved();
          }}
        />
      </AppDialog>
    </SafeAreaView>
  );
}
