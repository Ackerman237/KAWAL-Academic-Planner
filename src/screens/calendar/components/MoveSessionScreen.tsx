import React, { useState } from 'react';
import { Modal, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Calendar, Info, Link2, MapPin, Video } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { AppTopBar } from '../../../components/ui/kawal/AppTopBar.tsx';
import { AppButton } from '../../../components/ui/kawal/AppButton.tsx';
import { AppChip } from '../../../components/ui/kawal/AppChip.tsx';
import { AppFieldGroup } from '../../../components/ui/kawal/AppField.tsx';
import { AppDateSheet } from '../../../components/ui/kawal/AppDateSheet.tsx';
import { AppDialog } from '../../../components/ui/kawal/AppDialog.tsx';
import { AppTimeSheet } from '../../../components/ui/kawal/AppTimeSheet.tsx';
import { useKawalAlert } from '../../../components/ui/useKawalAlert.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { modalAnimation } from '../../../features/device/motion.ts';
import { formatMinutesToTime, type CalendarOccurrence } from '../../../data/repositories/calendarRepo.ts';
import { formatDateIndoShort } from '../../../domain/time.ts';
import { moveStart } from '../../../domain/scheduleForm.ts';
import { normalizeLink } from '../../../domain/meetings.ts';
import { isOnlineRoom, isSameSession, onlinePlatform, onlineRoom, sessionDate, type MoveTarget } from '../../../domain/session.ts';
import { playSound } from '../../../features/sound/soundEngine.ts';
import { createStyles } from './session.styles.ts';
import { FadeScrollView } from '../../../components/ui/kawal/FadeScrollView.tsx';

export interface SessionClash {
  courseName?: string;
  existingTime: string;
  existingRoom?: string;
  incomingTime: string;
  incomingRoom?: string;
  overlapMinutes: number;
}

interface MoveSessionScreenProps {
  occurrence: CalendarOccurrence | null;
  today: string;
  onClose: () => void;
  /** Isi peringatan bila tujuan bertabrakan; `null` bila aman. */
  findClash: (occurrence: CalendarOccurrence, target: MoveTarget) => SessionClash | null;
  onSave: (occurrence: CalendarOccurrence, target: MoveTarget) => void;
  onRestore: (occurrence: CalendarOccurrence) => void;
}

export function MoveSessionScreen({ occurrence, onClose, ...rest }: MoveSessionScreenProps) {
  return (
    <Modal visible={occurrence !== null} animationType={modalAnimation('slide')} onRequestClose={onClose} statusBarTranslucent>
      {occurrence && <MoveForm key={occurrence.id} occurrence={occurrence} onClose={onClose} {...rest} />}
    </Modal>
  );
}

