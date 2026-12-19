import { useTranslation } from 'react-i18next';
import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  BackHandler,
  Platform,
} from 'react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { useNavigation, usePreventRemove } from '@react-navigation/native';
import {
  ArrowLeft,
  Calendar as CalendarIcon,
  Clock,
  Save,
  Minus,
  Plus,
  Repeat,
  FileText,
  ChevronDown,
} from 'lucide-react-native';
import { layoutAnimateNext } from '../../../features/device/motion.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { Checkbox } from '../../../components/ui/Checkbox.tsx';
import { KawalConfirmModal } from '../../../components/ui/KawalConfirmModal.tsx';
import { useKawalAlert } from '../../../components/ui/useKawalAlert.tsx';
import { Input } from '../../../components/ui/Input.tsx';
import { KawalCourseDropdownModal } from '../../../components/ui/KawalCourseDropdownModal.tsx';
import { KawalDatePickerModal } from '../../../components/ui/KawalDatePickerModal.tsx';
import { KawalTimePickerModal } from '../../../components/ui/KawalTimePickerModal.tsx';
import type { Task, TaskPriority, Course, Reminder } from '../../../domain/types.ts';
import { toAcademicTitleCase } from '../../../domain/sanitizer.ts';
import {
  formatMinutesToTime,
  formatDateIndoShort,
  localDateStr,
  getLocalTimezoneLabel,
} from '../../../domain/time.ts';
import { insertTaskToDb, insertTaskSeriesToDb } from '../../../data/repositories/tasksRepo.ts';
import { insertReminderToDb } from '../../../data/repositories/remindersRepo.ts';
import { ReminderPicker } from '../../../components/ui/ReminderPicker.tsx';
import { PrioritySlider } from '../../../components/ui/PrioritySlider.tsx';
import { formatCourseLabel } from '../../../domain/courseLabel.ts';
import { buildReminderId, type ReminderSpec } from '../../../domain/reminderOffsets.ts';
import { reconcileAlarmQueue } from '../../../data/repositories/alarmQueueRepo.ts';
import { runInTransaction } from '../../../data/db/client.ts';
import { isTaskFormDirty } from '../../../domain/validation.ts';

const DEFAULT_TASK_REMINDERS: ReminderSpec[] = [{ offsetMin: 180, channel: 'NOTIFICATION' }];
import { createStyles } from '../add.styles.ts';

interface TaskFormViewProps {
  availableCourses: Course[];
  onBack: () => void;
  onSaved: () => void;
}

