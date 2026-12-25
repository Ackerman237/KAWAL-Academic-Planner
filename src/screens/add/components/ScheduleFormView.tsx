import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';
import {
  AppButton,
  AppChip,
  AppDialog,
  AppField,
  AppFieldGroup,
  AppSelect,
  AppTopBar,
} from '../../../components/ui/kawal/index.ts';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import type { Course, Event } from '../../../domain/types.ts';
import { formatMinutesToTime, localTodayStr } from '../../../domain/time.ts';
import { formatCourseLabel } from '../../../domain/courseLabel.ts';
import { pickedCourse } from '../../../domain/coursePick.ts';
import { findWeeklyConflict } from '../../../domain/scheduleEdit.ts';
import {
  moveStart,
  newScheduleDraft,
  scheduleToDraft,
  weeklyValidity,
  type ScheduleDraft,
} from '../../../domain/scheduleForm.ts';
import { MINUTES_PER_SKS } from '../../../domain/constants.ts';
import { getEventsFromDb, insertEventToDb } from '../../../data/repositories/calendarRepo.ts';
import { saveScheduleEdit } from '../../../data/repositories/scheduleEditRepo.ts';
import { insertReminderToDb } from '../../../data/repositories/remindersRepo.ts';
import { reconcileAlarmQueue } from '../../../data/repositories/alarmQueueRepo.ts';
import { getSemestersFromDb } from '../../../data/repositories/semestersRepo.ts';
import { daysShort } from '../../../i18n/dateNames.ts';
import { useExitGuard } from '../useExitGuard.ts';
import { ScreenTips } from '../../../features/tutorial/ScreenTips.tsx';
import { createStyles } from '../scheduleForm.styles.ts';
import { CourseSheet } from './CourseSheet.tsx';
import { showToast } from '../../../features/feedback/toast.ts';
import { ExitDialog, MessageDialog, NeedCourseDialog } from './FormDialogs.tsx';
import { Notice, TimeRangeField, WeekdayField } from './ScheduleFields.tsx';
import { FadeScrollView } from '../../../components/ui/kawal/FadeScrollView.tsx';

interface ScheduleFormViewProps {
  availableCourses: Course[];
  /** Jadwal yang sedang diubah; kosong berarti jadwal baru. */
  event?: Event;
  onBack: () => void;
  onSaved: () => void;
}

