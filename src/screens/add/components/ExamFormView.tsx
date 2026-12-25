import React, { useCallback, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Calendar as CalendarIcon } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import {
  AppButton,
  AppChip,
  AppDateSheet,
  AppField,
  AppFieldGroup,
  AppSelect,
  AppTopBar,
} from '../../../components/ui/kawal/index.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { layoutAnimateNext } from '../../../features/device/motion.ts';
import type { Course, Event } from '../../../domain/types.ts';
import { formatDateIndoShort, localTodayStr } from '../../../domain/time.ts';
import { formatCourseLabel } from '../../../domain/courseLabel.ts';
import { pickedCourse } from '../../../domain/coursePick.ts';
import {
  EXAM_MINUTES,
  examTiming,
  examToDraft,
  isRecurringExam,
  moveStart,
  newExamDraft,
  weeklyValidity,
  type ExamDraft,
  type ExamKind,
} from '../../../domain/scheduleForm.ts';
import { insertEventToDb } from '../../../data/repositories/calendarRepo.ts';
import { saveScheduleEdit } from '../../../data/repositories/scheduleEditRepo.ts';
import { insertReminderToDb } from '../../../data/repositories/remindersRepo.ts';
import { reconcileAlarmQueue } from '../../../data/repositories/alarmQueueRepo.ts';
import { getActiveSemesterIdFromDb, getSemestersFromDb } from '../../../data/repositories/semestersRepo.ts';
import { useExitGuard } from '../useExitGuard.ts';
import { ScreenTips } from '../../../features/tutorial/ScreenTips.tsx';
import { createStyles } from '../scheduleForm.styles.ts';
import { CourseSheet } from './CourseSheet.tsx';
import { showToast } from '../../../features/feedback/toast.ts';
import { ExitDialog, MessageDialog } from './FormDialogs.tsx';
import { Notice, TimeRangeField, WeekdayField } from './ScheduleFields.tsx';
import { FadeScrollView } from '../../../components/ui/kawal/FadeScrollView.tsx';

interface ExamFormViewProps {
  availableCourses: Course[];
  /** Jenis agenda baru; agenda lama memakai jenisnya sendiri. */
  kind?: ExamKind;
  /** Ujian atau praktikum yang sedang diubah; kosong berarti agenda baru. */
  event?: Event;
  onBack: () => void;
  onSaved: () => void;
}

const DEFAULT_TITLE_KEYS: Record<ExamKind, string> = {
  EXAM: 'examForm.defaultTitle',
  PRACTICUM: 'examForm.defaultPracticumTitle',
};

