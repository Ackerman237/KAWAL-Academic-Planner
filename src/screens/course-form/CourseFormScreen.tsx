import React, { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Trash2, User } from 'lucide-react-native';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import {
  AppButton,
  AppDialog,
  AppField,
  AppFieldGroup,
  AppSwitch,
  AppTimePair,
  AppTopBar,
} from '../../components/ui/kawal/index.ts';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { layoutAnimateNext } from '../../features/device/motion.ts';
import { daysShort } from '../../i18n/dateNames.ts';
import {
  deleteCourseInDb,
  getCourseByIdFromDb,
  getCoursesFromDb,
  insertCourseWithScheduleToDb,
  updateCourseInDb,
} from '../../data/repositories/coursesRepo.ts';
import { getEventsFromDb } from '../../data/repositories/calendarRepo.ts';
import { getTasksFromDb } from '../../data/repositories/tasksRepo.ts';
import { getSemestersFromDb } from '../../data/repositories/semestersRepo.ts';
import { reconcileAlarmQueue } from '../../data/repositories/alarmQueueRepo.ts';
import {
  CREDIT_OPTIONS,
  buildCourseSchedules,
  courseEndMin,
  courseFields,
  newCourseDraft,
  toggleDay,
  type CourseDraft,
} from '../../domain/courseForm.ts';
import { partitionCourseEvents } from '../../domain/courseSchedule.ts';
import { pickNextCourseColor } from '../../domain/courseColors.ts';
import { findWeeklyConflict } from '../../domain/scheduleEdit.ts';
import { WEEKDAYS } from '../../domain/scheduleForm.ts';
import { formatMinutesToTime, localTodayStr } from '../../domain/time.ts';
import {
  MAX_CLASS_NAME_LENGTH,
  MAX_COURSE_CODE_LENGTH,
  MAX_COURSE_NAME_LENGTH,
  MAX_LECTURER_NAME_LENGTH,
} from '../../domain/constants.ts';
import { showToast } from '../../features/feedback/toast.ts';
import { removeCourseFiles } from '../../features/meetings/files.ts';
import { useExitGuard } from '../add/useExitGuard.ts';
import { ExitDialog, MessageDialog } from '../add/components/FormDialogs.tsx';
import { Notice } from '../add/components/ScheduleFields.tsx';
import { createStyles } from './courseForm.styles.ts';
import { FadeScrollView } from '../../components/ui/kawal/FadeScrollView.tsx';

