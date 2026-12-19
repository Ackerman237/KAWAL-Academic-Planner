import { useTranslation } from 'react-i18next';
import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, BackHandler, Platform } from 'react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { ArrowLeft, Save, ChevronDown, Calendar as CalendarIcon, Clock } from 'lucide-react-native';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import type { Course, Event, Reminder } from '../../../domain/types.ts';
import {
  insertEventToDb,
  parseTimeToMinutes,
  formatMinutesToTime,
} from '../../../data/repositories/calendarRepo.ts';
import { insertReminderToDb } from '../../../data/repositories/remindersRepo.ts';
import { formatCourseLabel } from '../../../domain/courseLabel.ts';
import { getActiveSemesterIdFromDb } from '../../../data/repositories/semestersRepo.ts';
import { reconcileAlarmQueue } from '../../../data/repositories/alarmQueueRepo.ts';
import { formatDateIndoShort, localTodayStr } from '../../../domain/time.ts';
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

export function ExamFormView({
  availableCourses,
  onBack,
  onSaved,
}: ExamFormViewProps) {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const { showAlert, alertElement } = useKawalAlert();

  // Form State
  const [examCourseIndex, setExamCourseIndex] = useState(0);
  const [examTitle, setExamTitle] = useState(() => t('examForm.defaultTitle'));
  const [examDate, setExamDate] = useState(() => localTodayStr(Date.now() + 7 * 86_400_000));
  const [examStartTime, setExamStartTime] = useState('08:00');
  const [examEndTime, setExamEndTime] = useState('10:00');
  const [examRoom, setExamRoom] = useState('Gedung B 1.01');

  // Picker Modals
  const [isCourseModalOpen, setIsCourseModalOpen] = useState(false);
  const [isNoCourseModalOpen, setIsNoCourseModalOpen] = useState(false);
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [isStartTimePickerOpen, setIsStartTimePickerOpen] = useState(false);
  const [isEndTimePickerOpen, setIsEndTimePickerOpen] = useState(false);

  const activeCourse = availableCourses[examCourseIndex] ?? availableCourses[0];

  // Back button handler untuk Android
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

  const handleReset = () => {
    setExamTitle(t('examForm.defaultTitle'));
    setExamDate('2026-11-25');
    setExamStartTime('08:00');
    setExamEndTime('10:00');
    setExamRoom('Gedung B 1.01');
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

    const newEvent: Event = {
      id: `ev-exam-${Date.now()}`,
      semesterId: activeCourse?.semesterId ?? getActiveSemesterIdFromDb(),
      courseId: activeCourse?.id,
      kind: 'EXAM',
      title: examTitle.trim(),
      room: examRoom.trim() || undefined,
      repeat: 'NONE',
      intervalWeeks: 1,
      date: examDate.trim(),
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

    // Pengingat ujian (ALARM channel, 1 jam sebelum ujian)
    const examReminder: Reminder = {
      id: `rem-${newEvent.id}`,
      targetType: 'EVENT',
      eventId: newEvent.id,
      title: newEvent.title,
      channel: 'ALARM',
      offsetMin: 60,
      isEnabled: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    insertReminderToDb(examReminder);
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
        {/* Field 1: Mata Kuliah */}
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
                        (activeCourse?.colorKey as keyof typeof THEME.colors.course) ??
                          'periwinkle'
                      ] ?? THEME.colors.primary,
                  },
                ]}
              />
              <Text style={styles.courseSelectorText} numberOfLines={1}>
                {activeCourse ? formatCourseLabel(activeCourse) : t('form.pickCourse')}
              </Text>
            </View>
            <ChevronDown size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>
        </View>

        {/* Field 2: Nama Agenda Ujian */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>
            {t('examForm.name')} <Text style={styles.requiredStar}>*</Text>
          </Text>
          <Input
            placeholder={t('examForm.namePh')}
            value={examTitle}
            onChangeText={setExamTitle}
            spellCheck={false}
            autoComplete="off"
            importantForAutofill="no"
          />
        </View>

        {/* Field 3: Tanggal Ujian */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>
            {t('examForm.date')} <Text style={styles.requiredStar}>*</Text>
          </Text>
          <Pressable
            style={styles.pickerButton}
            onPress={() => setIsDatePickerOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={t('examForm.pickDateA11y')}
          >
            <CalendarIcon size={18} color={THEME.colors.ink} strokeWidth={2} />
            <View style={styles.pickerTextGroup}>
              <Text style={styles.pickerMiniLabel}>{t('examForm.dateMini')}</Text>
              <Text style={styles.pickerValueText}>{formatDateIndoShort(examDate)}</Text>
            </View>
          </Pressable>
        </View>

        {/* Field 4: Waktu Mulai & Waktu Selesai */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>
            {t('examForm.time')} <Text style={styles.requiredStar}>*</Text>
          </Text>
          <View style={styles.timeInputsRow}>
            <View style={styles.timeInputCol}>
              <Text style={styles.pickerMiniLabel}>{t('form.startHH')}</Text>
              <Pressable
                style={styles.timeInput}
                onPress={() => setIsStartTimePickerOpen(true)}
                accessibilityRole="button"
                accessibilityLabel={t('examForm.pickStartA11y')}
              >
                <Text style={styles.timeInputText}>{examStartTime}</Text>
              </Pressable>
            </View>
            <View style={styles.timeInputCol}>
              <Text style={styles.pickerMiniLabel}>{t('form.endHH')}</Text>
              <Pressable
                style={styles.timeInput}
                onPress={() => setIsEndTimePickerOpen(true)}
                accessibilityRole="button"
                accessibilityLabel={t('examForm.pickEndA11y')}
              >
                <Text style={styles.timeInputText}>{examEndTime}</Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* Field 5: Ruangan */}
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
        onChange={(min) => {
          setExamStartTime(formatMinutesToTime(min));
          const eMin = parseTimeToMinutes(examEndTime);
          if (eMin <= min) {
            setExamEndTime(formatMinutesToTime(Math.min(1439, min + 120)));
          }
        }}
        onClose={() => setIsStartTimePickerOpen(false)}
      />
      <KawalTimePickerModal
        visible={isEndTimePickerOpen}
        value={parseTimeToMinutes(examEndTime)}
        onChange={(min) => setExamEndTime(formatMinutesToTime(min))}
        onClose={() => setIsEndTimePickerOpen(false)}
      />

      {/* Modal Peringatan: Belum Ada Mata Kuliah */}
      <KawalConfirmModal
        visible={isNoCourseModalOpen}
        title={t('form.noCourseTitle')}
        message={t('examForm.noCourseMsg')}
        variant="info"
        confirmLabel={t('actions.understood')}
        onCancel={() => setIsNoCourseModalOpen(false)}
      />
      {alertElement}
    </SafeAreaView>
  );
}