export function ScheduleFormView({ availableCourses, event, onBack, onSaved }: ScheduleFormViewProps) {
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const router = useRouter();

  const [initial, setInitial] = useState<ScheduleDraft>(() => (event ? scheduleToDraft(event) : newScheduleDraft()));
  const [draft, setDraft] = useState(initial);
  const [courseOpen, setCourseOpen] = useState(false);
  const [courseError, setCourseError] = useState(false);
  // Jam bawaan bukan pilihan pengguna, jadi bentroknya belum diumumkan sampai hari atau jam disentuh.
  const [timeTouched, setTimeTouched] = useState(false);
  const [needCourseOpen, setNeedCourseOpen] = useState(false);
  const [confirmClash, setConfirmClash] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const savingRef = useRef(false);

  const course = event
    ? availableCourses.find((c) => c.id === draft.courseId)
    : pickedCourse(availableCourses, draft.courseId);
  const duration = (course?.credits || 2) * MINUTES_PER_SKS;
  const set = (patch: Partial<ScheduleDraft>) => setDraft((prev) => ({ ...prev, ...patch }));
  const setTime = (change: (prev: ScheduleDraft) => Partial<ScheduleDraft>) => {
    setTimeTouched(true);
    setDraft((prev) => ({ ...prev, ...change(prev) }));
  };
  const today = localTodayStr(Date.now());

  const clash = useMemo(
    () => findWeeklyConflict(getEventsFromDb(event?.semesterId), draft, today, event?.id),
    [draft.weekday, draft.startMin, draft.endMin, event, today, done]
  );
  const clashText = clash
    ? `${t('scheduleForm.conflictDesc')} ${clash.title} (${daysShort()[(clash.weekday ?? 1) - 1]}, ${formatMinutesToTime(clash.startMin)}–${formatMinutesToTime(clash.endMin)})${clash.room ? t('scheduleForm.inRoom', { room: clash.room }) : ''}.`
    : '';

  useEffect(() => {
    if (!event && availableCourses.length === 0) setNeedCourseOpen(true);
  }, [event, availableCourses.length]);

  const isDirty = !done && JSON.stringify(initial) !== JSON.stringify(draft);

  const reset = useCallback(() => {
    const next = event ? scheduleToDraft(event) : newScheduleDraft();
    setInitial(next);
    setDraft(next);
    setCourseError(false);
    setTimeTouched(false);
    setDone(false);
    savingRef.current = false;
  }, [event]);

  const exit = useExitGuard(isDirty, onBack, reset);

  const save = (ignoreClash = false) => {
    if (savingRef.current || draft.endMin <= draft.startMin) return;
    if (!course && !event) {
      if (availableCourses.length === 0) setNeedCourseOpen(true);
      else {
        setCourseError(true);
        setCourseOpen(true);
      }
      return;
    }
    if (event && !isDirty) {
      onSaved();
      return;
    }
    if (clash && !ignoreClash) {
      setConfirmClash(true);
      return;
    }

    const now = Date.now();
    const semester = getSemestersFromDb().find((s) => s.id === (course?.semesterId ?? event?.semesterId));
    const next: Event = {
      kind: 'LECTURE',
      createdAt: now,
      ...event,
      id: event?.id ?? `ev-${now}`,
      semesterId: course?.semesterId ?? event!.semesterId,
      courseId: course?.id,
      title: course?.name ?? event!.title,
      room: draft.room.trim() || (event ? undefined : course?.className) || undefined,
      repeat: 'WEEKLY',
      weekday: draft.weekday,
      intervalWeeks: draft.interval,
      ...weeklyValidity(semester, today, event),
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
          channel: 'NOTIFICATION',
          offsetMin: 30,
          isEnabled: true,
          createdAt: now,
          updatedAt: now,
        });
      }
      reconcileAlarmQueue();
    } catch (err: any) {
      savingRef.current = false;
      setSaveError(err?.message || t('scheduleForm.saveFailed'));
      return;
    }

    // Kosongkan penjaga keluar dulu, baru tutup form; notifikasinya tampil di layar tujuan.
    setDone(true);
    setTimeout(() => {
      if (!event) reset();
      onSaved();
      showToast(t(event ? 'toast.changes' : 'toast.schedule'));
    }, 0);
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <FadeScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <AppTopBar
          variant="form"
          title={t(event ? 'scheduleForm.editTitle' : 'scheduleForm.newSchedule')}
          onBack={exit.requestExit}
          backLabel={t('actions.back')}
        />

        <AppSelect
          label={t('form.courseRequired')}
          value={course ? formatCourseLabel(course) : (event?.title ?? t(availableCourses.length ? 'form.pickCourse' : 'form.noCourseYet'))}
          empty={!course && !event}
          error={courseError && !course ? t('form.courseMissing') : undefined}
          onPress={() => (availableCourses.length ? setCourseOpen(true) : setNeedCourseOpen(true))}
        />

        <WeekdayField value={draft.weekday} onChange={(weekday) => setTime(() => ({ weekday }))} />

        <TimeRangeField
          startMin={draft.startMin}
          endMin={draft.endMin}
          onStart={(startMin) => setTime((prev) => moveStart(prev, startMin, duration))}
          onEnd={(endMin) => setTime(() => ({ endMin }))}
          startA11y={t('scheduleForm.pickStartA11y')}
          endA11y={t('scheduleForm.pickEndA11y')}
        >
          {clash && (event || timeTouched) && <Notice tone="danger" title={t('scheduleForm.conflictTitle')} body={clashText} />}
        </TimeRangeField>

        <AppField
          label={t('form.room')}
          placeholder={course?.className || t('scheduleForm.roomPh')}
          value={draft.room}
          onChangeText={(room) => set({ room })}
          spellCheck={false}
          autoComplete="off"
          importantForAutofill="no"
        />

        <AppFieldGroup label={t('scheduleForm.frequency')}>
          <View style={styles.chips}>
            <AppChip size="md" fill label={t('scheduleForm.everyWeek')} selected={draft.interval === 1} onPress={() => set({ interval: 1 })} />
            <AppChip size="md" fill label={t('scheduleForm.everyTwoWeeks')} selected={draft.interval === 2} onPress={() => set({ interval: 2 })} />
          </View>
        </AppFieldGroup>

        <AppButton title={t(event ? 'taskForm.saveEdit' : 'scheduleForm.save')} onPress={() => save()} />
      </FadeScrollView>

      <CourseSheet
        visible={courseOpen}
        courses={availableCourses}
        selectedId={course?.id}
        onSelect={(c) => set({ courseId: c.id, endMin: Math.min(1439, draft.startMin + (c.credits || 2) * MINUTES_PER_SKS) })}
        onClose={() => setCourseOpen(false)}
      />

      <ExitDialog title={t('scheduleForm.cancelTitle')} {...exit.dialog} />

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

      <NeedCourseDialog
        visible={needCourseOpen}
        message={t('scheduleForm.needCourseMsg')}
        onCreate={() => {
          setNeedCourseOpen(false);
          router.replace('/(tabs)/courses');
        }}
        onClose={() => {
          setNeedCourseOpen(false);
          onBack();
        }}
      />

      <ScreenTips screen="schedule-form" paused={courseOpen || needCourseOpen || confirmClash} />
      <MessageDialog title={t('tasks.saveFailed')} message={saveError} onDone={() => setSaveError(null)} />
    </SafeAreaView>
  );
}