function MoveForm({
  occurrence: occ, today, onClose, findClash, onSave, onRestore,
}: MoveSessionScreenProps & { occurrence: CalendarOccurrence }) {
  const styles = useThemedStyles(createStyles);
  const { colors, session } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { showAlert, alertElement } = useKawalAlert();

  const [date, setDate] = useState(occ.date);
  const [startMin, setStartMin] = useState(occ.startMin);
  const [endMin, setEndMin] = useState(occ.endMin);
  const [online, setOnline] = useState(isOnlineRoom(occ.room));
  const [room, setRoom] = useState(isOnlineRoom(occ.room) ? '' : occ.room ?? '');
  const [platform, setPlatform] = useState(onlinePlatform(occ.room));
  const [link, setLink] = useState(occ.exceptionLink ?? '');
  const [note, setNote] = useState(occ.isMoved ? occ.exceptionNote ?? '' : '');
  const [picker, setPicker] = useState<'date' | 'start' | 'end' | null>(null);
  const [clash, setClash] = useState<SessionClash | null>(null);

  const original = sessionDate(occ);
  const originalRoom = occ.originalDate ? occ.originalRoom : occ.room;
  const originalTime = `${formatMinutesToTime(occ.originalStartMin ?? occ.startMin)} - ${formatMinutesToTime(occ.originalEndMin ?? occ.endMin)}`;
  // Tautan hanya berlaku untuk kelas online; "meet.google.com/..." dilengkapi https://.
  const url = online && link.trim() ? normalizeLink(link) : null;
  const target: MoveTarget = {
    date, startMin, endMin, note,
    room: online ? onlineRoom(platform) : room,
    link: url ?? undefined,
  };

  const submit = () => {
    if (online && link.trim() && !url) {
      showAlert({ title: t('session.saveFailed'), message: t('session.linkInvalid') });
      return;
    }
    if (isSameSession(occ, target)) return onClose();
    const problem = endMin <= startMin ? 'session.timeInvalid' : date < today ? 'session.dateInvalid' : null;
    if (problem) {
      showAlert({ title: t('session.saveFailed'), message: t(problem) });
      return;
    }
    const found = findClash(occ, target);
    if (!found) {
      onSave(occ, target);
      return;
    }
    playSound('warn');
    setClash(found);
  };

  const changeStart = (value: number) => {
    const next = moveStart({ startMin, endMin }, value, 60);
    setStartMin(next.startMin);
    setEndMin(next.endMin);
  };

  const modeChip = (value: boolean, label: string, Icon: typeof MapPin) => (
    <AppChip
      label={label}
      selected={online === value}
      onPress={() => setOnline(value)}
      style={styles.mode}
      labelStyle={[styles.modeText, online !== value && styles.modeTextIdle]}
      icon={<Icon size={session.modeIcon} strokeWidth={2.2} color={online === value ? colors.onPrimary : colors.text} />}
    />
  );

  // Jendela Modal sudah menyusut sendiri saat keyboard muncul; KeyboardAvoidingView di sini
  // membuat kolom yang baru diketuk langsung kehilangan fokus.
  return (
    <View style={styles.screen}>
      <View style={[styles.form, styles.intro, { paddingTop: Math.max(session.screenTop, insets.top) }]}>
        <AppTopBar title={t('session.moveScreenTitle')} onBack={onClose} backLabel={t('actions.cancel')} />
      </View>
      <FadeScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.intro}>
          <View style={styles.infoBox}>
            <Info size={session.infoIcon} strokeWidth={2.1} color={colors.textMuted} />
            <View style={styles.infoBody}>
              <Text style={styles.infoText}>{t('session.moveScope', { date: formatDateIndoShort(original) })}</Text>
            </View>
          </View>
          <Text style={styles.from}>
            {[occ.title, t('session.formerly', { info: [originalTime, originalRoom].filter(Boolean).join(' · ') })].join(' · ')}
          </Text>
        </View>

        <AppFieldGroup label={t('session.newDate')}>
          <Pressable
            style={styles.fieldBox}
            onPress={() => setPicker('date')}
            accessibilityRole="button"
            accessibilityLabel={`${t('session.newDate')}: ${formatDateIndoShort(date)}`}
          >
            <Calendar size={session.infoIcon} strokeWidth={2} color={colors.textMuted} />
            <Text style={styles.fieldText}>{`${formatDateIndoShort(date)} ${date.slice(0, 4)}`}</Text>
          </Pressable>
        </AppFieldGroup>

        <AppFieldGroup label={t('session.newTime')}>
          <View style={styles.times}>
            {([['start', 'session.start', startMin], ['end', 'session.end', endMin]] as const).map(([key, label, value]) => (
              <Pressable
                key={key}
                style={styles.timeBox}
                onPress={() => setPicker(key)}
                accessibilityRole="button"
                accessibilityLabel={`${t(label)} ${formatMinutesToTime(value)}`}
              >
                <Text style={styles.timeLabel}>{t(label)}</Text>
                <Text style={styles.timeValue}>{formatMinutesToTime(value)}</Text>
              </Pressable>
            ))}
          </View>
        </AppFieldGroup>

        <AppFieldGroup label={t('session.place')}>
          <View style={styles.modes}>
            {modeChip(false, t('session.modeRoom'), MapPin)}
            {modeChip(true, t('session.modeOnline'), Video)}
          </View>
        </AppFieldGroup>

        <AppFieldGroup label={t(online ? 'session.platform' : 'session.modeRoom')}>
          <View style={styles.fieldBox}>
            {online ? (
              <Video size={session.infoIcon} strokeWidth={2} color={colors.textMuted} />
            ) : (
              <MapPin size={session.infoIcon} strokeWidth={2} color={colors.textMuted} />
            )}
            <TextInput
              value={online ? platform : room}
              onChangeText={online ? setPlatform : setRoom}
              placeholder={online ? t('session.platformPlaceholder') : undefined}
              placeholderTextColor={colors.textMuted}
              accessibilityLabel={t(online ? 'session.platform' : 'session.modeRoom')}
              maxLength={80}
              numberOfLines={1}
              style={styles.fieldInput}
            />
          </View>
        </AppFieldGroup>

        {online && (
          <AppFieldGroup label={t('session.linkOptional')}>
            <View style={styles.fieldBox}>
              <Link2 size={session.infoIcon} strokeWidth={2} color={colors.textMuted} />
              <TextInput
                value={link}
                onChangeText={setLink}
                placeholder={t('session.linkPlaceholder')}
                placeholderTextColor={colors.textMuted}
                accessibilityLabel={t('session.linkOptional')}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                maxLength={500}
                numberOfLines={1}
                style={styles.fieldInput}
              />
            </View>
          </AppFieldGroup>
        )}

        <AppFieldGroup label={t('session.noteOptional')}>
          <TextInput
            value={note}
            onChangeText={setNote}
            accessibilityLabel={t('session.noteOptional')}
            multiline
            maxLength={200}
            style={styles.note}
          />
        </AppFieldGroup>
      </FadeScrollView>

      <View style={styles.footer}>
        <AppButton title={t('session.saveMove')} style={styles.tallButton} onPress={submit} />
        {occ.isMoved && (
          <Pressable style={styles.link} onPress={() => onRestore(occ)} accessibilityRole="button">
            <Text style={styles.linkText}>{t('session.restoreLink')}</Text>
          </Pressable>
        )}
      </View>

      <AppDateSheet visible={picker === 'date'} value={date} onChange={setDate} onClose={() => setPicker(null)} />
      <AppTimeSheet
        visible={picker === 'start' || picker === 'end'}
        value={picker === 'end' ? endMin : startMin}
        onChange={picker === 'end' ? setEndMin : changeStart}
        onClose={() => setPicker(null)}
      />
      <AppDialog
        visible={clash !== null}
        onClose={() => setClash(null)}
        closeLabel={t('conflictModal.closeA11y')}
        title={t('conflictModal.title', { name: clash?.courseName ?? '' })}
        message={
          clash
            ? [
                t('conflictModal.existing', { info: [clash.existingTime, clash.existingRoom].filter(Boolean).join(' · ') }),
                t('conflictModal.incoming', { info: [clash.incomingTime, clash.incomingRoom].filter(Boolean).join(' · ') }),
                t('conflictModal.overlap', { count: clash.overlapMinutes }),
              ].join('\n\n')
            : undefined
        }
      >
        <AppButton title={t('conflictModal.changeTime')} size="md" onPress={() => setClash(null)} />
        <AppButton
          title={t('conflictModal.saveAnyway')}
          variant="secondary"
          size="md"
          onPress={() => {
            setClash(null);
            onSave(occ, target);
          }}
        />
      </AppDialog>
      {alertElement}
    </View>
  );
}
