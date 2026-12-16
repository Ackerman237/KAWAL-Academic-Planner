import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  BackHandler,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  ArrowLeft,
  Save,
  ChevronDown,
  AlertTriangle,
} from 'lucide-react-native';
import { THEME } from '../../../theme/tokens.ts';
import type { Course, Event, Reminder } from '../../../domain/types.ts';
import {
  getEventsFromDb,
  insertEventToDb,
  parseTimeToMinutes,
  formatMinutesToTime,
} from '../../../data/repositories/calendarRepo.ts';
import { insertReminderToDb } from '../../../data/repositories/remindersRepo.ts';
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
import { styles } from '../add.styles.ts';

interface ScheduleFormViewProps {
  availableCourses: Course[];
  onBack: () => void;
  onSaved: () => void;
}

const WEEKDAYS = [
  { day: 1, label: 'Sen' },
  { day: 2, label: 'Sel' },
  { day: 3, label: 'Rab' },
  { day: 4, label: 'Kam' },
  { day: 5, label: 'Jum' },
  { day: 6, label: 'Sab' },
  { day: 7, label: 'Min' },
];

export function ScheduleFormView({
  availableCourses,
  onBack,
  onSaved,
}: ScheduleFormViewProps) {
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
      showAlert({ title: 'Jam Tidak Valid', message: 'Jam selesai harus lebih akhir dari jam mulai!' });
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
        existingRoom: conflictSchedule.room ?? 'Ruang belum ditentukan',
        incomingName: activeCourse?.name ?? 'Jadwal baru',
        incomingTime: `${formatMinutesToTime(sMin)}–${formatMinutesToTime(eMin)}`,
        incomingRoom: scheduleRoom.trim() || activeCourse?.className || 'Ruang belum ditentukan',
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
      title: activeCourse?.name ?? 'Kuliah',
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
        title: 'Gagal Menyimpan',
        message: err?.message || 'Tidak dapat menyimpan jadwal.',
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
      title: 'Berhasil Disimpan',
      message: `Jadwal ${newEvent.title} berhasil disimpan ke kalender!`,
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
            accessibilityLabel="Kembali ke pilihan"
          >
            <ArrowLeft size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>
          <Text style={styles.formHeaderTitle}>Jadwal Kuliah</Text>
        </View>
        <Pressable
          style={styles.resetButton}
          onPress={handleReset}
          accessibilityLabel="Reset form"
        >
          <Text style={styles.resetButtonText}>Reset</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.formScroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Field 1: Mata Kuliah */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>
            Mata Kuliah <Text style={styles.requiredStar}>*</Text>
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
                {activeCourse ? `${activeCourse.code} - ${activeCourse.name}` : 'Pilih Mata Kuliah'}
              </Text>
            </View>
            <ChevronDown size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>
        </View>

        {/* Field 2: Hari */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>
            Hari Kuliah <Text style={styles.requiredStar}>*</Text>
          </Text>
          <View style={styles.weekdayRow}>
            {WEEKDAYS.map((w) => {
              const isActive = scheduleWeekday === w.day;
              return (
                <Pressable
                  key={w.day}
                  style={[styles.weekdayChip, isActive && styles.weekdayChipActive]}
                  onPress={() => setScheduleWeekday(w.day)}
                >
                  <Text
                    style={[
                      styles.weekdayChipText,
                      isActive && styles.weekdayChipTextActive,
                    ]}
                  >
                    {w.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Field 3: Waktu Mulai & Waktu Selesai */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>
            Waktu Perkuliahan <Text style={styles.requiredStar}>*</Text>
          </Text>
          <View style={styles.timeInputsRow}>
            <View style={styles.timeInputCol}>
              <Text style={styles.pickerMiniLabel}>Mulai (HH:mm)</Text>
              <Pressable
                style={styles.timeInput}
                onPress={() => setIsStartTimePickerOpen(true)}
                accessibilityRole="button"
                accessibilityLabel="Pilih jam mulai kuliah"
              >
                <Text style={styles.timeInputText}>{scheduleStartTime}</Text>
              </Pressable>
            </View>
            <View style={styles.timeInputCol}>
              <Text style={styles.pickerMiniLabel}>Selesai (HH:mm)</Text>
              <Pressable
                style={styles.timeInput}
                onPress={() => setIsEndTimePickerOpen(true)}
                accessibilityRole="button"
                accessibilityLabel="Pilih jam selesai kuliah"
              >
                <Text style={styles.timeInputText}>{scheduleEndTime}</Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* Realtime Conflict Warning Box */}
        {conflictSchedule && (
          <View style={styles.conflictWarningBox}>
            <AlertTriangle size={20} color={THEME.colors.coral} strokeWidth={2.5} />
            <View style={{ flex: 1 }}>
              <Text style={styles.conflictWarningTitle}>Bentrok Terdeteksi!</Text>
              <Text style={styles.conflictWarningDesc}>
                Jadwal bertabrakan dengan{' '}
                <Text style={{ fontWeight: '700' }}>{conflictSchedule.title}</Text> (
                {formatMinutesToTime(conflictSchedule.startMin)} -{' '}
                {formatMinutesToTime(conflictSchedule.endMin)}
                {conflictSchedule.room ? ` di ${conflictSchedule.room}` : ''}).
              </Text>
            </View>
          </View>
        )}

        {/* Field 4: Ruangan */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Ruang Kuliah</Text>
          <TextInput
            style={styles.textInput}
            placeholder={activeCourse?.className || 'Contoh: Lab Komputer 3, Gedung C'}
            placeholderTextColor={THEME.colors.mutedFaint}
            value={scheduleRoom}
            onChangeText={setScheduleRoom}
            spellCheck={false}
            autoComplete="off"
            importantForAutofill="no"
          />
        </View>

        {/* Field 5: Frekuensi / Interval */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Frekuensi Pertemuan</Text>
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
                Tiap Minggu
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
                2 Minggu Sekali
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Save Button */}
        <Pressable
          style={styles.saveButton}
          onPress={handleSaveSchedule}
          accessibilityLabel="Simpan Jadwal Kuliah"
        >
          <Save size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          <Text style={styles.saveButtonText}>Simpan Jadwal</Text>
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
        title="Batalkan jadwal ini?"
        message="Data yang kamu isi belum disimpan."
        cancelLabel="Lanjut mengisi"
        confirmLabel="Batalkan & keluar"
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
        title="Mata Kuliah Diperlukan"
        message="Semester ini belum memiliki mata kuliah terdaftar. Silakan tambahkan mata kuliah terlebih dahulu sebelum mengatur jadwal kuliah mingguan."
        variant="warning"
        confirmLabel="+ Buat Mata Kuliah"
        cancelLabel="Kembali"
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
