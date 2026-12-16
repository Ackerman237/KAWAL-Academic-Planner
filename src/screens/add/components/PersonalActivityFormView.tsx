import React, { useState, useCallback, useRef } from 'react';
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
import { useFocusEffect } from 'expo-router';
import { useNavigation, usePreventRemove } from '@react-navigation/native';
import {
  ArrowLeft,
  Calendar as CalendarIcon,
  Clock,
  Bell,
  Save,
} from 'lucide-react-native';
import { THEME } from '../../../theme/tokens.ts';
import { KawalConfirmModal } from '../../../components/ui/KawalConfirmModal.tsx';
import { useKawalAlert } from '../../../components/ui/useKawalAlert.tsx';
import { KawalDatePickerModal } from '../../../components/ui/KawalDatePickerModal.tsx';
import { KawalTimePickerModal } from '../../../components/ui/KawalTimePickerModal.tsx';
import type { Event, EventCategory, Reminder } from '../../../domain/types.ts';
import {
  formatMinutesToTime,
  formatDateIndoShort,
  localDateStr,
} from '../../../domain/time.ts';
import { insertEventToDb } from '../../../data/repositories/calendarRepo.ts';
import { getActiveSemesterIdFromDb } from '../../../data/repositories/semestersRepo.ts';
import { insertReminderToDb } from '../../../data/repositories/remindersRepo.ts';
import { reconcileAlarmQueue } from '../../../data/repositories/alarmQueueRepo.ts';
import { isPersonalFormDirty } from '../../../domain/validation.ts';
import { styles } from '../add.styles.ts';

interface PersonalActivityFormViewProps {
  onBack: () => void;
  onSaved: () => void;
}

const CATEGORIES: { key: EventCategory; label: string }[] = [
  { key: 'PERSONAL', label: 'Pribadi' },
  { key: 'ORGANIZATION', label: 'Organisasi' },
  { key: 'SELF_STUDY', label: 'Belajar Mandiri' },
  { key: 'COMMITTEE', label: 'Kepanitiaan' },
];

const REMINDER_OPTIONS: { key: 'none' | '30menit' | '1jam'; label: string }[] = [
  { key: 'none', label: 'Tanpa pengingat' },
  { key: '30menit', label: '30 menit sebelum' },
  { key: '1jam', label: '1 jam sebelum' },
];