export function ExamFormView({ availableCourses, kind = 'EXAM', event, onBack, onSaved }: ExamFormViewProps) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { colors, form } = theme.kawal;
  const { t } = useTranslation();

  const freshDraft = () =>
    event ? examToDraft(event, Date.now()) : { ...newExamDraft(Date.now(), t(DEFAULT_TITLE_KEYS[kind])), kind };
  const [initial, setInitial] = useState<ExamDraft>(freshDraft);
  const [draft, setDraft] = useState(initial);
  const [picker, setPicker] = useState<'course' | 'date' | null>(null);
  const [titleError, setTitleError] = useState(false);
  const [courseError, setCourseError] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [titleEdited, setTitleEdited] = useState(false);
  const savingRef = useRef(false);

  const course = event
    ? availableCourses.find((c) => c.id === draft.courseId)
    : pickedCourse(availableCourses, draft.courseId);
  const set = (patch: Partial<ExamDraft>) => setDraft((prev) => ({ ...prev, ...patch }));
  const practicum = draft.kind === 'PRACTICUM';
  const recurring = isRecurringExam(draft);
  // Nama praktikum mengikuti mata kuliahnya sampai diketik sendiri.
  const autoTitle = (c: Course) => `${t(DEFAULT_TITLE_KEYS.PRACTICUM)} ${c.name}`;
  const title = !event && practicum && !titleEdited && course ? autoTitle(course) : draft.title;
  const today = localTodayStr(Date.now());
  const shortcuts = [
    { label: t('taskForm.quickToday'), value: today },
    { label: t('taskForm.quickTomorrow'), value: localTodayStr(Date.now() + 86_400_000) },
    { label: t('examForm.quickNextWeek'), value: localTodayStr(Date.now() + 7 * 86_400_000) },
  ];

  const isDirty = !done && JSON.stringify(initial) !== JSON.stringify(draft);

  const reset = useCallback(() => {
    const next = freshDraft();
    setInitial(next);
    setDraft(next);
    setTitleError(false);
    setCourseError(false);
    setTitleEdited(false);
    setDone(false);
    savingRef.current = false;
  }, [event]);

  const exit = useExitGuard(isDirty, onBack, reset);

  const save = () => {
    if (savingRef.current) return;
    // Tanpa satu pun mata kuliah, agenda tetap boleh disimpan (ada pemberitahuannya di atas).
    const needsCourse = !event && !course && availableCourses.length > 0;
    setCourseError(needsCourse);
    if (!title.trim()) {
      setTitleError(true);
      return;
    }
    if (draft.endMin <= draft.startMin) return;
    if (needsCourse) {
      setPicker('course');
      return;
    }
    if (event && !isDirty) {
      onSaved();
      return;
    }

    const now = Date.now();
    const semesterId = course?.semesterId ?? event?.semesterId ?? getActiveSemesterIdFromDb();
    const semester = getSemestersFromDb().find((s) => s.id === semesterId);
    const next: Event = {
      createdAt: now,
      ...event,
      id: event?.id ?? `ev-${practicum ? 'prac' : 'exam'}-${now}`,
      semesterId,
      courseId: course?.id,
      kind: draft.kind,
      title: title.trim(),
      room: draft.room.trim() || undefined,
      ...examTiming(draft, weeklyValidity(semester, today, event)),
      startMin: draft.startMin,
      endMin: draft.endMin,
      updatedAt: now,
    };

    savingRef.current = true;
    try {
      if (event) saveScheduleEdit(event, next, today);
      else {
        insertEventToDb(next);
        insertReminderToDb({
          id: `rem-${next.id}`,
          targetType: 'EVENT',
          eventId: next.id,
          title: next.title,
          channel: practicum ? 'NOTIFICATION' : 'ALARM',
          offsetMin: practicum ? 30 : 60,
          isEnabled: true,
          createdAt: now,
          updatedAt: now,
        });
      }
      reconcileAlarmQueue();
    } catch (err: any) {
      savingRef.current = false;
      setSaveError(err?.message || t('examForm.saveFailed'));
      return;
    }

    // Kosongkan penjaga keluar dulu, baru tutup form; notifikasinya tampil di layar tujuan.
    setDone(true);
    setTimeout(() => {
      if (!event) reset();
      onSaved();
      showToast(t(event ? 'toast.changes' : practicum ? 'toast.practicum' : 'toast.exam'));
    }, 0);
  };

  const heading = event
    ? practicum ? 'examForm.editPracticumTitle' : 'examForm.editTitle'
    : practicum ? 'examForm.newPracticumTitle' : 'examForm.newTitle';
  const saveLabel = event ? 'taskForm.saveEdit' : practicum ? 'examForm.savePracticum' : 'examForm.save';

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <FadeScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <AppTopBar
          variant="form"
          title={t(heading)}
          onBack={exit.requestExit}
          backLabel={t('actions.back')}
        />

        {availableCourses.length === 0 && <Notice tone="warning" body={t('examForm.noCourseMsg')} />}

        <AppField
          label={t(practicum ? 'examForm.practicumName' : 'examForm.name')}
          placeholder={t(practicum ? 'examForm.practicumPh' : 'examForm.namePh')}
          value={title}
          onChangeText={(text) => {
            setTitleError(false);
            setTitleEdited(true);
            set({ title: text });
          }}
          error={titleError ? t('examForm.nameRequired') : undefined}
          spellCheck={false}
          autoComplete="off"
          importantForAutofill="no"
        />

        {availableCourses.length > 0 && (
          <AppSelect
            label={t('form.courseRequired')}
            value={course ? formatCourseLabel(course) : t('form.pickCourse')}
            empty={!course}
            error={courseError && !course ? t('form.courseMissing') : undefined}
            onPress={() => setPicker('course')}
          />
        )}

        {practicum && (
          <AppFieldGroup label={t('examForm.practicumRepeat')}>
            <View style={styles.chips}>
              {(
                [
                  ['ONCE', 'examForm.practicumOnce'],
                  ['WEEKLY_1', 'examForm.practicumWeekly'],
                  ['WEEKLY_2', 'examForm.practicumBiweekly'],
                ] as const
              ).map(([repeat, key]) => (
                <AppChip
                  key={repeat}
                  size="md"
                  fill
                  style={styles.fitChip}
                  label={t(key)}
                  selected={draft.repeat === repeat}
                  onPress={() => {
                    layoutAnimateNext();
                    set({ repeat });
                  }}
                />
              ))}
            </View>
          </AppFieldGroup>
        )}

        {recurring ? (
          <WeekdayField value={draft.weekday} onChange={(weekday) => set({ weekday })} />
        ) : (
          <AppFieldGroup label={t('form.date')}>
            <Pressable
              style={styles.dateBox}
              onPress={() => setPicker('date')}
              accessibilityRole="button"
              accessibilityLabel={t('examForm.pickDateA11y')}
            >
              <CalendarIcon size={form.icon} color={colors.textMuted} />
              <Text style={styles.dateValue}>{`${formatDateIndoShort(draft.date)} ${draft.date.slice(0, 4)}`}</Text>
            </Pressable>
            <View style={styles.chips}>
              {shortcuts.map((option) => (
                <AppChip
                  key={option.value}
                  fill
                  style={styles.fitChip}
                  label={option.label}
                  selected={draft.date === option.value}
                  onPress={() => set({ date: option.value })}
                />
              ))}
            </View>
          </AppFieldGroup>
        )}

        <TimeRangeField
          startMin={draft.startMin}
          endMin={draft.endMin}
          onStart={(startMin) => setDraft((prev) => ({ ...prev, ...moveStart(prev, startMin, EXAM_MINUTES) }))}
          onEnd={(endMin) => set({ endMin })}
          startA11y={t('examForm.pickStartA11y')}
          endA11y={t('examForm.pickEndA11y')}
        />

        <AppField
          label={t('form.room')}
          placeholder={t(practicum ? 'scheduleForm.roomPh' : 'examForm.roomPh')}
          value={draft.room}
          onChangeText={(room) => set({ room })}
          spellCheck={false}
          autoComplete="off"
          importantForAutofill="no"
        />

        <AppButton title={t(saveLabel)} onPress={save} />
      </FadeScrollView>

      <CourseSheet
        visible={picker === 'course'}
        courses={availableCourses}
        selectedId={course?.id}
        onSelect={(c) => {
          const follows = !!event && practicum && !!course && draft.title === autoTitle(course);
          set({ courseId: c.id, ...(follows && { title: autoTitle(c) }) });
        }}
        onClose={() => setPicker(null)}
      />
      <AppDateSheet visible={picker === 'date'} value={draft.date} onChange={(date) => set({ date })} onClose={() => setPicker(null)} />

      <ExitDialog title={t('examForm.cancelTitle')} {...exit.dialog} />
      <ScreenTips screen="exam-form" paused={picker !== null} />
      <MessageDialog title={t('tasks.saveFailed')} message={saveError} onDone={() => setSaveError(null)} />
    </SafeAreaView>
  );
}
