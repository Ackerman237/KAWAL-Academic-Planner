import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Info, Move, Undo2, X } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { AppSheet } from '../../../components/ui/kawal/AppSheet.tsx';
import { AppButton } from '../../../components/ui/kawal/AppButton.tsx';
import { AppChip } from '../../../components/ui/kawal/AppChip.tsx';
import { AppBadge } from '../../../components/ui/kawal/AppBadge.tsx';
import { JoinClassButton, joinLinkOf } from './JoinClassButton.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { formatMinutesToTime, type CalendarOccurrence } from '../../../data/repositories/calendarRepo.ts';
import { formatDateIndoShort } from '../../../domain/time.ts';
import {
  isOnlineRoom,
  isPastSession,
  joinCancelNote,
  onlinePlatform,
  sessionDate,
  splitCancelNote,
} from '../../../domain/session.ts';
import { createStyles } from './session.styles.ts';
import { KIND_KEYS } from './kindKeys.ts';

const REASON_KEYS = [
  'session.reasonAbsent',
  'session.reasonMakeup',
  'session.reasonHoliday',
  'session.reasonSelfStudy',
] as const;

interface SessionSheetProps {
  occurrence: CalendarOccurrence | null;
  today: string;
  onClose: () => void;
  onMove: (occurrence: CalendarOccurrence) => void;
  onCancelSession: (occurrence: CalendarOccurrence, note: string) => void;
  onRestore: (occurrence: CalendarOccurrence) => void;
  onViewCourse: (courseId: string) => void;
}

