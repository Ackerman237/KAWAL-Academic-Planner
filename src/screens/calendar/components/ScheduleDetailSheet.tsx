import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { AppSheet } from '../../../components/ui/kawal/AppSheet.tsx';
import { AppDialog } from '../../../components/ui/kawal/AppDialog.tsx';
import { AppButton } from '../../../components/ui/kawal/AppButton.tsx';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { formatMinutesToTime, type CalendarOccurrence } from '../../../data/repositories/calendarRepo.ts';
import { formatHomeDateHeader } from '../../../data/repositories/homeRepo.ts';
import { daysFull } from '../../../i18n/dateNames.ts';
import type { Event } from '../../../domain/types.ts';
import { createStyles } from './scheduleSheets.styles.ts';
import { KIND_KEYS } from './kindKeys.ts';

const CATEGORY_KEYS: Record<string, string> = {
  ORGANIZATION: 'calendar.catOrg',
  SELF_STUDY: 'calendar.catSelf',
  COMMITTEE: 'calendar.catCommittee',
  HEALTH: 'calendar.catHealth',
  WORK: 'calendar.catWork',
  OTHER: 'calendar.catOther',
  PERSONAL: 'calendar.catPersonal',
};

interface ScheduleDetailSheetProps {
  occurrence: CalendarOccurrence | null;
  event: Event | undefined;
  onClose: () => void;
  onEdit: (occurrence: CalendarOccurrence) => void;
  onCancelSession: (occurrence: CalendarOccurrence) => void;
  onDeleteOne: (occurrence: CalendarOccurrence) => void;
  onDeleteAll: (occurrence: CalendarOccurrence) => void;
}

/** Rincian jadwal yang diketuk, dengan konfirmasi hapus di atasnya. */
export function ScheduleDetailSheet({
  occurrence, event, onClose, onEdit, onCancelSession, onDeleteOne, onDeleteAll,
}: ScheduleDetailSheetProps) {
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const [confirming, setConfirming] = useState(false);
  // Isi terakhir dipertahankan supaya tidak kosong selagi lembar menutup.
  const [shown, setShown] = useState<{ occ: CalendarOccurrence; event: Event | undefined } | null>(null);
  if (occurrence && (shown?.occ !== occurrence || shown.event !== event)) setShown({ occ: occurrence, event });
  if (!shown) return null;

  const { occ } = shown;
  const weekly = shown.event?.repeat === 'WEEKLY';
  const interval = Math.max(1, shown.event?.intervalWeeks || 1);
  const day = new Date(`${occ.date}T12:00:00`);
  const dateLabel = `${formatHomeDateHeader(day.getTime())} ${day.getFullYear()}`;
  const time = `${formatMinutesToTime(occ.startMin)}–${formatMinutesToTime(occ.endMin)}`;

  const rows = [
    [t('calendar.detailPlace'), occ.room],
    [t('calendar.detailLecturer'), occ.lecturer],
    [
      t('calendar.detailRepeat'),
      !weekly ? t('calendar.repeatOnce') : interval === 1 ? t('calendar.repeatWeekly') : t('calendar.repeatEvery', { n: interval }),
    ],
    [t('calendar.detailCategory'), occ.category && t(CATEGORY_KEYS[occ.category] ?? 'calendar.catPersonal')],
    [t('calendar.detailNotes'), occ.notes],
  ].filter((row): row is [string, string] => !!row[1]);

  const close = () => {
    setConfirming(false);
    onClose();
  };

  return (
    <>
      <AppSheet visible={occurrence !== null} onClose={close} closeLabel={t('session.closeA11y')}>
        <View style={styles.head}>
          <Text style={styles.kind}>{t(KIND_KEYS[occ.kind])}</Text>
          <Text style={styles.heading} accessibilityRole="header">{occ.title}</Text>
          <Text style={styles.when}>{`${dateLabel} · ${time}`}</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.rows}>
          {rows.map(([label, value]) => (
            <View key={label} style={styles.detailRow}>
              <Text style={styles.detailLabel}>{label}</Text>
              <Text style={styles.detailValue}>{value}</Text>
            </View>
          ))}
        </View>
        <View style={styles.actions}>
          {/* Form aktivitas pribadi hanya mengenal satu tanggal, jadi yang berulang tidak bisa diubah. */}
          {(occ.kind === 'LECTURE' || occ.kind === 'PRACTICUM' || occ.kind === 'EXAM' || (occ.kind === 'PERSONAL' && !weekly)) && (
            <AppButton title={t('calendar.editSchedule')} onPress={() => onEdit(occ)} />
          )}
          <AppButton title={t('calendar.cancelOrMove')} variant="secondary" onPress={() => onCancelSession(occ)} />
          <Pressable style={styles.linkButton} onPress={() => setConfirming(true)} accessibilityRole="button">
            <Text style={styles.link}>{t('calendar.deleteSchedule')}</Text>
          </Pressable>
        </View>
      </AppSheet>

      <AppDialog
        visible={confirming && occurrence !== null}
        onClose={() => setConfirming(false)}
        closeLabel={t('actions.cancel')}
        title={t('calendar.deleteTitle')}
        message={
          weekly
            ? t('calendar.deleteWeeklyBody', { title: occ.title, day: daysFull()[day.getDay()], time })
            : t('calendar.deleteOnceBody', { title: occ.title, date: dateLabel, time })
        }
      >
        {weekly && (
          <AppButton
            title={t('calendar.deleteToday')}
            variant="secondary"
            size="md"
            onPress={() => {
              setConfirming(false);
              onDeleteOne(occ);
            }}
          />
        )}
        <AppButton
          title={t(weekly ? 'calendar.deleteAll' : 'calendar.deleteSchedule')}
          variant="danger"
          size="md"
          onPress={() => {
            setConfirming(false);
            onDeleteAll(occ);
          }}
        />
        <Pressable style={styles.linkButton} onPress={() => setConfirming(false)} accessibilityRole="button">
          <Text style={styles.link}>{t('actions.cancel')}</Text>
        </Pressable>
      </AppDialog>
    </>
  );
}
