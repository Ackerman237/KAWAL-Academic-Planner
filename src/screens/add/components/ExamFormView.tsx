import { useTranslation } from 'react-i18next';
import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, BackHandler, Platform } from 'react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import {
  ArrowLeft,
  Save,
  ChevronDown,
  Calendar as CalendarIcon,
  Clock,
  GraduationCap,
  FlaskConical,
} from 'lucide-react-native';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { layoutAnimateNext } from '../../../features/device/motion.ts';
import type { Course, Event, Reminder } from '../../../domain/types.ts';
import {
  insertEventToDb,
  parseTimeToMinutes,
  formatMinutesToTime,
} from '../../../data/repositories/calendarRepo.ts';
import { insertReminderToDb } from '../../../data/repositories/remindersRepo.ts';
import { formatCourseLabel } from '../../../domain/courseLabel.ts';
import {
  getActiveSemesterIdFromDb,
  getSemestersFromDb,
} from '../../../data/repositories/semestersRepo.ts';
import { reconcileAlarmQueue } from '../../../data/repositories/alarmQueueRepo.ts';
import { formatDateIndoShort, localTodayStr } from '../../../domain/time.ts';
import { daysShort } from '../../../i18n/dateNames.ts';
import { KawalCourseDropdownModal } from '../../../components/ui/KawalCourseDropdownModal.tsx';
import { KawalDatePickerModal } from '../../../components/ui/KawalDatePickerModal.tsx';
import { KawalTimePickerModal } from '../../../components/ui/KawalTimePickerModal.tsx';
import { KawalConfirmModal } from '../../../components/ui/KawalConfirmModal.tsx';
import { useKawalAlert } from '../../../components/ui/useKawalAlert.tsx';
import { Input } from '../../../components/ui/Input.tsx';
import { createStyles } from '../add.styles.ts';

interface ExamFormViewProps {
  availableCourses: Course[];
  onBack: () => void;
  onSaved: () => void;
}

type ExamOrPracticumMode = 'EXAM' | 'PRACTICUM';
type PracticumRepeatMode = 'WEEKLY_1' | 'WEEKLY_2' | 'ONCE';

const DAY_VALUES = [1, 2, 3, 4, 5, 6, 7] as const;