/** "Pengaturan Jadwal Sesi": pindahkan, batalkan, atau kembalikan satu pertemuan. */
export function SessionSheet({
  occurrence, today, onClose, onMove, onCancelSession, onRestore, onViewCourse,
}: SessionSheetProps) {
  const styles = useThemedStyles(createStyles);
  const { colors, session } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const [reason, setReason] = useState<string>(REASON_KEYS[0]);
  const [extra, setExtra] = useState('');
  // Isi terakhir dipertahankan supaya tidak kosong selagi lembar menutup.
  const [shown, setShown] = useState<CalendarOccurrence | null>(null);
  if (occurrence && shown !== occurrence) {
    setShown(occurrence);
    setReason(REASON_KEYS[0]);
    setExtra('');
  }
  if (!shown) return null;

  const occ = shown;
  const past = isPastSession(occ.date, today);
  const date = sessionDate(occ);
  const room = occ.originalDate ? occ.originalRoom : occ.room;
  const cancelNote = splitCancelNote(occ.exceptionNote);
  const shortDate = (value: string) => `${formatDateIndoShort(value)} ${value.slice(0, 4)}`;
  const span = (start: number, end: number) => `${formatMinutesToTime(start)} - ${formatMinutesToTime(end)}`;
  const movedPlace = isOnlineRoom(occ.room) ? t('session.modeOnline') : occ.room;

  const infoBox = (text: string, note?: string) => (
    <View style={styles.infoBox}>
      <Info size={session.infoIcon} strokeWidth={2.1} color={colors.textMuted} />
      <View style={styles.infoBody}>
        <Text style={styles.infoText}>{text}</Text>
        {note ? <Text style={styles.infoNote}>{t('session.noteLine', { note })}</Text> : null}
      </View>
    </View>
  );

  const joinLink = joinLinkOf(occ);

  const restoreButton = (
    <AppButton
      title={t('session.restoreSchedule')}
      variant="secondary"
      icon={<Undo2 size={session.modeIcon} strokeWidth={2.2} color={colors.text} />}
      onPress={() => onRestore(occ)}
    />
  );

  let body: React.ReactNode;
  if (past) {
    body = infoBox(t('session.past'));
  } else if (occ.isCancelled) {
    body = (
      <>
        {infoBox([t('session.cancelledInfo'), cancelNote.reason].filter(Boolean).join(' '), cancelNote.extra)}
        {restoreButton}
      </>
    );
  } else if (occ.isMoved) {
    body = (
      <>
        {infoBox(t('session.moved'), occ.exceptionNote)}
        {joinLink ? <JoinClassButton url={joinLink} /> : null}
        <AppButton
          title={t('session.editMove')}
          variant={joinLink ? 'secondary' : undefined}
          style={styles.tallButton}
          onPress={() => onMove(occ)}
        />
        {restoreButton}
      </>
    );
  } else {
    body = (
      <>
        <Pressable
          style={styles.moveCard}
          onPress={() => onMove(occ)}
          accessibilityRole="button"
          accessibilityLabel={t('session.moveAction')}
        >
          <View style={styles.moveIcon}>
            <Move size={session.moveIcon} strokeWidth={2} color={colors.primary} />
          </View>
          <View style={styles.moveBody}>
            <Text style={styles.moveTitle}>{t('session.moveAction')}</Text>
            <Text style={styles.moveDesc}>{t('session.moveHint')}</Text>
          </View>
          <ChevronRight size={session.chevron} strokeWidth={2.2} color={colors.textMuted} />
        </Pressable>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('session.cancelTitle')}</Text>
          <Text style={styles.cardText}>{t('session.cancelSub')}</Text>
        </View>
        <View style={styles.reasons}>
          {REASON_KEYS.map((key) => (
            <AppChip
              key={key}
              label={t(key)}
              selected={reason === key}
              onPress={() => setReason(key)}
              style={styles.reason}
              labelStyle={[styles.reasonText, reason !== key && styles.reasonTextIdle]}
            />
          ))}
        </View>
        <TextInput
          value={extra}
          onChangeText={setExtra}
          placeholder={t('session.notePlaceholder')}
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={t('session.notePlaceholder')}
          maxLength={120}
          numberOfLines={1}
          style={styles.extraNote}
        />
        <AppButton
          title={t('session.cancelButton')}
          variant="dangerOutline"
          onPress={() => onCancelSession(occ, joinCancelNote(t(reason), extra))}
        />
      </>
    );
  }

  return (
    <AppSheet visible={occurrence !== null} onClose={onClose} closeLabel={t('session.closeA11y')}>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">{t('session.title')}</Text>
        <Pressable
          style={styles.close}
          onPress={onClose}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('session.closeA11y')}
        >
          <X size={session.closeIcon} strokeWidth={2.4} color={colors.textMuted} />
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.eyebrow}>
          {t(occ.kind === 'PERSONAL' ? 'session.personalSession' : 'session.academicSession')}
        </Text>
        <Text style={styles.cardTitle}>{`${occ.title} · ${t(KIND_KEYS[occ.kind])}`}</Text>
        <Text style={styles.cardText}>
          {[shortDate(date), span(occ.originalStartMin ?? occ.startMin, occ.originalEndMin ?? occ.endMin), room && (isOnlineRoom(room) ? onlinePlatform(room) || room : room)]
            .filter(Boolean)
            .join(' · ')}
        </Text>
        {occ.isMoved && (
          <View style={styles.cardBadge}>
            <AppBadge
              tone="moved"
              label={[
                t('session.movedChip', { date: formatDateIndoShort(occ.date), time: span(occ.startMin, occ.endMin) }),
                movedPlace,
              ]
                .filter(Boolean)
                .join(' · ')
                .toUpperCase()}
            />
          </View>
        )}
        {occ.isCancelled && (
          <View style={styles.cardBadge}>
            <AppBadge tone="cancelled" label={t('session.badgeCancelled')} />
          </View>
        )}
      </View>

      {body}

      {occ.courseId ? (
        <Pressable
          style={styles.link}
          onPress={() => onViewCourse(occ.courseId!)}
          accessibilityRole="button"
        >
          <Text style={styles.linkText}>{t('session.viewCourse')}</Text>
        </Pressable>
      ) : null}
    </AppSheet>
  );
}
