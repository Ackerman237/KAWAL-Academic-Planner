import React, { useCallback, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Calendar as CalendarIcon, MapPin } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import {
  AppButton,
  AppDateSheet,
  AppField,
  AppFieldGroup,
  AppReminderField,
  AppTimePair,
  AppTopBar,
} from '../../../components/ui/kawal/index.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import type { Event } from '../../../domain/types.ts';
import { formatDateIndoShort, localTodayStr } from '../../../domain/time.ts';
import { moveStart } from '../../../domain/scheduleForm.ts';
import {
  PERSONAL_CATEGORIES,
  newPersonalDraft,
  personalToDraft,
  type PersonalDraft,
} from '../../../domain/personalForm.ts';
import { insertEventToDb } from '../../../data/repositories/calendarRepo.ts';
import { saveScheduleEdit } from '../../../data/repositories/scheduleEditRepo.ts';
import { getRemindersFromDb, saveEventReminders } from '../../../data/repositories/remindersRepo.ts';
import { reconcileAlarmQueue } from '../../../data/repositories/alarmQueueRepo.ts';
import { getActiveSemesterIdFromDb } from '../../../data/repositories/semestersRepo.ts';
import { useExitGuard } from '../useExitGuard.ts';
import { createStyles as createFormStyles } from '../scheduleForm.styles.ts';
import { createStyles } from '../personalForm.styles.ts';
import { showToast } from '../../../features/feedback/toast.ts';
import { ExitDialog, MessageDialog } from './FormDialogs.tsx';
import { FadeScrollView } from '../../../components/ui/kawal/FadeScrollView.tsx';

interface PersonalActivityFormViewProps {
  /** Aktivitas yang sedang diubah; kosong berarti aktivitas baru. */
  event?: Event;
  onBack: () => void;
  onSaved: () => void;
}

/** Durasi bila jam mulai melewati jam selesai. */
const DEFAULT_MINUTES = 60;

