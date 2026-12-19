import { useTranslation } from 'react-i18next';
import React, { useState, useCallback, useRef } from 'react';
import { View, Text, ScrollView, BackHandler, Platform } from 'react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { useNavigation, usePreventRemove } from '@react-navigation/native';
import {
  ArrowLeft,
  Calendar as CalendarIcon,
  Clock,
  Save,
  MapPin,
  FileText,
} from 'lucide-react-native';
import { layoutAnimateNext } from '../../../features/device/motion.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { KawalConfirmModal } from '../../../components/ui/KawalConfirmModal.tsx';
import { useKawalAlert } from '../../../components/ui/useKawalAlert.tsx';
import { Input } from '../../../components/ui/Input.tsx';
import { KawalDatePickerModal } from '../../../components/ui/KawalDatePickerModal.tsx';
import { KawalTimePickerModal } from '../../../components/ui/KawalTimePickerModal.tsx';
import type { Event, EventCategory, Reminder } from '../../../domain/types.ts';
import {
  formatMinutesToTime,
  formatDateIndoShort,
  localDateStr,
  getLocalTimezoneLabel,
} from '../../../domain/time.ts';
import { insertEventToDb } from '../../../data/repositories/calendarRepo.ts';
import { getActiveSemesterIdFromDb } from '../../../data/repositories/semestersRepo.ts';
import { insertReminderToDb } from '../../../data/repositories/remindersRepo.ts';
import { ReminderPicker } from '../../../components/ui/ReminderPicker.tsx';
import { buildReminderId, type ReminderSpec } from '../../../domain/reminderOffsets.ts';
import { reconcileAlarmQueue } from '../../../data/repositories/alarmQueueRepo.ts';
import { isPersonalFormDirty } from '../../../domain/validation.ts';
import { createStyles } from '../add.styles.ts';

interface PersonalActivityFormViewProps {
  onBack: () => void;
  onSaved: () => void;
}

const CATEGORIES: { key: EventCategory; labelKey: string }[] = [
  { key: 'PERSONAL', labelKey: 'personalForm.catPersonal' },
  { key: 'SELF_STUDY', labelKey: 'personalForm.catSelf' },
  { key: 'ORGANIZATION', labelKey: 'personalForm.catOrg' },
  { key: 'HEALTH', labelKey: 'personalForm.catHealth' },
  { key: 'WORK', labelKey: 'personalForm.catWork' },
  { key: 'OTHER', labelKey: 'personalForm.catOther' },
];

const DEFAULT_PERSONAL_REMINDERS: ReminderSpec[] = [{ offsetMin: 30, channel: 'NOTIFICATION' }];