/** "Tambah Mata Kuliah" (26:10939) dan "Ubah Mata Kuliah" (26:11052). */
export default function CourseFormScreen() {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { colors, form } = theme.kawal;
  const { t } = useTranslation();
  const router = useRouter();
  const { id, semesterId } = useLocalSearchParams<{ id?: string; semesterId?: string }>();

  // Dibaca sekali saat dibuka, supaya isian tidak tertimpa ketika layar digambar ulang.
  const [data] = useState(() => {
    const course = id ? getCourseByIdFromDb(id) : undefined;
    const semesters = getSemestersFromDb();
    const semester = course
      ? semesters.find((s) => s.id === course.semesterId)
      : (semesters.find((s) => s.id === semesterId) ?? semesters.find((s) => s.isActive) ?? semesters[0]);
    return { course, semester };
  });
  const { course, semester } = data;

  const [initial] = useState<CourseDraft>(() => newCourseDraft(course));
  const [draft, setDraft] = useState(initial);
  const [submitted, setSubmitted] = useState(false);
  const [done, setDone] = useState(false);
  const [confirmClash, setConfirmClash] = useState(false);
  const [deleteMessage, setDeleteMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const set = (patch: Partial<CourseDraft>) => setDraft((prev) => ({ ...prev, ...patch }));
  const endMin = courseEndMin(draft);
  const duration = endMin - draft.startMin;
  const nameError = submitted && !draft.name.trim();
  const timeError = draft.addSchedule && endMin <= draft.startMin;
  const dayError = submitted && draft.addSchedule && draft.days.length === 0;

  const today = localTodayStr(Date.now());
  const clashes =
    draft.addSchedule && semester && !done
      ? draft.days.flatMap((weekday) => {
          const clash = findWeeklyConflict(
            getEventsFromDb(semester.id),
            { weekday, startMin: draft.startMin, endMin },
            today
          );
          return clash
            ? [`${clash.title} (${daysShort()[weekday - 1]}, ${formatMinutesToTime(clash.startMin)}–${formatMinutesToTime(clash.endMin)})`]
            : [];
        })
      : [];
  const clashText = `${t('scheduleForm.conflictDesc')} ${clashes.join(', ')}.`;

  const isDirty = !done && JSON.stringify(initial) !== JSON.stringify(draft);
  const goBack = useCallback(
    () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/courses')),
    [router]
  );
  const reset = useCallback(() => setDone(true), []);
  const exit = useExitGuard(isDirty, goBack, reset);

  /** Menutup layar setelah penjaga keluar tahu isiannya sudah tersimpan. */
  const leave = (then: () => void) => {
    setDone(true);
    setTimeout(then, 0);
  };

  const save = (ignoreClash = false) => {
    if (done) return;
    setSubmitted(true);
    if (!draft.name.trim() || timeError || (draft.addSchedule && draft.days.length === 0)) return;
    if (!semester) {
      setSaveError(t('courses.noActiveSemester'));
      return;
    }
    if (clashes.length > 0 && !ignoreClash) {
      setConfirmClash(true);
      return;
    }

    const now = Date.now();
    try {
      if (course) {
        const next = { ...course, ...courseFields(draft), updatedAt: now };
        updateCourseInDb(next, course, buildCourseSchedules(next, draft, semester, now));
      } else {
        const others = getCoursesFromDb(semester.id);
        const next = {
          id: `c-${now}`,
          semesterId: semester.id,
          ...courseFields(draft),
          colorKey: pickNextCourseColor(others.map((c) => c.colorKey)),
          sortOrder: (others.length + 1) * 10,
          createdAt: now,
          updatedAt: now,
        };
        insertCourseWithScheduleToDb(next, buildCourseSchedules(next, draft, semester, now));
      }
      reconcileAlarmQueue();
    } catch (err: any) {
      setSaveError(err?.message || t('addCourse.saveFailed'));
      return;
    }
    leave(() => {
      goBack();
      showToast(t(course ? 'toast.changes' : 'toast.course'));
    });
  };

  const askDelete = () => {
    if (!course) return;
    const events = getEventsFromDb(course.semesterId).filter((e) => e.courseId === course.id && !e.deletedAt);
    const { routineSchedules, upcomingExams } = partitionCourseEvents(events);
    const tasks = getTasksFromDb(course.semesterId).filter((task) => task.courseId === course.id && !task.deletedAt);
    setDeleteMessage(
      t('courses.deleteOneMsg', { schedules: routineSchedules.length + upcomingExams.length, tasks: tasks.length })
    );
  };

  const deleteCourse = () => {
    setDeleteMessage(null);
    try {
      deleteCourseInDb(course!.id);
      void removeCourseFiles(course!.id).catch(() => undefined);
      reconcileAlarmQueue();
    } catch (err: any) {
      setSaveError(err?.message ?? '');
      return;
    }
    // Detail mata kuliah yang sudah dihapus ikut ditutup.
    leave(() => router.dismissTo('/(tabs)/courses'));
  };

  const optional = t('form.optionalMark');
  const pill = (key: number, label: string, selected: boolean, onPress: () => void) => (
    <Pressable
      key={key}
      style={[styles.pill, selected && styles.pillOn]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      <Text style={[styles.pillText, selected && styles.pillTextOn]}>{label}</Text>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <FadeScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <AppTopBar
          title={t(course ? 'addCourse.editTitle' : 'addCourse.title')}
          onBack={exit.requestExit}
          backLabel={t('actions.back')}
        />

        <AppField
          label={t('addCourse.name')}
          placeholder={t('addCourse.namePh')}
          value={draft.name}
          onChangeText={(name) => set({ name })}
          error={nameError ? t('addCourse.nameRequired') : undefined}
          maxLength={MAX_COURSE_NAME_LENGTH}
          autoCorrect={false}
          spellCheck={false}
          autoComplete="off"
          importantForAutofill="no"
        />
        <AppField
          label={t('addCourse.code')}
          optional={optional}
          placeholder={t('addCourse.codePh')}
          value={draft.code}
          onChangeText={(code) => set({ code })}
          maxLength={MAX_COURSE_CODE_LENGTH}
          autoCapitalize="characters"
          autoCorrect={false}
          spellCheck={false}
          autoComplete="off"
          importantForAutofill="no"
        />

        <AppFieldGroup label={t('addCourse.credits')}>
          <View style={styles.pills}>
            {CREDIT_OPTIONS.map((credits) =>
              pill(credits, String(credits), draft.credits === credits, () => set({ credits }))
            )}
          </View>
        </AppFieldGroup>

        <AppField
          label={t('addCourse.lecturer')}
          optional={optional}
          icon={<User size={form.icon} color={colors.textMuted} />}
          placeholder={t('addCourse.lecturerPh')}
          value={draft.lecturer}
          onChangeText={(lecturer) => set({ lecturer })}
          maxLength={MAX_LECTURER_NAME_LENGTH}
          autoCorrect={false}
          spellCheck={false}
          autoComplete="off"
          importantForAutofill="no"
        />
        <AppField
          label={t('addCourse.className')}
          optional={optional}
          placeholder={t('addCourse.classNamePh')}
          value={draft.className}
          onChangeText={(className) => set({ className })}
          maxLength={MAX_CLASS_NAME_LENGTH}
          autoCorrect={false}
          spellCheck={false}
          autoComplete="off"
          importantForAutofill="no"
        />

        <Pressable
          style={styles.toggleRow}
          onPress={() => {
            layoutAnimateNext();
            set({ addSchedule: !draft.addSchedule });
          }}
          accessibilityRole="switch"
          accessibilityState={{ checked: draft.addSchedule }}
        >
          <Text style={styles.toggleText}>{t('addCourse.scheduleToggle')}</Text>
          <AppSwitch value={draft.addSchedule} />
        </Pressable>

        {draft.addSchedule && (
          <>
            <AppFieldGroup label={t('addCourse.day')}>
              <View style={styles.pills}>
                {WEEKDAYS.map((day) =>
                  pill(day, daysShort()[day - 1] ?? '', draft.days.includes(day), () =>
                    set({ days: toggleDay(draft.days, day) })
                  )
                )}
              </View>
              {dayError && <Text style={styles.error}>{t('addCourse.dayRequired')}</Text>}
            </AppFieldGroup>

            <AppTimePair
              startMin={draft.startMin}
              endMin={endMin}
              onStart={(startMin) =>
                set({
                  startMin,
                  ...(draft.customEndMin !== null && draft.customEndMin <= startMin && { customEndMin: null }),
                })
              }
              onEnd={(customEndMin) => set({ customEndMin })}
              startLabel={t('addCourse.start')}
              endLabel={t('addCourse.end')}
              error={timeError ? t('form.endAfterStart') : undefined}
            />

            <Text style={styles.hint}>
              {draft.customEndMin !== null && !timeError
                ? t('addCourse.manualHint', { hours: Math.floor(duration / 60), minutes: duration % 60 })
                : t('addCourse.autoHint', { credits: draft.credits })}
            </Text>

            {clashes.length > 0 && <Notice tone="danger" title={t('scheduleForm.conflictTitle')} body={clashText} />}
          </>
        )}

        <View style={styles.actions}>
          <AppButton title={t(course ? 'addCourse.saveEdit' : 'addCourse.save')} onPress={() => save()} />
          {course && (
            <Pressable style={styles.deleteLink} onPress={askDelete} accessibilityRole="button">
              <Trash2 size={form.deleteLink.icon} color={colors.danger} />
              <Text style={styles.deleteText}>{t('courses.deleteOne')}</Text>
            </Pressable>
          )}
        </View>
      </FadeScrollView>

      <ExitDialog title={t('addCourse.cancelTitle')} {...exit.dialog} />

      <AppDialog
        visible={confirmClash}
        onClose={() => setConfirmClash(false)}
        closeLabel={t('scheduleForm.checkAgain')}
        title={t('scheduleForm.conflictTitle')}
        message={clashText}
      >
        <AppButton
          title={t('scheduleForm.saveAnyway')}
          size="md"
          onPress={() => {
            setConfirmClash(false);
            save(true);
          }}
        />
        <AppButton title={t('scheduleForm.checkAgain')} variant="secondary" size="md" onPress={() => setConfirmClash(false)} />
      </AppDialog>

      <AppDialog
        visible={deleteMessage !== null}
        onClose={() => setDeleteMessage(null)}
        closeLabel={t('actions.cancel')}
        title={t('courses.deleteOneTitle', { name: course?.name ?? '' })}
        message={deleteMessage ?? undefined}
      >
        <AppButton title={t('courses.deleteOne')} variant="danger" size="md" onPress={deleteCourse} />
        <AppButton title={t('actions.cancel')} variant="secondary" size="md" onPress={() => setDeleteMessage(null)} />
      </AppDialog>

      <MessageDialog title={t('tasks.saveFailed')} message={saveError} onDone={() => setSaveError(null)} />
    </SafeAreaView>
  );
}
