import { useTranslation } from 'react-i18next';
import { daysShort } from '../../../i18n/dateNames.ts';
import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { View, Text, ScrollView, BackHandler, Platform } from 'react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  ArrowLeft,
  Save,
  ChevronDown,
  AlertTriangle,
} from 'lucide-react-native';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import type { Course, Event, Reminder } from '../../../domain/types.ts';
import {
  getEventsFromDb,
  insertEventToDb,
  parseTimeToMinutes,
  formatMinutesToTime,
} from '../../../data/repositories/calendarRepo.ts';
import { insertReminderToDb } from '../../../data/repositories/remindersRepo.ts';
import { formatCourseLabel } from '../../../domain/courseLabel.ts';
import { reconcileAlarmQueue } from '../../../data/repositories/alarmQueueRepo.ts';
import { getSemestersFromDb, getActiveSemesterIdFromDb } from '../../../data/repositories/semestersRepo.ts';
import { localTodayStr } from '../../../domain/time.ts';
import { overlaps } from '../../../domain/conflicts.ts';
import { setConflictResolver } from '../conflictGate.ts';
import ConflictWarningModal, { type ConflictModalData } from '../../modals/ConflictWarningModal.tsx';
import { KawalCourseDropdownModal } from '../../../components/ui/KawalCourseDropdownModal.tsx';
import { KawalTimePickerModal } from '../../../components/ui/KawalTimePickerModal.tsx';
import { KawalConfirmModal } from '../../../components/ui/KawalConfirmModal.tsx';
import { useKawalAlert } from '../../../components/ui/useKawalAlert.tsx';
import { Input } from '../../../components/ui/Input.tsx';
import { createStyles } from '../add.styles.ts';

interface ScheduleFormViewProps {
  availableCourses: Course[];
  onBack: () => void;
  onSaved: () => void;
}

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];

