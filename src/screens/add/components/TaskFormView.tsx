import { useTranslation } from 'react-i18next';
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { View, Text, ScrollView, BackHandler, Platform } from 'react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { useNavigation, usePreventRemove } from '@react-navigation/native';
import {
  ArrowLeft,
  Calendar as CalendarIcon,
  Clock,
  Bell,
  AlarmClock,
  Save,
  ChevronDown,
  Minus,
  Plus,
} from 'lucide-react-native';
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
} from '../../../domain/time.ts';
import { insertTaskToDb, insertTaskSeriesToDb } from '../../../data/repositories/tasksRepo.ts';
import { insertReminderToDb } from '../../../data/repositories/remindersRepo.ts';
import { reconcileAlarmQueue } from '../../../data/repositories/alarmQueueRepo.ts';
import { runInTransaction } from '../../../data/db/client.ts';
import { isTaskFormDirty } from '../../../domain/validation.ts';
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
  const [reminderType, setReminderType] = useState<'notif' | 'alarm'>('notif');
  const [reminderTiming, setReminderTiming] = useState<'1hari' | '3jam' | '30menit'>('3jam');
  const [isSaved, setIsSaved] = useState(false);
  const isSavingRef = useRef(false);
  const { showAlert, alertElement } = useKawalAlert();

  // Seri Pengulangan Tugas
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringInterval, setRecurringInterval] = useState<1 | 2>(1);
  const [recurringCount, setRecurringCount] = useState<number>(8);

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

  const selectedCourse = availableCourses[selectedCourseIndex] ?? availableCourses[0];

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
    setReminderType('notif');
    setReminderTiming('3jam');
    setIsRecurring(false);
    setRecurringInterval(1);
    setRecurringCount(8);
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
      const offsetMin = reminderTiming === '1hari' ? 1440 : reminderTiming === '3jam' ? 180 : 30;

      // Tugas + pengingatnya tersimpan bersama atau tidak sama sekali,
      // agar simpan ulang setelah gagal tidak membuat tugas dobel.
      runInTransaction(() => {
        if (isRecurring) {
          const createdTasks = insertTaskSeriesToDb(newTask, recurringCount, recurringInterval);
          for (const t of createdTasks) {
            const newReminder: Reminder = {
              id: `rem-${t.id}`,
              targetType: 'TASK',
              taskId: t.id,
              title: t.title,
              channel: reminderType === 'alarm' ? 'ALARM' : 'NOTIFICATION',
              offsetMin,
              isEnabled: true,
              createdAt: Date.now(),
              updatedAt: Date.now(),
            };
            insertReminderToDb(newReminder);
          }
        } else {
          insertTaskToDb(newTask);
          const newReminder: Reminder = {
            id: `rem-${newTask.id}`,
            targetType: 'TASK',
            taskId: newTask.id,
            title: newTask.title,
            channel: reminderType === 'alarm' ? 'ALARM' : 'NOTIFICATION',
            offsetMin,
            isEnabled: true,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          };
          insertReminderToDb(newReminder);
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
        {/* Field 1: Judul Tugas */}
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

        {/* Field 2: Mata Kuliah */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>
            {t('form.course')} <Text style={styles.requiredStar}>*</Text>
          </Text>
          <Pressable
            style={styles.courseSelector}
            onPress={() => {
              if (availableCourses.length === 0) {
                setIsNoCourseModalOpen(true);
                return;
              }
              setIsCourseModalOpen(true);
            }}
          >
            <View style={styles.courseSelectorLeft}>
              <View
                style={[
                  styles.courseDot,
                  {
                    backgroundColor:
                      THEME.colors.course[
                        (selectedCourse?.colorKey as keyof typeof THEME.colors.course) ??
                          'periwinkle'
                      ] ?? THEME.colors.periwinkle,
                  },
                ]}
              />
              <Text style={styles.courseSelectorText} numberOfLines={1}>
                {selectedCourse
                  ? `${selectedCourse.code} - ${selectedCourse.name}`
                  : t('form.noCourseYet')}
              </Text>
            </View>
            <ChevronDown size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>
        </View>

        {/* Field 3: Tenggat Waktu */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>
            {t('taskForm.due')} <Text style={styles.requiredStar}>*</Text>
          </Text>
          <View style={styles.dateTimeRow}>
            <Pressable
              style={styles.pickerButton}
              onPress={() => setIsDatePickerOpen(true)}
              accessibilityLabel={t('taskForm.pickDateA11y')}
            >
              <CalendarIcon size={18} color={THEME.colors.ink} strokeWidth={2} />
              <View style={styles.pickerTextGroup}>
                <Text style={styles.pickerMiniLabel}>{t('taskForm.date')}</Text>
                <Text style={styles.pickerValueText}>{formatDateIndoShort(dueDate)}</Text>
              </View>
            </Pressable>

            <Pressable
              style={[styles.pickerButton, allDay && styles.pickerDisabled]}
              disabled={allDay}
              onPress={() => setIsTimePickerOpen(true)}
              accessibilityLabel={t('taskForm.pickTimeA11y')}
            >
              <Clock
                size={18}
                color={allDay ? THEME.colors.mutedFaint : THEME.colors.ink}
                strokeWidth={2}
              />
              <View style={styles.pickerTextGroup}>
                <Text style={styles.pickerMiniLabel}>{t('taskForm.at')}</Text>
                <Text
                  style={[
                    styles.pickerValueText,
                    allDay && { color: THEME.colors.mutedFaint },
                  ]}
                >
                  {allDay ? '-- : --' : `${formatMinutesToTime(dueMinutes)} WIB`}
                </Text>
              </View>
            </Pressable>
          </View>

          <View style={styles.allDayRow}>
            <Checkbox checked={allDay} onToggle={() => setAllDay(!allDay)} />
            <Text style={styles.allDayText}>{t('taskForm.allDay')}</Text>
          </View>
        </View>

        {/* Field: Pengulangan Tugas (Recurring / Praktikum Mingguan) */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>{t('taskForm.repeat')}</Text>
          <View style={styles.recurringBox}>
            <View style={styles.recurringSegment}>
              <Pressable
                style={[styles.recurringBtn, !isRecurring && styles.recurringBtnActive]}
                onPress={() => setIsRecurring(false)}
                accessibilityRole="button"
                accessibilityLabel={t('taskForm.onceA11y')}
              >
                <Text
                  style={[
                    styles.recurringBtnText,
                    !isRecurring && styles.recurringBtnTextActive,
                  ]}
                >
                  {t('taskForm.once')}
                </Text>
              </Pressable>
              <Pressable
                style={[styles.recurringBtn, isRecurring && styles.recurringBtnActive]}
                onPress={() => setIsRecurring(true)}
                accessibilityRole="button"
                accessibilityLabel={t('taskForm.weeklyA11y')}
              >
                <Text
                  style={[
                    styles.recurringBtnText,
                    isRecurring && styles.recurringBtnTextActive,
                  ]}
                >
                  {t('taskForm.weekly')}
                </Text>
              </Pressable>
            </View>

            {isRecurring && (
              <View style={styles.recurringSubCard}>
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
          </View>
        </View>

        {/* Field 4: Prioritas */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>{t('taskForm.priority')}</Text>
          <View style={styles.priorityGrid}>
            <Pressable
              style={[
                styles.priorityBtn,
                priority === 0 && styles.priorityBtnActiveRendah,
              ]}
              onPress={() => setPriority(0)}
            >
              <Text
                style={[
                  styles.priorityBtnText,
                  priority === 0 && styles.priorityBtnTextActive,
                ]}
              >
                {t('priority.low')}
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.priorityBtn,
                priority === 1 && styles.priorityBtnActiveSedang,
              ]}
              onPress={() => setPriority(1)}
            >
              <Text
                style={[
                  styles.priorityBtnText,
                  priority === 1 && styles.priorityBtnTextActiveSedang,
                ]}
              >
                {t('priority.medium')}
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.priorityBtn,
                priority === 2 && styles.priorityBtnActiveTinggi,
              ]}
              onPress={() => setPriority(2)}
            >
              <Text
                style={[
                  styles.priorityBtnText,
                  priority === 2 && styles.priorityBtnTextActive,
                ]}
              >
                {t('priority.high')}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Field 5: Catatan Tambahan */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>{t('taskForm.notes')}</Text>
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
        </View>

        {/* Section: Pengingat & Alarm */}
        <View style={styles.reminderBox}>
          <View style={styles.reminderHeader}>
            <View style={styles.reminderTitleRow}>
              {reminderType === 'alarm' ? (
                <AlarmClock size={18} color={THEME.colors.coral} strokeWidth={2.5} />
              ) : (
                <Bell size={18} color={THEME.colors.ink} strokeWidth={2.5} />
              )}
              <Text style={styles.reminderTitle}>{t('taskForm.reminder')}</Text>
            </View>

            <View style={styles.typeToggleSegment}>
              <Pressable
                style={[
                  styles.typeToggleBtn,
                  reminderType === 'notif' && styles.typeToggleBtnActive,
                ]}
                onPress={() => setReminderType('notif')}
              >
                <Text style={[styles.typeToggleText, reminderType === 'notif' && styles.typeToggleTextActive]}>{t('taskForm.notif')}</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.typeToggleBtn,
                  reminderType === 'alarm' && styles.typeToggleBtnActive,
                ]}
                onPress={() => setReminderType('alarm')}
              >
                <Text style={[styles.typeToggleText, reminderType === 'alarm' && styles.typeToggleTextActive]}>{t('taskForm.alarm')}</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.chipsRow}>
            <Pressable
              style={[
                styles.timingChip,
                reminderTiming === '1hari' && styles.timingChipActive,
              ]}
              onPress={() => setReminderTiming('1hari')}
            >
              <Text
                style={[
                  styles.timingChipText,
                  reminderTiming === '1hari' && styles.timingChipTextActive,
                ]}
              >
                {t('taskForm.before1d')}
              </Text>
            </Pressable>

            <Pressable
              style={[
                styles.timingChip,
                reminderTiming === '3jam' && styles.timingChipActive,
              ]}
              onPress={() => setReminderTiming('3jam')}
            >
              <Text
                style={[
                  styles.timingChipText,
                  reminderTiming === '3jam' && styles.timingChipTextActive,
                ]}
              >
                {t('taskForm.before3h')}
              </Text>
            </Pressable>

            <Pressable
              style={[
                styles.timingChip,
                reminderTiming === '30menit' && styles.timingChipActive,
              ]}
              onPress={() => setReminderTiming('30menit')}
            >
              <Text
                style={[
                  styles.timingChipText,
                  reminderTiming === '30menit' && styles.timingChipTextActive,
                ]}
              >
                {t('taskForm.before30m')}
              </Text>
            </Pressable>
          </View>
        </View>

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