export function TaskFormView({
  availableCourses,
  onBack,
  onSaved,
}: TaskFormViewProps) {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const navigation = useNavigation();
  const router = useRouter();

  // Form State
  const [title, setTitle] = useState('');
  const [selectedCourseIndex, setSelectedCourseIndex] = useState(0);
  const [allDay, setAllDay] = useState(false);
  const [priority, setPriority] = useState<TaskPriority>(1); // Sedang
  const [notes, setNotes] = useState('');
  const [reminders, setReminders] = useState<ReminderSpec[]>(DEFAULT_TASK_REMINDERS);
  const [isSaved, setIsSaved] = useState(false);
  const isSavingRef = useRef(false);
  const { showAlert, alertElement } = useKawalAlert();

  // Seri Pengulangan Tugas & Catatan Opsional
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringInterval, setRecurringInterval] = useState<1 | 2>(1);
  const [recurringCount, setRecurringCount] = useState<number>(2);
  const [activeOptionalPanel, setActiveOptionalPanel] = useState<'NONE' | 'RECURRING' | 'NOTES'>('NONE');

  // Tenggat riil (default: besok 23:59, sesuai referensi desain tugas-baru)
  const [dueDate, setDueDate] = useState<string>(() => localDateStr(Date.now() + 86_400_000));
  const [dueMinutes, setDueMinutes] = useState<number>(23 * 60 + 59);

  // Modal picker & dialog keluar form
  const [isCourseModalOpen, setIsCourseModalOpen] = useState(false);
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [isTimePickerOpen, setIsTimePickerOpen] = useState(false);
  const [confirmExitVisible, setConfirmExitVisible] = useState(false);
  const [isNoCourseModalOpen, setIsNoCourseModalOpen] = useState(false);
  const pendingExitActionRef = useRef<
    Parameters<Parameters<typeof usePreventRemove>[1]>[0]['data']['action'] | null
  >(null);

  const safeCourseIndex =
    selectedCourseIndex < availableCourses.length ? selectedCourseIndex : 0;
  const selectedCourse = availableCourses[safeCourseIndex] ?? availableCourses[0];
  const selectedCourseColor =
    THEME.colors.course[
      (selectedCourse?.colorKey as keyof typeof THEME.colors.course) ?? 'periwinkle'
    ] ?? THEME.colors.periwinkle;
  const todayDateStr = localDateStr(Date.now());
  const tomorrowDateStr = localDateStr(Date.now() + 86_400_000);
  const nextWeekDateStr = localDateStr(Date.now() + 7 * 86_400_000);

  useEffect(() => {
    if (availableCourses.length === 0) {
      setIsNoCourseModalOpen(true);
    }
  }, [availableCourses.length]);

  const isDirty = !isSaved && isTaskFormDirty({
    title,
    notes,
    selectedCourseIndex,
    priority,
    allDay,
  });

  // Minta keluar dari form: jika dirty, tampilkan dialog konfirmasi in-app
  // (Alert.alert rawan gagal saat transisi navigasi: "not attached to an Activity").
  const requestExit = useCallback(
    (action?: Parameters<Parameters<typeof usePreventRemove>[1]>[0]['data']['action']) => {
      if (!isDirty) {
        if (action) navigation.dispatch(action);
        else {
          handleReset();
          onBack();
        }
        return;
      }
      pendingExitActionRef.current = action ?? null;
      setConfirmExitVisible(true);
    },
    [isDirty, navigation, onBack]
  );

  const confirmExit = () => {
    setConfirmExitVisible(false);
    const action = pendingExitActionRef.current;
    pendingExitActionRef.current = null;
    if (action) {
      navigation.dispatch(action);
    } else {
      handleReset();
      onBack();
    }
  };

  // Pencegahan navigasi rute keluar jika form dirty
  usePreventRemove(isDirty, ({ data }) => {
    requestExit(data.action);
  });

  // Back button handler saat di dalam form tugas
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;

      const onBackPress = () => {
        requestExit();
        return true;
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [requestExit])
  );

  const handleReset = () => {
    setTitle('');
    setAllDay(false);
    setPriority(1);
    setNotes('');
    setSelectedCourseIndex(0);
    setReminders(DEFAULT_TASK_REMINDERS);
    setIsRecurring(false);
    setRecurringInterval(1);
    setRecurringCount(2);
    setActiveOptionalPanel('NONE');
    setDueDate(localDateStr(Date.now() + 86_400_000));
    setDueMinutes(23 * 60 + 59);
    setIsSaved(false);
  };

  const handleSaveTask = () => {
    // Cegah simpan ganda (tap cepat / tap lagi saat form belum bersih).
    if (isSavingRef.current) return;
    if (!selectedCourse) {
      setIsNoCourseModalOpen(true);
      return;
    }
    if (!title.trim()) {
      showAlert({ title: t('semesterPage.attention'), message: t('taskForm.titleRequired') });
      return;
    }

    // Gabungkan tanggal + jam terpilih menjadi timestamp lokal.
    // "Sepanjang hari" menyembunyikan jam, jadi tenggatnya akhir hari (23:59),
    // bukan jam yang mungkin sempat dipilih sebelum checkbox dicentang.
    const [y, mo, d] = dueDate.split('-').map(Number);
    const effectiveMinutes = allDay ? 23 * 60 + 59 : dueMinutes;
    const dueTimestamp = new Date(
      y ?? 2026,
      (mo ?? 1) - 1,
      d ?? 1,
      Math.floor(effectiveMinutes / 60),
      effectiveMinutes % 60
    ).getTime();

    const sanitizedTitle = toAcademicTitleCase(title);

    const newTask: Task = {
      id: `task-${Date.now()}`,
      semesterId: selectedCourse.semesterId,
      courseId: selectedCourse.id,
      title: sanitizedTitle,
      notes: notes.trim() || undefined,
      type: 'ASSIGNMENT',
      dueAt: dueTimestamp,
      dueHasTime: !allDay,
      priority,
      status: 'TODO',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    isSavingRef.current = true;
    try {
      // Tugas + pengingatnya tersimpan bersama atau tidak sama sekali,
      // agar simpan ulang setelah gagal tidak membuat tugas dobel.
      runInTransaction(() => {
        const saveReminders = (task: Task) => {
          for (const spec of reminders) {
            const newReminder: Reminder = {
              id: buildReminderId(task.id, spec.offsetMin),
              targetType: 'TASK',
              taskId: task.id,
              title: task.title,
              channel: spec.channel,
              offsetMin: spec.offsetMin,
              isEnabled: true,
              createdAt: Date.now(),
              updatedAt: Date.now(),
            };
            insertReminderToDb(newReminder);
          }
        };

        if (isRecurring) {
          const createdTasks = insertTaskSeriesToDb(newTask, recurringCount, recurringInterval);
          createdTasks.forEach(saveReminders);
        } else {
          insertTaskToDb(newTask);
          saveReminders(newTask);
        }
      });

      reconcileAlarmQueue();
    } catch (err: any) {
      isSavingRef.current = false;
      showAlert({
        title: t('tasks.saveFailed'),
        message: err?.message || t('taskForm.saveFailed'),
        variant: 'danger',
      });
      return;
    }

    const successMsg = isRecurring
      ? t('taskForm.savedSeries', { count: recurringCount, course: selectedCourse.name })
      : t('taskForm.savedOne', { title: title.trim(), course: selectedCourse.name });

    // Tab form tetap ter-mount setelah simpan, jadi kosongkan seluruh isian
    // agar pembukaan berikutnya tidak membawa data lama (dan tidak bisa tersimpan dobel).
    handleReset();
    isSavingRef.current = false;

    showAlert({
      title: t('form.saved'),
      message: successMsg,
      variant: 'success',
      onClose: onSaved,
    });
  };

  return (
    <SafeAreaView style={styles.formContainer}>
      {/* Form Sub-Header Bar */}
      <View style={styles.formHeader}>
        <View style={styles.formHeaderLeft}>
          <Pressable
            style={styles.backButton}
            onPress={() => requestExit()}
            accessibilityLabel={t('form.backA11y')}
          >
            <ArrowLeft size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>
          <Text style={styles.formHeaderTitle}>{t('taskForm.title')}</Text>
        </View>
        <Pressable
          style={styles.resetButton}
          onPress={handleReset}
          accessibilityLabel={t('form.resetA11y')}
        >
          <Text style={styles.resetButtonText}>{t('actions.reset')}</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.formScroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Kartu Inti: Judul Tugas + Pil Warna Mata Kuliah */}
        <View style={styles.taskHeroCard}>
          <View style={[styles.taskHeroStripe, { backgroundColor: selectedCourseColor }]} />
          <View style={styles.taskHeroBody}>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>
                {t('taskForm.fieldTitle')} <Text style={styles.requiredStar}>*</Text>
              </Text>
              <Input
                placeholder={t('taskForm.titlePh')}
                value={title}
                onChangeText={setTitle}
                spellCheck={false}
                autoComplete="off"
                importantForAutofill="no"
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>
                {t('form.course')} <Text style={styles.requiredStar}>*</Text>
              </Text>
              <Pressable
                style={styles.courseInlineRow}
                onPress={() => {
                  if (availableCourses.length === 0) {
                    setIsNoCourseModalOpen(true);
                    return;
                  }
                  setIsCourseModalOpen(true);
                }}
                accessibilityRole="button"
              >
                <View style={styles.courseSelectorLeft}>
                  <View
                    style={[
                      styles.courseDot,
                      { backgroundColor: selectedCourseColor },
                    ]}
                  />
                  <Text style={styles.courseSelectorText} numberOfLines={1}>
                    {selectedCourse
                      ? formatCourseLabel(selectedCourse)
                      : t('form.noCourseYet')}
                  </Text>
                </View>
                <ChevronDown size={18} color={THEME.colors.ink} strokeWidth={2.5} />
              </Pressable>
            </View>
          </View>
        </View>

        {/* Field 3: Tenggat Waktu + Quick Chips */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>
            {t('taskForm.due')} <Text style={styles.requiredStar}>*</Text>
          </Text>
          <View style={styles.quickDateRow}>
            {[
              { label: t('taskForm.quickToday'), value: todayDateStr },
              { label: t('taskForm.quickTomorrow'), value: tomorrowDateStr },
              { label: t('taskForm.quickNextWeek'), value: nextWeekDateStr },
            ].map((chip) => {
              const active = dueDate === chip.value;
              return (
                <Pressable
                  key={chip.value}
                  onPress={() => setDueDate(chip.value)}
                  style={[styles.quickDateChip, active && styles.quickDateChipActive]}
                >
                  <Text style={[styles.quickDateText, active && styles.quickDateTextActive]}>
                    {chip.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.deadlineCard}>
            <View style={styles.deadlineSplitRow}>
              <Pressable
                style={styles.deadlineDateCell}
                onPress={() => setIsDatePickerOpen(true)}
                accessibilityLabel={t('taskForm.pickDateA11y')}
              >
                <CalendarIcon size={18} color={THEME.colors.ink} strokeWidth={2.5} />
                <View style={styles.pickerTextGroup}>
                  <Text style={styles.pickerMiniLabel}>{t('taskForm.date')}</Text>
                  <Text style={styles.pickerValueText}>{formatDateIndoShort(dueDate)}</Text>
                </View>
              </Pressable>

              <Pressable
                style={[styles.deadlineTimeCell, allDay && styles.pickerDisabled]}
                disabled={allDay}
                onPress={() => setIsTimePickerOpen(true)}
                accessibilityLabel={t('taskForm.pickTimeA11y')}
              >
                <Clock
                  size={18}
                  color={allDay ? THEME.colors.mutedFaint : THEME.colors.ink}
                  strokeWidth={2.5}
                />
                <View style={styles.pickerTextGroup}>
                  <Text style={styles.pickerMiniLabel}>{t('taskForm.at')}</Text>
                  <Text
                    style={[
                      styles.pickerValueText,
                      allDay && { color: THEME.colors.mutedFaint },
                    ]}
                  >
                    {allDay ? '-- : --' : `${formatMinutesToTime(dueMinutes)} ${getLocalTimezoneLabel()}`.trim()}
                  </Text>
                </View>
              </Pressable>
            </View>

            <View style={styles.deadlineFooterRow}>
              <Checkbox checked={allDay} onToggle={() => setAllDay(!allDay)} />
              <Text style={styles.allDayText}>{t('taskForm.allDay')}</Text>
            </View>
          </View>
        </View>

        {/* Field 4: Prioritas */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>{t('taskForm.priority')}</Text>
          <PrioritySlider value={priority} onChange={setPriority} />
        </View>

        {/* Opsi Tambahan Ringkas: Pengulangan & Catatan */}
        <View style={styles.fieldGroup}>
          <View style={styles.optionalToggleRow}>
            <Pressable
              onPress={() => {
                layoutAnimateNext();
                if (activeOptionalPanel === 'RECURRING') {
                  setActiveOptionalPanel('NONE');
                  setIsRecurring(false);
                } else {
                  setIsRecurring(true);
                  setActiveOptionalPanel('RECURRING');
                }
              }}
              accessibilityRole="button"
              accessibilityLabel={t('taskForm.weeklyA11y')}
              style={[
                styles.optionalToggleChip,
                activeOptionalPanel === 'RECURRING' && styles.optionalToggleChipActive,
              ]}
            >
              <Repeat size={14} color={THEME.colors.ink} strokeWidth={2.5} />
              <Text style={styles.optionalToggleText}>{t('taskForm.weekly')}</Text>
            </Pressable>

            <Pressable
              onPress={() => {
                layoutAnimateNext();
                setIsRecurring(false);
                setActiveOptionalPanel((prev) => (prev === 'NOTES' ? 'NONE' : 'NOTES'));
              }}
              accessibilityRole="button"
              style={[
                styles.optionalToggleChip,
                activeOptionalPanel === 'NOTES' && styles.optionalToggleChipActive,
              ]}
            >
              <FileText size={14} color={THEME.colors.ink} strokeWidth={2.5} />
              <Text style={styles.optionalToggleText}>{t('taskForm.addNotes')}</Text>
            </Pressable>
          </View>

          {activeOptionalPanel === 'RECURRING' && (
            <View style={styles.recurringBox}>
              <Text style={styles.recurringSubLabel}>{t('taskForm.frequency')}</Text>
              <View style={styles.recurringChipRow}>
                <Pressable
                  style={[
                    styles.recurringChip,
                    recurringInterval === 1 && styles.recurringChipActive,
                  ]}
                  onPress={() => setRecurringInterval(1)}
                >
                  <Text style={[styles.recurringChipText, recurringInterval === 1 && styles.recurringChipTextActive]}>{t('form.everyWeek')}</Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.recurringChip,
                    recurringInterval === 2 && styles.recurringChipActive,
                  ]}
                  onPress={() => setRecurringInterval(2)}
                >
                  <Text style={[styles.recurringChipText, recurringInterval === 2 && styles.recurringChipTextActive]}>{t('form.everyTwoWeeks')}</Text>
                </Pressable>
              </View>

              <View style={styles.stepperRow}>
                <Text style={styles.pickerMiniLabel}>{t('taskForm.moduleCount')}</Text>
                <View style={styles.stepperControls}>
                  <Pressable
                    style={styles.stepperBtn}
                    onPress={() => setRecurringCount((prev) => Math.max(2, prev - 1))}
                    accessibilityLabel={t('taskForm.lessA11y')}
                  >
                    <Minus size={14} color={THEME.colors.ink} strokeWidth={2.5} />
                  </Pressable>
                  <Text style={styles.stepperValueText}>{t('taskForm.countTasks', { count: recurringCount })}</Text>
                  <Pressable
                    style={styles.stepperBtn}
                    onPress={() => setRecurringCount((prev) => Math.min(16, prev + 1))}
                    accessibilityLabel={t('taskForm.moreA11y')}
                  >
                    <Plus size={14} color={THEME.colors.ink} strokeWidth={2.5} />
                  </Pressable>
                </View>
              </View>

              <View style={styles.recurringInfoBox}>
                <Text style={styles.recurringInfoText}>
                  {t('taskForm.info', {
                    count: recurringCount,
                    title: title.trim() || t('taskForm.defaultName'),
                    every: recurringInterval === 1 ? t('taskForm.everyWeekLower') : t('taskForm.everyTwoWeeksLower'),
                  })}
                </Text>
              </View>
            </View>
          )}

          {activeOptionalPanel === 'NOTES' && (
            <Input
              placeholder={t('taskForm.notesPh')}
              multiline
              numberOfLines={3}
              value={notes}
              onChangeText={setNotes}
              spellCheck={false}
              autoComplete="off"
              importantForAutofill="no"
            />
          )}
        </View>

        {/* Section: Pengingat berlapis */}
        <ReminderPicker value={reminders} onChange={setReminders} />

        {/* Save Button */}
        <Pressable
          style={styles.saveButton}
          onPress={handleSaveTask}
          accessibilityLabel={t('taskForm.save')}
        >
          <Save size={18} color={THEME.colors.onPrimary} strokeWidth={2.5} />
          <Text style={styles.saveButtonText}>{t('taskForm.save')}</Text>
        </Pressable>
      </ScrollView>

      {/* Modal pilih mata kuliah */}
      <KawalCourseDropdownModal
        visible={isCourseModalOpen}
        courses={availableCourses}
        selectedId={selectedCourse?.id}
        onSelect={(course) => {
          const idx = availableCourses.findIndex((c) => c.id === course.id);
          if (idx >= 0) setSelectedCourseIndex(idx);
          setIsCourseModalOpen(false);
        }}
        onClose={() => setIsCourseModalOpen(false)}
      />

      {/* Modal pilih tanggal & jam tenggat */}
      <KawalDatePickerModal
        visible={isDatePickerOpen}
        value={dueDate}
        onChange={setDueDate}
        onClose={() => setIsDatePickerOpen(false)}
      />
      <KawalTimePickerModal
        visible={isTimePickerOpen}
        value={dueMinutes}
        onChange={setDueMinutes}
        onClose={() => setIsTimePickerOpen(false)}
      />

      {/* Dialog konfirmasi keluar form (pengganti Alert.alert) */}
      <KawalConfirmModal
        visible={confirmExitVisible}
        title={t('taskForm.cancelTitle')}
        message={t('form.unsaved')}
        variant="danger"
        cancelLabel={t('form.continueFilling')}
        confirmLabel={t('form.cancelExit')}
        onCancel={() => setConfirmExitVisible(false)}
        onConfirm={confirmExit}
      />

      {/* Modal Peringatan: Tidak Ada Mata Kuliah */}
      <KawalConfirmModal
        visible={isNoCourseModalOpen}
        title={t('form.courseNeeded')}
        message={t('taskForm.needCourseMsg')}
        variant="warning"
        confirmLabel={t('form.createCourse')}
        cancelLabel={t('actions.back')}
        onConfirm={() => {
          setIsNoCourseModalOpen(false);
          router.replace('/(tabs)/courses');
        }}
        onCancel={() => {
          setIsNoCourseModalOpen(false);
          onBack();
        }}
      />
      {alertElement}
    </SafeAreaView>
  );
}