/** "Aktivitas pribadi" (26:11109). */
export function PersonalActivityFormView({ event, onBack, onSaved }: PersonalActivityFormViewProps) {
  const formStyles = useThemedStyles(createFormStyles);
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { colors, form } = theme.kawal;
  const { t } = useTranslation();

  const freshDraft = () =>
    event ? personalToDraft(event, getRemindersFromDb(), Date.now()) : newPersonalDraft(Date.now());
  const [initial, setInitial] = useState<PersonalDraft>(freshDraft);
  const [draft, setDraft] = useState(initial);
  const [dateOpen, setDateOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [done, setDone] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const savingRef = useRef(false);

  const set = (patch: Partial<PersonalDraft>) => setDraft((prev) => ({ ...prev, ...patch }));
  const timeError = draft.endMin <= draft.startMin;
  const isDirty = !done && JSON.stringify(initial) !== JSON.stringify(draft);

  const reset = useCallback(() => {
    const next = freshDraft();
    setInitial(next);
    setDraft(next);
    setSubmitted(false);
    setDone(false);
    savingRef.current = false;
  }, [event]);

  const exit = useExitGuard(isDirty, onBack, reset);

  const save = () => {
    if (savingRef.current) return;
    setSubmitted(true);
    if (!draft.title.trim() || timeError) return;

    const now = Date.now();
    const next: Event = {
      createdAt: now,
      ...event,
      id: event?.id ?? `act-${now}`,
      semesterId: event?.semesterId ?? getActiveSemesterIdFromDb(),
      kind: 'PERSONAL',
      category: draft.category,
      title: draft.title.trim(),
      room: draft.room.trim() || undefined,
      notes: draft.notes.trim() || undefined,
      repeat: 'NONE',
      date: draft.date,
      intervalWeeks: 1,
      startMin: draft.startMin,
      endMin: draft.endMin,
      updatedAt: now,
    };

    savingRef.current = true;
    try {
      if (event) saveScheduleEdit(event, next, localTodayStr(now));
      else insertEventToDb(next);
      saveEventReminders(next, draft.reminders);
      reconcileAlarmQueue();
    } catch (err: any) {
      savingRef.current = false;
      setSaveError(err?.message || t('personalForm.saveFailed'));
      return;
    }

    // Kosongkan penjaga keluar dulu, baru pindah layar.
    setDone(true);
    setTimeout(() => {
      reset();
      onSaved();
      showToast(t(event ? 'toast.changes' : 'toast.activity'));
    }, 0);
  };

  const optional = t('form.optionalMark');

  return (
    <SafeAreaView style={formStyles.screen} edges={['top']}>
      <FadeScrollView contentContainerStyle={formStyles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <AppTopBar
          title={t(event ? 'personalForm.editTitle' : 'personalForm.title')}
          onBack={exit.requestExit}
          backLabel={t('actions.back')}
        />

        <AppField
          label={t('personalForm.name')}
          placeholder={t('personalForm.namePh')}
          value={draft.title}
          onChangeText={(title) => set({ title })}
          error={submitted && !draft.title.trim() ? t('personalForm.nameRequired') : undefined}
          maxLength={100}
          autoCorrect={false}
          spellCheck={false}
          autoComplete="off"
          importantForAutofill="no"
        />

        <AppFieldGroup label={t('personalForm.category')}>
          <View style={styles.categories}>
            {PERSONAL_CATEGORIES.map(({ key, labelKey }) => {
              const selected = draft.category === key;
              return (
                <Pressable
                  key={key}
                  // "Lainnya" tidak ikut melebar supaya baris terakhirnya tetap ringkas.
                  style={[styles.category, key !== 'OTHER' && styles.categoryGrow, selected && styles.categoryOn]}
                  onPress={() => set({ category: key })}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={t('personalForm.pickCategoryA11y', { name: t(labelKey) })}
                >
                  <Text style={[styles.categoryText, selected && styles.categoryTextOn]}>{t(labelKey)}</Text>
                </Pressable>
              );
            })}
          </View>
        </AppFieldGroup>

        <AppFieldGroup label={t('personalForm.dateTime')}>
          <Pressable
            style={styles.date}
            onPress={() => setDateOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={t('personalForm.dateA11y', { date: formatDateIndoShort(draft.date) })}
          >
            <CalendarIcon size={form.icon} color={colors.textMuted} />
            <Text style={styles.dateValue}>{`${formatDateIndoShort(draft.date)} ${draft.date.slice(0, 4)}`}</Text>
          </Pressable>
          <AppTimePair
            startMin={draft.startMin}
            endMin={draft.endMin}
            onStart={(startMin) => setDraft((prev) => ({ ...prev, ...moveStart(prev, startMin, DEFAULT_MINUTES) }))}
            onEnd={(endMin) => set({ endMin })}
            startLabel={t('personalForm.startMini')}
            endLabel={t('personalForm.endMini')}
            error={timeError ? t('form.endAfterStart') : undefined}
          />
        </AppFieldGroup>

        <AppField
          label={t('personalForm.location')}
          optional={optional}
          icon={<MapPin size={form.icon} color={colors.textMuted} />}
          placeholder={t('personalForm.locationPh')}
          value={draft.room}
          onChangeText={(room) => set({ room })}
          maxLength={100}
          autoCorrect={false}
          spellCheck={false}
        />
        <AppField
          label={t('personalForm.notes')}
          optional={optional}
          placeholder={t('personalForm.notesPh')}
          value={draft.notes}
          onChangeText={(notes) => set({ notes })}
          multiline
          autoCorrect={false}
          spellCheck={false}
        />

        <AppReminderField value={draft.reminders} onChange={(reminders) => set({ reminders })} notifyOnly />

        <AppButton title={t(event ? 'taskForm.saveEdit' : 'personalForm.save')} onPress={save} />
      </FadeScrollView>

      <AppDateSheet visible={dateOpen} value={draft.date} onChange={(date) => set({ date })} onClose={() => setDateOpen(false)} />
      <ExitDialog title={t('personalForm.cancelTitle')} {...exit.dialog} />
      <MessageDialog title={t('tasks.saveFailed')} message={saveError} onDone={() => setSaveError(null)} />
    </SafeAreaView>
  );
}