export function ExamFormView({
  availableCourses,
  onBack,
  onSaved,
}: ExamFormViewProps) {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const dayLabels = daysShort();
  const { showAlert, alertElement } = useKawalAlert();

  // Mode: Ujian (1x) vs Praktikum (bisa mingguan, 2 mingguan, atau tanggal tertentu)
  const [mode, setMode] = useState<ExamOrPracticumMode>('EXAM');
  const [practicumRepeat, setPracticumRepeat] = useState<PracticumRepeatMode>('WEEKLY_1');
  const [practicumWeekday, setPracticumWeekday] = useState<number>(1);

  // Form State
  const [examCourseIndex, setExamCourseIndex] = useState(0);
  const [examTitle, setExamTitle] = useState(() => t('examForm.defaultTitle'));
  const [examDate, setExamDate] = useState(() => localTodayStr(Date.now() + 7 * 86_400_000));
  const [examStartTime, setExamStartTime] = useState('08:00');
  const [examEndTime, setExamEndTime] = useState('10:00');
  const [examRoom, setExamRoom] = useState('');

  // Picker Modals
  const [isCourseModalOpen, setIsCourseModalOpen] = useState(false);
  const [isNoCourseModalOpen, setIsNoCourseModalOpen] = useState(false);
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [isStartTimePickerOpen, setIsStartTimePickerOpen] = useState(false);
  const [isEndTimePickerOpen, setIsEndTimePickerOpen] = useState(false);

  const activeCourse = availableCourses[examCourseIndex] ?? availableCourses[0];
  const activeCourseColor =
    THEME.colors.course[
      (activeCourse?.colorKey as keyof typeof THEME.colors.course) ?? 'periwinkle'
    ] ?? THEME.colors.periwinkle;
  const todayDateStr = localTodayStr(Date.now());
  const tomorrowDateStr = localTodayStr(Date.now() + 86_400_000);
  const nextWeekDateStr = localTodayStr(Date.now() + 7 * 86_400_000);

  const isRecurringPracticum = mode === 'PRACTICUM' && practicumRepeat !== 'ONCE';

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;
      const onBackPress = () => {
        onBack();
        return true;
      };
      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [onBack])
  );

  const switchMode = (nextMode: ExamOrPracticumMode) => {
    if (nextMode === mode) return;
    layoutAnimateNext();
    setMode(nextMode);
    const trimmed = examTitle.trim();
    if (!trimmed || trimmed === t('examForm.defaultTitle') || trimmed === t('examForm.defaultPracticumTitle')) {
      setExamTitle(
        nextMode === 'PRACTICUM' ? t('examForm.defaultPracticumTitle') : t('examForm.defaultTitle')
      );
    }
  };

  const handleReset = () => {
    setExamCourseIndex(0);
    setExamTitle(mode === 'PRACTICUM' ? t('examForm.defaultPracticumTitle') : t('examForm.defaultTitle'));
    setExamDate(localTodayStr(Date.now() + 7 * 86_400_000));
    setExamStartTime('08:00');
    setExamEndTime('10:00');
    setExamRoom('');
    setPracticumRepeat('WEEKLY_1');
    setPracticumWeekday(1);
  };

  const handleSaveExam = () => {
    const sMin = parseTimeToMinutes(examStartTime);
    const eMin = parseTimeToMinutes(examEndTime);

    if (!examTitle.trim()) {
      showAlert({ title: t('semesterPage.attention'), message: t('examForm.nameRequired') });
      return;
    }
    if (eMin <= sMin) {
      showAlert({ title: t('form.invalidTime'), message: t('form.endAfterStart') });
      return;
    }

    const semesterId = activeCourse?.semesterId ?? getActiveSemesterIdFromDb();
    const activeSemester = getSemestersFromDb().find((s) => s.id === semesterId || s.isActive);
    const validFrom =
      activeSemester?.startDate && activeSemester.startDate > todayDateStr
        ? activeSemester.startDate
        : todayDateStr;

    const newEvent: Event = {
      id: `ev-${mode === 'PRACTICUM' ? 'prac' : 'exam'}-${Date.now()}`,
      semesterId,
      courseId: activeCourse?.id,
      kind: mode === 'PRACTICUM' ? 'PRACTICUM' : 'EXAM',
      title: examTitle.trim(),
      room: examRoom.trim() || undefined,
      repeat: isRecurringPracticum ? 'WEEKLY' : 'NONE',
      weekday: isRecurringPracticum ? practicumWeekday : undefined,
      intervalWeeks: mode === 'PRACTICUM' && practicumRepeat === 'WEEKLY_2' ? 2 : 1,
      validFrom: isRecurringPracticum ? validFrom : undefined,
      validUntil: isRecurringPracticum ? activeSemester?.endDate : undefined,
      date: isRecurringPracticum ? undefined : examDate.trim(),
      startMin: sMin,
      endMin: eMin,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    try {
      insertEventToDb(newEvent);
    } catch (err: any) {
      showAlert({
        title: t('tasks.saveFailed'),
        message: err?.message || t('examForm.saveFailed'),
        variant: 'danger',
      });
      return;
    }

    const reminder: Reminder = {
      id: `rem-${newEvent.id}`,
      targetType: 'EVENT',
      eventId: newEvent.id,
      title: newEvent.title,
      channel: mode === 'EXAM' ? 'ALARM' : 'NOTIFICATION',
      offsetMin: mode === 'EXAM' ? 60 : 30,
      isEnabled: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    insertReminderToDb(reminder);
    reconcileAlarmQueue();

    showAlert({
      title: t('form.saved'),
      message: t('examForm.saved', { title: newEvent.title }),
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
            onPress={onBack}
            accessibilityLabel={t('form.backA11y')}
          >
            <ArrowLeft size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>
          <Text style={styles.formHeaderTitle}>{t('examForm.title')}</Text>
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
        {/* Pemilih Jenis: Ujian vs Praktikum */}
        <View style={styles.optionalToggleRow}>
          <Pressable
            style={[
              styles.optionalToggleChip,
              mode === 'EXAM' && styles.optionalToggleChipActive,
            ]}
            onPress={() => switchMode('EXAM')}
            accessibilityRole="button"
            accessibilityState={{ selected: mode === 'EXAM' }}
          >
            <GraduationCap size={16} color={THEME.colors.ink} strokeWidth={2.5} />
            <Text style={styles.optionalToggleText}>{t('examForm.modeExam')}</Text>
          </Pressable>

          <Pressable
            style={[
              styles.optionalToggleChip,
              mode === 'PRACTICUM' && styles.optionalToggleChipActive,
            ]}
            onPress={() => switchMode('PRACTICUM')}
            accessibilityRole="button"
            accessibilityState={{ selected: mode === 'PRACTICUM' }}
          >
            <FlaskConical size={16} color={THEME.colors.ink} strokeWidth={2.5} />
            <Text style={styles.optionalToggleText}>{t('examForm.modePracticum')}</Text>
          </Pressable>
        </View>

        {/* Kartu Inti: Nama Agenda + Pemilih Mata Kuliah */}
        <View style={styles.taskHeroCard}>
          <View style={[styles.taskHeroStripe, { backgroundColor: activeCourseColor }]} />
          <View style={styles.taskHeroBody}>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>
                {t('examForm.name')} <Text style={styles.requiredStar}>*</Text>
              </Text>
              <Input
                placeholder={mode === 'PRACTICUM' ? t('examForm.practicumPh') : t('examForm.namePh')}
                value={examTitle}
                onChangeText={setExamTitle}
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
                  <View style={[styles.courseDot, { backgroundColor: activeCourseColor }]} />
                  <Text style={styles.courseSelectorText} numberOfLines={1}>
                    {activeCourse ? formatCourseLabel(activeCourse) : t('form.pickCourse')}
                  </Text>
                </View>
                <ChevronDown size={18} color={THEME.colors.ink} strokeWidth={2.5} />
              </Pressable>
            </View>
          </View>
        </View>

        {/* Khusus Praktikum: Pola Pengulangan */}
        {mode === 'PRACTICUM' && (
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>{t('examForm.practicumRepeat')}</Text>
            <View style={styles.quickDateRow}>
              {(
                [
                  { key: 'WEEKLY_1', label: t('examForm.practicumWeekly') },
                  { key: 'WEEKLY_2', label: t('examForm.practicumBiweekly') },
                  { key: 'ONCE', label: t('examForm.practicumOnce') },
                ] as const
              ).map((opt) => {
                const active = practicumRepeat === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => {
                      layoutAnimateNext();
                      setPracticumRepeat(opt.key);
                    }}
                    style={[styles.quickDateChip, active && styles.quickDateChipActive]}
                  >
                    <Text style={[styles.quickDateText, active && styles.quickDateTextActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* Waktu Pelaksanaan */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>
            {isRecurringPracticum ? t('scheduleForm.day') : t('examForm.date')} & {t('examForm.time')}{' '}
            <Text style={styles.requiredStar}>*</Text>
          </Text>

          {isRecurringPracticum ? (
            <>
              <View style={styles.weekdayRow}>
                {DAY_VALUES.map((d) => {
                  const isActive = practicumWeekday === d;
                  return (
                    <Pressable
                      key={d}
                      style={[styles.weekdayChip, isActive && styles.weekdayChipActive]}
                      onPress={() => setPracticumWeekday(d)}
                    >
                      <Text
                        style={[
                          styles.weekdayChipText,
                          isActive && styles.weekdayChipTextActive,
                        ]}
                      >
                        {dayLabels[d - 1]}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.deadlineCard}>
                <View style={styles.deadlineSplitRow}>
                  <Pressable
                    style={[styles.deadlineTimeCell, { flex: 1, borderLeftWidth: 0 }]}
                    onPress={() => setIsStartTimePickerOpen(true)}
                    accessibilityRole="button"
                    accessibilityLabel={t('examForm.pickStartA11y')}
                  >
                    <Clock size={16} color={THEME.colors.ink} strokeWidth={2.5} />
                    <View style={styles.pickerTextGroup}>
                      <Text style={styles.pickerMiniLabel}>{t('form.startHH')}</Text>
                      <Text style={styles.pickerValueText}>{examStartTime}</Text>
                    </View>
                  </Pressable>

                  <Pressable
                    style={[styles.deadlineTimeCell, { flex: 1 }]}
                    onPress={() => setIsEndTimePickerOpen(true)}
                    accessibilityRole="button"
                    accessibilityLabel={t('examForm.pickEndA11y')}
                  >
                    <Clock size={16} color={THEME.colors.ink} strokeWidth={2.5} />
                    <View style={styles.pickerTextGroup}>
                      <Text style={styles.pickerMiniLabel}>{t('form.endHH')}</Text>
                      <Text style={styles.pickerValueText}>{examEndTime}</Text>
                    </View>
                  </Pressable>
                </View>
              </View>
            </>
          ) : (
            <>
              <View style={styles.quickDateRow}>
                {[
                  { label: t('taskForm.quickToday'), value: todayDateStr },
                  { label: t('taskForm.quickTomorrow'), value: tomorrowDateStr },
                  { label: t('taskForm.quickNextWeek'), value: nextWeekDateStr },
                ].map((chip) => {
                  const active = examDate === chip.value;
                  return (
                    <Pressable
                      key={chip.value}
                      onPress={() => setExamDate(chip.value)}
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
                <Pressable
                  style={styles.deadlineDateCell}
                  onPress={() => setIsDatePickerOpen(true)}
                  accessibilityRole="button"
                  accessibilityLabel={t('examForm.pickDateA11y')}
                >
                  <CalendarIcon size={18} color={THEME.colors.ink} strokeWidth={2.5} />
                  <View style={styles.pickerTextGroup}>
                    <Text style={styles.pickerMiniLabel}>{t('examForm.dateMini')}</Text>
                    <Text style={styles.pickerValueText}>{formatDateIndoShort(examDate)}</Text>
                  </View>
                </Pressable>

                <View
                  style={[
                    styles.deadlineSplitRow,
                    { borderTopWidth: 2, borderTopColor: THEME.colors.line },
                  ]}
                >
                  <Pressable
                    style={[styles.deadlineTimeCell, { flex: 1, borderLeftWidth: 0 }]}
                    onPress={() => setIsStartTimePickerOpen(true)}
                    accessibilityRole="button"
                    accessibilityLabel={t('examForm.pickStartA11y')}
                  >
                    <Clock size={16} color={THEME.colors.ink} strokeWidth={2.5} />
                    <View style={styles.pickerTextGroup}>
                      <Text style={styles.pickerMiniLabel}>{t('form.startHH')}</Text>
                      <Text style={styles.pickerValueText}>{examStartTime}</Text>
                    </View>
                  </Pressable>

                  <Pressable
                    style={[styles.deadlineTimeCell, { flex: 1 }]}
                    onPress={() => setIsEndTimePickerOpen(true)}
                    accessibilityRole="button"
                    accessibilityLabel={t('examForm.pickEndA11y')}
                  >
                    <Clock size={16} color={THEME.colors.ink} strokeWidth={2.5} />
                    <View style={styles.pickerTextGroup}>
                      <Text style={styles.pickerMiniLabel}>{t('form.endHH')}</Text>
                      <Text style={styles.pickerValueText}>{examEndTime}</Text>
                    </View>
                  </Pressable>
                </View>
              </View>
            </>
          )}
        </View>

        {/* Ruangan */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>{t('examForm.room')}</Text>
          <Input
            placeholder={t('examForm.roomPh')}
            value={examRoom}
            onChangeText={setExamRoom}
            spellCheck={false}
            autoComplete="off"
            importantForAutofill="no"
          />
        </View>

        {/* Save Button */}
        <Pressable
          style={styles.saveButton}
          onPress={handleSaveExam}
          accessibilityLabel={t('examForm.saveA11y')}
        >
          <Save size={18} color={THEME.colors.onPrimary} strokeWidth={2.5} />
          <Text style={styles.saveButtonText}>{t('examForm.save')}</Text>
        </Pressable>
      </ScrollView>

      {/* Modal Pilih Mata Kuliah */}
      <KawalCourseDropdownModal
        visible={isCourseModalOpen}
        courses={availableCourses}
        selectedId={activeCourse?.id}
        onSelect={(course) => {
          const idx = availableCourses.findIndex((c) => c.id === course.id);
          if (idx >= 0) setExamCourseIndex(idx);
          setIsCourseModalOpen(false);
        }}
        onClose={() => setIsCourseModalOpen(false)}
      />

      {/* Modal Pemilih Tanggal */}
      <KawalDatePickerModal
        visible={isDatePickerOpen}
        value={examDate}
        onChange={setExamDate}
        onClose={() => setIsDatePickerOpen(false)}
      />

      {/* Modal Pemilih Jam Mulai & Selesai */}
      <KawalTimePickerModal
        visible={isStartTimePickerOpen}
        value={parseTimeToMinutes(examStartTime)}
        onChange={(mins) => {
          setExamStartTime(formatMinutesToTime(mins));
          if (parseTimeToMinutes(examEndTime) <= mins) {
            setExamEndTime(formatMinutesToTime(Math.min(1439, mins + 120)));
          }
        }}
        onClose={() => setIsStartTimePickerOpen(false)}
      />
      <KawalTimePickerModal
        visible={isEndTimePickerOpen}
        value={parseTimeToMinutes(examEndTime)}
        onChange={(mins) => setExamEndTime(formatMinutesToTime(mins))}
        onClose={() => setIsEndTimePickerOpen(false)}
      />

      {/* Modal Peringatan: Belum Ada Mata Kuliah */}
      <KawalConfirmModal
        visible={isNoCourseModalOpen}
        title={t('form.courseNeeded')}
        message={t('examForm.needCourseMsg')}
        variant="warning"
        confirmLabel={t('actions.understood')}
        onConfirm={() => setIsNoCourseModalOpen(false)}
        onCancel={() => setIsNoCourseModalOpen(false)}
      />

      {alertElement}
    </SafeAreaView>
  );
}