export function PersonalActivityFormView({
  onBack,
  onSaved,
}: PersonalActivityFormViewProps) {
  const navigation = useNavigation();

  // Form State
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<EventCategory>('PERSONAL');
  const [selectedDate, setSelectedDate] = useState<string>(() => localDateStr(Date.now()));
  const [startMin, setStartMin] = useState<number>(16 * 60); // 16:00
  const [endMin, setEndMin] = useState<number>(18 * 60);     // 18:00
  const [room, setRoom] = useState('');
  const [notes, setNotes] = useState('');
  const [reminderTiming, setReminderTiming] = useState<'none' | '30menit' | '1jam'>('none');
  const [isSaved, setIsSaved] = useState(false);
  const [titleEmptyAlertVisible, setTitleEmptyAlertVisible] = useState(false);
  const [timeInvalidAlertVisible, setTimeInvalidAlertVisible] = useState(false);
  const isSavingRef = useRef(false);
  const { showAlert, alertElement } = useKawalAlert();

  // Modals
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [isStartTimePickerOpen, setIsStartTimePickerOpen] = useState(false);
  const [isEndTimePickerOpen, setIsEndTimePickerOpen] = useState(false);
  const [confirmExitVisible, setConfirmExitVisible] = useState(false);
  const pendingExitActionRef = useRef<
    Parameters<Parameters<typeof usePreventRemove>[1]>[0]['data']['action'] | null
  >(null);

  const isDirty = !isSaved && isPersonalFormDirty({
    title,
    room,
    notes,
    category,
  });

  const handleReset = () => {
    setTitle('');
    setCategory('PERSONAL');
    setSelectedDate(localDateStr(Date.now()));
    setStartMin(16 * 60);
    setEndMin(18 * 60);
    setRoom('');
    setNotes('');
    setReminderTiming('none');
    setIsSaved(false);
  };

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

  usePreventRemove(isDirty, ({ data }) => {
    requestExit(data.action);
  });

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;
      const onHardwareBack = () => {
        if (isDatePickerOpen) {
          setIsDatePickerOpen(false);
          return true;
        }
        if (isStartTimePickerOpen) {
          setIsStartTimePickerOpen(false);
          return true;
        }
        if (isEndTimePickerOpen) {
          setIsEndTimePickerOpen(false);
          return true;
        }
        if (confirmExitVisible) {
          setConfirmExitVisible(false);
          return true;
        }
        if (isDirty) {
          requestExit();
          return true;
        }
        return false;
      };
      const sub = BackHandler.addEventListener('hardwareBackPress', onHardwareBack);
      return () => sub.remove();
    }, [isDatePickerOpen, isStartTimePickerOpen, isEndTimePickerOpen, confirmExitVisible, isDirty, requestExit])
  );

  const handleSave = () => {
    if (isSavingRef.current) return;
    if (!title.trim()) {
      setTitleEmptyAlertVisible(true);
      return;
    }
    if (endMin <= startMin) {
      setTimeInvalidAlertVisible(true);
      return;
    }
    isSavingRef.current = true;

    const newEvent: Event = {
      id: `act-${Date.now()}`,
      semesterId: getActiveSemesterIdFromDb(),
      kind: 'PERSONAL',
      category,
      title: title.trim(),
      room: room.trim() ? room.trim() : undefined,
      notes: notes.trim() ? notes.trim() : undefined,
      repeat: 'NONE',
      date: selectedDate,
      intervalWeeks: 1,
      startMin,
      endMin,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    try {
      insertEventToDb(newEvent);
    } catch (err: any) {
      isSavingRef.current = false;
      showAlert({
        title: 'Gagal Menyimpan',
        message: err?.message || 'Tidak dapat menyimpan aktivitas.',
        variant: 'danger',
      });
      return;
    }

    if (reminderTiming !== 'none') {
      const offsetMin = reminderTiming === '1jam' ? 60 : 30;
      const newReminder: Reminder = {
        id: `rem-${newEvent.id}`,
        targetType: 'EVENT',
        eventId: newEvent.id,
        title: newEvent.title,
        channel: 'NOTIFICATION',
        offsetMin,
        isEnabled: true,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      insertReminderToDb(newReminder);
      reconcileAlarmQueue();
    }

    // Tab form tetap ter-mount: kosongkan isian agar tidak tersimpan dobel.
    handleReset();
    isSavingRef.current = false;
    onSaved();
  };

  return (
    <SafeAreaView style={styles.formContainer}>
      {/* Form Sub-Header Bar */}
      <View style={styles.formHeader}>
        <View style={styles.formHeaderLeft}>
          <Pressable
            style={styles.backButton}
            onPress={() => requestExit()}
            accessibilityLabel="Kembali ke pilihan"
          >
            <ArrowLeft size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>
          <Text style={styles.formHeaderTitle}>Aktivitas pribadi</Text>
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
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Nama Aktivitas */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>
            NAMA AKTIVITAS <Text style={styles.requiredStar}>*</Text>
          </Text>
          <TextInput
            style={styles.textInput}
            placeholder="Contoh: Rapat BEM, Belajar Mandiri UTS, Olahraga"
            placeholderTextColor={THEME.colors.muted}
            value={title}
            onChangeText={setTitle}
            maxLength={100}
            autoCorrect={false}
            autoCapitalize="sentences"
            spellCheck={false}
            autoComplete="off"
            importantForAutofill="no"
          />
        </View>

        {/* Kategori Aktivitas */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>KATEGORI</Text>
          <View style={styles.chipsRow}>
            {CATEGORIES.map((cat) => {
              const isActive = category === cat.key;
              return (
                <Pressable
                  key={cat.key}
                  style={[
                    styles.timingChip,
                    isActive && styles.timingChipActive,
                  ]}
                  onPress={() => setCategory(cat.key)}
                  accessibilityRole="button"
                  accessibilityLabel={`Pilih kategori ${cat.label}`}
                >
                  <Text
                    style={[
                      styles.timingChipText,
                      isActive && styles.timingChipTextActive,
                    ]}
                  >
                    {cat.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Tanggal & Waktu */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>
            TANGGAL & WAKTU <Text style={styles.requiredStar}>*</Text>
          </Text>
          <View style={styles.dateTimeRow}>
            {/* Tanggal */}
            <Pressable
              style={styles.pickerButton}
              onPress={() => setIsDatePickerOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={`Tanggal aktivitas: ${formatDateIndoShort(selectedDate)}`}
            >
              <CalendarIcon size={18} color={THEME.colors.ink} strokeWidth={2} />
              <View style={styles.pickerTextGroup}>
                <Text style={styles.pickerMiniLabel}>TANGGAL</Text>
                <Text style={styles.pickerValueText}>
                  {formatDateIndoShort(selectedDate)}
                </Text>
              </View>
            </Pressable>

            {/* Jam Mulai */}
            <Pressable
              style={styles.pickerButton}
              onPress={() => setIsStartTimePickerOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={`Jam mulai: ${formatMinutesToTime(startMin)} WIB`}
            >
              <Clock size={18} color={THEME.colors.ink} strokeWidth={2} />
              <View style={styles.pickerTextGroup}>
                <Text style={styles.pickerMiniLabel}>MULAI</Text>
                <Text style={styles.pickerValueText}>
                  {formatMinutesToTime(startMin)} WIB
                </Text>
              </View>
            </Pressable>
          </View>

          {/* Jam Selesai */}
          <View style={[styles.dateTimeRow, { marginTop: 6 }]}>
            <Pressable
              style={styles.pickerButton}
              onPress={() => setIsEndTimePickerOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={`Jam selesai: ${formatMinutesToTime(endMin)} WIB`}
            >
              <Clock size={18} color={THEME.colors.ink} strokeWidth={2} />
              <View style={styles.pickerTextGroup}>
                <Text style={styles.pickerMiniLabel}>SELESAI</Text>
                <Text style={styles.pickerValueText}>
                  {formatMinutesToTime(endMin)} WIB
                </Text>
              </View>
            </Pressable>
          </View>
        </View>

        {/* Lokasi / Tautan Pertemuan */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>LOKASI / TEMPAT (OPSIONAL)</Text>
          <TextInput
            style={styles.textInput}
            placeholder="Contoh: Gedung PKM Lt. 2 / Google Meet"
            placeholderTextColor={THEME.colors.muted}
            value={room}
            onChangeText={setRoom}
            maxLength={100}
            autoCorrect={false}
            autoCapitalize="sentences"
            spellCheck={false}
          />
        </View>

        {/* Catatan Tambahan */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>CATATAN (OPSIONAL)</Text>
          <TextInput
            style={styles.textAreaInput}
            placeholder="Tulis detail agenda atau catatan perlengkapan..."
            placeholderTextColor={THEME.colors.muted}
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
            autoCorrect={false}
            autoCapitalize="sentences"
            spellCheck={false}
          />
        </View>

        {/* Pengingat (Notifikasi) */}
        <View style={styles.fieldGroup}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 }}>
            <Bell size={14} color={THEME.colors.ink} strokeWidth={2} />
            <Text style={styles.fieldLabel}>PENGINGAT (NOTIFIKASI)</Text>
          </View>
          <View style={styles.chipsRow}>
            {REMINDER_OPTIONS.map((opt) => {
              const isActive = reminderTiming === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  style={[
                    styles.timingChip,
                    isActive && styles.timingChipActive,
                  ]}
                  onPress={() => setReminderTiming(opt.key)}
                  accessibilityRole="button"
                  accessibilityLabel={`Pilih ${opt.label}`}
                >
                  <Text
                    style={[
                      styles.timingChipText,
                      isActive && styles.timingChipTextActive,
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Tombol Simpan */}
        <View style={{ marginTop: 12 }}>
          <Pressable
            style={styles.saveButton}
            onPress={handleSave}
            accessibilityRole="button"
            accessibilityLabel="Simpan Aktivitas Pribadi"
          >
            <Save size={18} color={THEME.colors.ink} strokeWidth={2.5} />
            <Text style={styles.saveButtonText}>Simpan Aktivitas</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Date Picker Modal */}
      <KawalDatePickerModal
        visible={isDatePickerOpen}
        value={selectedDate}
        onChange={setSelectedDate}
        onClose={() => setIsDatePickerOpen(false)}
      />

      {/* Start Time Picker Modal */}
      <KawalTimePickerModal
        visible={isStartTimePickerOpen}
        value={startMin}
        onChange={(mins: number) => {
          setStartMin(mins);
          if (endMin <= mins) {
            setEndMin(Math.min(1439, mins + 60));
          }
        }}
        onClose={() => setIsStartTimePickerOpen(false)}
      />

      {/* End Time Picker Modal */}
      <KawalTimePickerModal
        visible={isEndTimePickerOpen}
        value={endMin}
        onChange={(mins: number) => setEndMin(mins)}
        onClose={() => setIsEndTimePickerOpen(false)}
      />

      {/* Exit Confirmation Modal */}
      <KawalConfirmModal
        visible={confirmExitVisible}
        title="Batalkan aktivitas ini?"
        message="Perubahan yang kamu buat belum tersimpan. Yakin ingin keluar?"
        confirmLabel="Batalkan & keluar"
        cancelLabel="Lanjut mengisi"
        onConfirm={confirmExit}
        onCancel={() => setConfirmExitVisible(false)}
      />

      {/* Title Empty Warning Modal */}
      <KawalConfirmModal
        visible={titleEmptyAlertVisible}
        title="Nama Aktivitas Kosong"
        message="Harap masukkan nama aktivitas terlebih dahulu sebelum menyimpan."
        variant="warning"
        confirmLabel="Mengerti"
        onCancel={() => setTitleEmptyAlertVisible(false)}
      />

      {/* Jam Tidak Valid Warning Modal */}
      <KawalConfirmModal
        visible={timeInvalidAlertVisible}
        title="Jam Tidak Valid"
        message="Jam selesai harus setelah jam mulai."
        variant="warning"
        confirmLabel="Mengerti"
        onCancel={() => setTimeInvalidAlertVisible(false)}
      />
      {alertElement}
    </SafeAreaView>
  );
}
