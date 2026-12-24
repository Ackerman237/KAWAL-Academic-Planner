import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AppButton, AppDateSheet, AppDialog, AppField, AppFieldGroup, AppSelect } from '../../components/ui/kawal/index.ts';
import { useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { deleteMeetingInDb, getCourseMeetings, saveMeetingToDb } from '../../data/repositories/meetingsRepo.ts';
import { extraMeetingId, isExtraMeeting, type MeetingItem } from '../../domain/meetings.ts';
import { formatDateIndoDay, localTodayStr } from '../../domain/time.ts';
import { removeFile, uniqueId } from '../../features/meetings/files.ts';
import { showToast } from '../../features/feedback/toast.ts';
import { MeetingFormFrame } from './components/MeetingFormFrame.tsx';
import { useMeeting } from './useMeeting.ts';
import { createStyles } from './meetings.styles.ts';
import { FadeScrollView } from '../../components/ui/kawal/FadeScrollView.tsx';

/** Tambah atau ubah pertemuan: judul dan tanggal. Belum digambar; memakai gaya form yang ada. */
export function MeetingFormScreen() {
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const router = useRouter();
  const { data, item, content } = useMeeting();
  const [today] = useState(() => localTodayStr(Date.now()));
  const [initial] = useState({ title: item?.meeting?.title ?? '', date: item?.date ?? today });
  const [title, setTitle] = useState(initial.title);
  const [date, setDate] = useState(initial.date);
  const [picking, setPicking] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleted, setDeleted] = useState(false);
  if (!data) return null;

  const isExtra = !item || isExtraMeeting(item.id);

  const save = () => {
    if (item) {
      saveMeetingToDb(item, isExtra ? { title, date } : { title });
      return true;
    }
    // Tanggal yang sudah ada jadwalnya dan masih kosong: isi pertemuan itu, bukan membuat kembarannya.
    const slot = getCourseMeetings(data.course.id, Date.now(), date)?.items.find((row) => row.date === date && row.number !== undefined && !row.meeting);
    const target: MeetingItem = slot ?? {
      id: extraMeetingId(uniqueId('m')),
      courseId: data.course.id,
      kind: 'LECTURE',
      slotDate: date,
      date,
      isNext: false,
    };
    saveMeetingToDb(target, { title });
    return true;
  };

  const remove = () => {
    setConfirming(false);
    setDeleted(true);
    try {
      deleteMeetingInDb(item!.id);
    } catch (err: any) {
      setDeleted(false);
      showToast(err?.message ?? t('tasks.saveFailed'), 'alert');
      return;
    }
    content.files.forEach((file) => void removeFile(file));
    setTimeout(() => {
      router.dismissTo({ pathname: '/meeting/list', params: { courseId: data.course.id } });
      showToast(t('meetings.deleted'));
    }, 0);
  };

  return (
    <MeetingFormFrame
      title={t(item ? 'meetings.edit' : 'meetings.add')}
      saveLabel={t('meetings.save')}
      savedToast={t(item ? 'toast.changes' : 'meetings.saved')}
      isDirty={!deleted && (title.trim() !== initial.title || date !== initial.date)}
      onSave={save}
    >
      <FadeScrollView contentContainerStyle={styles.formContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <AppField
          label={t('meetings.titleField')}
          value={title}
          onChangeText={setTitle}
          placeholder={t('meetings.titlePh')}
          importantForAutofill="no"
        />
        {isExtra ? (
          <AppSelect label={t('taskForm.date')} value={formatDateIndoDay(date)} onPress={() => setPicking(true)} />
        ) : (
          <AppFieldGroup label={t('taskForm.date')}>
            <View style={styles.dateFixed}>
              <Text style={styles.dateText}>{formatDateIndoDay(date)}</Text>
            </View>
            <Text style={styles.rowSub}>{t('meetings.dateFromSchedule')}</Text>
          </AppFieldGroup>
        )}
        {item && isExtra && (
          <AppButton title={t('meetings.delete')} variant="dangerOutline" onPress={() => setConfirming(true)} />
        )}
      </FadeScrollView>

      <AppDateSheet visible={picking} value={date} onChange={setDate} onClose={() => setPicking(false)} />
      <AppDialog
        visible={confirming}
        onClose={() => setConfirming(false)}
        closeLabel={t('actions.cancel')}
        title={t('meetings.deleteTitle')}
        message={t('meetings.deleteMsg')}
      >
        <AppButton title={t('actions.delete')} variant="danger" size="md" onPress={remove} />
        <AppButton title={t('actions.cancel')} variant="secondary" size="md" onPress={() => setConfirming(false)} />
      </AppDialog>
    </MeetingFormFrame>
  );
}