export function ScheduleFormView({
  availableCourses,
  onBack,
  onSaved,
}: ScheduleFormViewProps) {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const router = useRouter();
  const forceSaveRef = useRef(false);

  // Form State
  const [scheduleCourseIndex, setScheduleCourseIndex] = useState(0);
  const [scheduleWeekday, setScheduleWeekday] = useState<number>(1); // 1 = Senin
  const [scheduleStartTime, setScheduleStartTime] = useState('08:00');
  const [scheduleEndTime, setScheduleEndTime] = useState('09:40');
  const [scheduleRoom, setScheduleRoom] = useState('');
  const [scheduleInterval, setScheduleInterval] = useState<number>(1);

  // Picker Modals
  const [isCourseModalOpen, setIsCourseModalOpen] = useState(false);
  const [isNoCourseModalOpen, setIsNoCourseModalOpen] = useState(false);
  const [isStartTimePickerOpen, setIsStartTimePickerOpen] = useState(false);
  const [isEndTimePickerOpen, setIsEndTimePickerOpen] = useState(false);

  // In-Screen Modal Peringatan Bentrok
  const [conflictModalVisible, setConflictModalVisible] = useState(false);
  const [conflictModalData, setConflictModalData] = useState<ConflictModalData | null>(null);

  const [confirmExitVisible, setConfirmExitVisible] = useState(false);
  const isSavingRef = useRef(false);
  const { showAlert, alertElement } = useKawalAlert();

  const activeCourse = availableCourses[scheduleCourseIndex] ?? availableCourses[0];

  const isDirty =
    scheduleCourseIndex !== 0 ||
    scheduleWeekday !== 1 ||
    scheduleStartTime !== '08:00' ||
    scheduleEndTime !== '09:40' ||
    scheduleRoom.trim().length > 0 ||
    scheduleInterval !== 1;

  // Keluar form: bila ada isian belum disimpan, minta konfirmasi dulu.
  const requestExit = () => {
    if (isDirty) {
      setConfirmExitVisible(true);
      return;
    }
    onBack();
  };

  useEffect(() => {
    if (availableCourses.length === 0) {
      setIsNoCourseModalOpen(true);
    }
  }, [availableCourses.length]);

  // Back button handler untuk Android
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;
      const onBackPress = () => {
        requestExit();
        return true;
      };
      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [onBack, isDirty])
  );

  // Realtime Conflict Detection
  const conflictSchedule = useMemo(() => {
    const sMin = parseTimeToMinutes(scheduleStartTime);
    const eMin = parseTimeToMinutes(scheduleEndTime);
    if (eMin <= sMin) return null;

    const allEvents = getEventsFromDb();
    const dayEvents = allEvents.filter(
      (e) => e.repeat === 'WEEKLY' && e.weekday === scheduleWeekday && !e.deletedAt
    );

    for (const ev of dayEvents) {
      if (overlaps({ startMin: sMin, endMin: eMin }, { startMin: ev.startMin, endMin: ev.endMin })) {
        return ev;
      }
    }
    return null;
  }, [scheduleStartTime, scheduleEndTime, scheduleWeekday]);

  const handleReset = () => {
    setScheduleCourseIndex(0);
    setScheduleWeekday(1);
    setScheduleStartTime('08:00');
    setScheduleEndTime('09:40');
    setScheduleRoom('');
    setScheduleInterval(1);
  };

  const handleSaveSchedule = () => {
    if (isSavingRef.current) return;
    if (!activeCourse) {
      setIsNoCourseModalOpen(true);
      return;
    }

    const sMin = parseTimeToMinutes(scheduleStartTime);
    const eMin = parseTimeToMinutes(scheduleEndTime);

    if (eMin <= sMin) {
      showAlert({ title: t('form.invalidTime'), message: t('form.endAfterStart') });
      return;
    }

    // Jadwal bentrok: minta konfirmasi eksplisit lewat modal in-screen sebelum menyimpan
    if (conflictSchedule && !forceSaveRef.current) {
      const overlapMinutes =
        Math.min(eMin, conflictSchedule.endMin) - Math.max(sMin, conflictSchedule.startMin);
      setConflictModalData({
        mode: 'confirm',
        courseName: conflictSchedule.title,
        existingTime: `${formatMinutesToTime(conflictSchedule.startMin)}–${formatMinutesToTime(conflictSchedule.endMin)}`,
        existingRoom: conflictSchedule.room ?? t('calendar.roomUnset'),
        incomingName: activeCourse?.name ?? t('scheduleForm.newSchedule'),
        incomingTime: `${formatMinutesToTime(sMin)}–${formatMinutesToTime(eMin)}`,
        incomingRoom: scheduleRoom.trim() || activeCourse?.className || t('calendar.roomUnset'),
        overlapMinutes: String(overlapMinutes),
      });
      setConflictModalVisible(true);
      return;
    }

    const activeSemester = getSemestersFromDb().find(
      (s) => s.id === activeCourse?.semesterId || s.isActive
    );
    const today = localTodayStr(Date.now());
    const validFrom =
      activeSemester?.startDate && activeSemester.startDate > today
        ? activeSemester.startDate
        : today;
    const validUntil = activeSemester?.endDate;

    const newEvent: Event = {
      id: `ev-${Date.now()}`,
      semesterId: activeCourse?.semesterId ?? activeSemester?.id ?? getActiveSemesterIdFromDb(),
      courseId: activeCourse?.id,
      kind: 'LECTURE',
      title: activeCourse?.name ?? t('scheduleForm.defaultTitle'),
      room: scheduleRoom.trim() || activeCourse?.className || undefined,
      repeat: 'WEEKLY',
      weekday: scheduleWeekday,
      intervalWeeks: scheduleInterval,
      validFrom,
      validUntil,
      startMin: sMin,
      endMin: eMin,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    isSavingRef.current = true;
    try {
      insertEventToDb(newEvent);
    } catch (err: any) {
      isSavingRef.current = false;
      showAlert({
        title: t('tasks.saveFailed'),
        message: err?.message || t('scheduleForm.saveFailed'),
        variant: 'danger',
      });
      return;
    }

    // Pengingat kuliah mingguan (30 menit sebelum mulai)
    const scheduleReminder: Reminder = {
      id: `rem-${newEvent.id}`,
      targetType: 'EVENT',
      eventId: newEvent.id,
      title: newEvent.title,
      channel: 'NOTIFICATION',
      offsetMin: 30,
      isEnabled: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    insertReminderToDb(scheduleReminder);
    reconcileAlarmQueue();

    // Tab form tetap ter-mount: kosongkan isian agar tidak tersimpan dobel.
    handleReset();
    isSavingRef.current = false;

    showAlert({
      title: t('form.saved'),
      message: t('scheduleForm.saved', { title: newEvent.title }),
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
            onPress={requestExit}
            accessibilityLabel={t('form.backA11y')}
          >
            <ArrowLeft size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>
          <Text style={styles.formHeaderTitle}>{t('scheduleForm.title')}</Text>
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

        {/* Field 2: Hari */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>
            {t('scheduleForm.day')} <Text style={styles.requiredStar}>*</Text>
          </Text>
          <View style={styles.weekdayRow}>
            {WEEKDAYS.map((w) => {
              const isActive = scheduleWeekday === w;
              return (
                <Pressable
                  key={w}
                  style={[styles.weekdayChip, isActive && styles.weekdayChipActive]}
                  onPress={() => setScheduleWeekday(w)}
                >
                  <Text
                    style={[
                      styles.weekdayChipText,
                      isActive && styles.weekdayChipTextActive,
                    ]}
                  >
                    {daysShort()[w - 1]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Field 3: Waktu Mulai & Waktu Selesai */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>
            {t('scheduleForm.time')} <Text style={styles.requiredStar}>*</Text>
          </Text>
          <View style={styles.timeInputsRow}>
            <View style={styles.timeInputCol}>
              <Text style={styles.pickerMiniLabel}>{t('form.startHH')}</Text>
              <Pressable
                style={styles.timeInput}
                onPress={() => setIsStartTimePickerOpen(true)}
                accessibilityRole="button"
                accessibilityLabel={t('scheduleForm.pickStartA11y')}
              >
                <Text style={styles.timeInputText}>{scheduleStartTime}</Text>
              </Pressable>
            </View>
            <View style={styles.timeInputCol}>
              <Text style={styles.pickerMiniLabel}>{t('form.endHH')}</Text>
              <Pressable
                style={styles.timeInput}
                onPress={() => setIsEndTimePickerOpen(true)}
                accessibilityRole="button"
                accessibilityLabel={t('scheduleForm.pickEndA11y')}
              >
                <Text style={styles.timeInputText}>{scheduleEndTime}</Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* Realtime Conflict Warning Box */}
        {conflictSchedule && (
          <View style={styles.conflictWarningBox}>
            <AlertTriangle size={20} color={THEME.colors.coralInk} strokeWidth={2.5} />
            <View style={{ flex: 1 }}>
              <Text style={styles.conflictWarningTitle}>{t('scheduleForm.conflictTitle')}</Text>
              <Text style={styles.conflictWarningDesc}>
                {t('scheduleForm.conflictDesc')}{' '}
                <Text style={{ fontWeight: '700' }}>{conflictSchedule.title}</Text> (
                {formatMinutesToTime(conflictSchedule.startMin)} -{' '}
                {formatMinutesToTime(conflictSchedule.endMin)}
                {conflictSchedule.room ? t('scheduleForm.inRoom', { room: conflictSchedule.room }) : ''}).
              </Text>
            </View>
          </View>
        )}

        {/* Field 4: Ruangan */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>{t('scheduleForm.room')}</Text>
          <Input
            placeholder={activeCourse?.className || t('scheduleForm.roomPh')}
            value={scheduleRoom}
            onChangeText={setScheduleRoom}
            spellCheck={false}
            autoComplete="off"
            importantForAutofill="no"
          />
        </View>

        {/* Field 5: Frekuensi / Interval */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>{t('scheduleForm.frequency')}</Text>
          <View style={styles.intervalSegment}>
            <Pressable
              style={[
                styles.intervalBtn,
                scheduleInterval === 1 && styles.intervalBtnActive,
              ]}
              onPress={() => setScheduleInterval(1)}
            >
              <Text
                style={[
                  styles.intervalBtnText,
                  scheduleInterval === 1 && styles.intervalBtnTextActive,
                ]}
              >
                {t('form.everyWeek')}
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.intervalBtn,
                scheduleInterval === 2 && styles.intervalBtnActive,
              ]}
              onPress={() => setScheduleInterval(2)}
            >
              <Text
                style={[
                  styles.intervalBtnText,
                  scheduleInterval === 2 && styles.intervalBtnTextActive,
                ]}
              >
                {t('form.everyTwoWeeks')}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Save Button */}
        <Pressable
          style={styles.saveButton}
          onPress={handleSaveSchedule}
          accessibilityLabel={t('scheduleForm.saveA11y')}
        >
          <Save size={18} color={THEME.colors.onPrimary} strokeWidth={2.5} />
          <Text style={styles.saveButtonText}>{t('scheduleForm.save')}</Text>
        </Pressable>
      </ScrollView>

      {/* Modal Peringatan Bentrok In-Screen */}
      <ConflictWarningModal
        visible={conflictModalVisible}
        data={conflictModalData}
        onClose={() => setConflictModalVisible(false)}
        onDecision={(saveAnyway) => {
          setConflictModalVisible(false);
          if (saveAnyway) {
            forceSaveRef.current = true;
            handleSaveSchedule();
            forceSaveRef.current = false;
          }
        }}
      />

      {/* Dialog konfirmasi keluar form */}
      <KawalConfirmModal
        visible={confirmExitVisible}
        title={t('scheduleForm.cancelTitle')}
        message={t('form.unsaved')}
        variant="danger"
        cancelLabel={t('form.continueFilling')}
        confirmLabel={t('form.cancelExit')}
        onCancel={() => setConfirmExitVisible(false)}
        onConfirm={() => {
          setConfirmExitVisible(false);
          handleReset();
          onBack();
        }}
      />

      {/* Modal Pilih Mata Kuliah */}
      <KawalCourseDropdownModal
        visible={isCourseModalOpen}
        courses={availableCourses}
        selectedId={activeCourse?.id}
        onSelect={(course) => {
          const idx = availableCourses.findIndex((c) => c.id === course.id);
          if (idx >= 0) {
            setScheduleCourseIndex(idx);
            const sMin = parseTimeToMinutes(scheduleStartTime);
            const eMin = Math.min(1439, sMin + (course.credits || 2) * 50);
            setScheduleEndTime(formatMinutesToTime(eMin));
          }
          setIsCourseModalOpen(false);
        }}
        onClose={() => setIsCourseModalOpen(false)}
      />

      {/* Modal Pemilih Waktu Mulai & Selesai */}
      <KawalTimePickerModal
        visible={isStartTimePickerOpen}
        value={parseTimeToMinutes(scheduleStartTime)}
        onChange={(min) => {
          setScheduleStartTime(formatMinutesToTime(min));
          const eMin = parseTimeToMinutes(scheduleEndTime);
          if (eMin <= min) {
            const credits = activeCourse?.credits || 2;
            const newEnd = Math.min(1439, min + credits * 50);
            setScheduleEndTime(formatMinutesToTime(newEnd));
          }
        }}
        onClose={() => setIsStartTimePickerOpen(false)}
      />
      <KawalTimePickerModal
        visible={isEndTimePickerOpen}
        value={parseTimeToMinutes(scheduleEndTime)}
        onChange={(min) => setScheduleEndTime(formatMinutesToTime(min))}
        onClose={() => setIsEndTimePickerOpen(false)}
      />

      {/* Modal Peringatan: Tidak Ada Mata Kuliah */}
      <KawalConfirmModal
        visible={isNoCourseModalOpen}
        title={t('form.courseNeeded')}
        message={t('scheduleForm.needCourseMsg')}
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