export function PersonalActivityFormView({
  onBack,
  onSaved,
}: PersonalActivityFormViewProps) {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const navigation = useNavigation();

  // Form State
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<EventCategory>('PERSONAL');
  const [selectedDate, setSelectedDate] = useState<string>(() => localDateStr(Date.now()));
  const [startMin, setStartMin] = useState<number>(16 * 60); // 16:00
  const [endMin, setEndMin] = useState<number>(18 * 60);     // 18:00
  const [room, setRoom] = useState('');
  const [notes, setNotes] = useState('');
  const [reminders, setReminders] = useState<ReminderSpec[]>(DEFAULT_PERSONAL_REMINDERS);
  const [isSaved, setIsSaved] = useState(false);
  const [activeOptionalPanel, setActiveOptionalPanel] = useState<'NONE' | 'LOCATION' | 'NOTES'>('NONE');
  const todayDateStr = localDateStr(Date.now());
  const tomorrowDateStr = localDateStr(Date.now() + 86_400_000);
  const nextWeekDateStr = localDateStr(Date.now() + 7 * 86_400_000);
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
    setReminders(DEFAULT_PERSONAL_REMINDERS);
    setActiveOptionalPanel('NONE');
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
        title: t('tasks.saveFailed'),
        message: err?.message || t('personalForm.saveFailed'),
        variant: 'danger',
      });
      return;
    }

    if (reminders.length > 0) {
      for (const spec of reminders) {
        const newReminder: Reminder = {
          id: buildReminderId(newEvent.id, spec.offsetMin),
          targetType: 'EVENT',
          eventId: newEvent.id,
          title: newEvent.title,
          channel: spec.channel,
          offsetMin: spec.offsetMin,
          isEnabled: true,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        insertReminderToDb(newReminder);
      }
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
            accessibilityLabel={t('form.backA11y')}
          >
            <ArrowLeft size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>
          <Text style={styles.formHeaderTitle}>{t('personalForm.title')}</Text>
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
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Kartu Inti: Nama Aktivitas + Kategori Fleksibel */}
        <View style={styles.taskHeroCard}>
          <View style={[styles.taskHeroStripe, { backgroundColor: THEME.colors.mint }]} />
          <View style={styles.taskHeroBody}>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>
                {t('personalForm.name')} <Text style={styles.requiredStar}>*</Text>
              </Text>
              <Input
                placeholder={t('personalForm.namePh')}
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

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>{t('personalForm.category')}</Text>
              <View style={styles.categoryGrid}>
                {CATEGORIES.map((cat) => {
                  const isActive = category === cat.key;
                  return (
                    <Pressable
                      key={cat.key}
                      style={[
                        styles.categoryGridChip,
                        isActive && styles.categoryGridChipActive,
                      ]}
                      onPress={() => setCategory(cat.key)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isActive }}
                      accessibilityLabel={t('personalForm.pickCategoryA11y', { name: t(cat.labelKey) })}
                    >
                      <Text
                        style={[
                          styles.categoryGridText,
                          isActive && styles.categoryGridTextActive,
                        ]}
                        numberOfLines={1}
                      >
                        {t(cat.labelKey)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        </View>

        {/* Tanggal & Waktu: Quick Chips + Kartu Terpadu */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>
            {t('personalForm.dateTime')} <Text style={styles.requiredStar}>*</Text>
          </Text>
          <View style={styles.quickDateRow}>
            {[
              { label: t('taskForm.quickToday'), value: todayDateStr },
              { label: t('taskForm.quickTomorrow'), value: tomorrowDateStr },
              { label: t('taskForm.quickNextWeek'), value: nextWeekDateStr },
            ].map((chip) => {
              const active = selectedDate === chip.value;
              return (
                <Pressable
                  key={chip.value}
                  onPress={() => setSelectedDate(chip.value)}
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
              accessibilityLabel={t('personalForm.dateA11y', { date: formatDateIndoShort(selectedDate) })}
            >
              <CalendarIcon size={18} color={THEME.colors.ink} strokeWidth={2.5} />
              <View style={styles.pickerTextGroup}>
                <Text style={styles.pickerMiniLabel}>{t('personalForm.dateMini')}</Text>
                <Text style={styles.pickerValueText}>
                  {formatDateIndoShort(selectedDate)}
                </Text>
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
                accessibilityLabel={t('personalForm.startA11y', { time: formatMinutesToTime(startMin) })}
              >
                <Clock size={16} color={THEME.colors.ink} strokeWidth={2.5} />
                <View style={styles.pickerTextGroup}>
                  <Text style={styles.pickerMiniLabel}>{t('personalForm.startMini')}</Text>
                  <Text style={styles.pickerValueText}>
                    {`${formatMinutesToTime(startMin)} ${getLocalTimezoneLabel()}`.trim()}
                  </Text>
                </View>
              </Pressable>

              <Pressable
                style={[styles.deadlineTimeCell, { flex: 1 }]}
                onPress={() => setIsEndTimePickerOpen(true)}
                accessibilityRole="button"
                accessibilityLabel={t('personalForm.endA11y', { time: formatMinutesToTime(endMin) })}
              >
                <Clock size={16} color={THEME.colors.ink} strokeWidth={2.5} />
                <View style={styles.pickerTextGroup}>
                  <Text style={styles.pickerMiniLabel}>{t('personalForm.endMini')}</Text>
                  <Text style={styles.pickerValueText}>
                    {`${formatMinutesToTime(endMin)} ${getLocalTimezoneLabel()}`.trim()}
                  </Text>
                </View>
              </Pressable>
            </View>
          </View>
        </View>

        {/* Opsi Tambahan Ringkas (Switch): Lokasi ↔ Catatan */}
        <View style={styles.fieldGroup}>
          <View style={styles.optionalToggleRow}>
            <Pressable
              onPress={() => {
                layoutAnimateNext();
                setActiveOptionalPanel((prev) => (prev === 'LOCATION' ? 'NONE' : 'LOCATION'));
              }}
              accessibilityRole="button"
              style={[
                styles.optionalToggleChip,
                activeOptionalPanel === 'LOCATION' && styles.optionalToggleChipActive,
              ]}
            >
              <MapPin size={14} color={THEME.colors.ink} strokeWidth={2.5} />
              <Text style={styles.optionalToggleText}>{t('personalForm.location')}</Text>
            </Pressable>

            <Pressable
              onPress={() => {
                layoutAnimateNext();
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

          {activeOptionalPanel === 'LOCATION' && (
            <Input
              placeholder={t('personalForm.locationPh')}
              value={room}
              onChangeText={setRoom}
              maxLength={100}
              autoCorrect={false}
              autoCapitalize="sentences"
              spellCheck={false}
            />
          )}

          {activeOptionalPanel === 'NOTES' && (
            <Input
              placeholder={t('personalForm.notesPh')}
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={3}
              autoCorrect={false}
              autoCapitalize="sentences"
              spellCheck={false}
            />
          )}
        </View>

        {/* Pengingat berlapis (notifikasi) */}
        <ReminderPicker value={reminders} onChange={setReminders} allowAlarm={false} />

        {/* Tombol Simpan */}
        <View style={{ marginTop: 12 }}>
          <Pressable
            style={styles.saveButton}
            onPress={handleSave}
            accessibilityRole="button"
            accessibilityLabel={t('personalForm.saveA11y')}
          >
            <Save size={18} color={THEME.colors.onPrimary} strokeWidth={2.5} />
            <Text style={styles.saveButtonText}>{t('personalForm.save')}</Text>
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
        title={t('personalForm.cancelTitle')}
        message={t('personalForm.cancelMsg')}
        variant="danger"
        confirmLabel={t('form.cancelExit')}
        cancelLabel={t('form.continueFilling')}
        onConfirm={confirmExit}
        onCancel={() => setConfirmExitVisible(false)}
      />

      {/* Title Empty Warning Modal */}
      <KawalConfirmModal
        visible={titleEmptyAlertVisible}
        title={t('personalForm.emptyTitle')}
        message={t('personalForm.emptyMsg')}
        variant="warning"
        confirmLabel={t('actions.understood')}
        onCancel={() => setTitleEmptyAlertVisible(false)}
      />

      {/* Jam Tidak Valid Warning Modal */}
      <KawalConfirmModal
        visible={timeInvalidAlertVisible}
        title={t('form.invalidTime')}
        message={t('personalForm.badTimeMsg')}
        variant="warning"
        confirmLabel={t('actions.understood')}
        onCancel={() => setTimeInvalidAlertVisible(false)}
      />
      {alertElement}
    </SafeAreaView>
  );
}
