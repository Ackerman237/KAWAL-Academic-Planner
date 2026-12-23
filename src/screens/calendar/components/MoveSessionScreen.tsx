import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal, ScrollView, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Calendar, Info, MapPin, Video } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { AppTopBar } from '../../../components/ui/kawal/AppTopBar.tsx';
import { AppButton } from '../../../components/ui/kawal/AppButton.tsx';
import { AppChip } from '../../../components/ui/kawal/AppChip.tsx';
import { AppFieldGroup } from '../../../components/ui/kawal/AppField.tsx';
import { KawalDatePickerModal } from '../../../components/ui/KawalDatePickerModal.tsx';
import { KawalTimePickerModal } from '../../../components/ui/KawalTimePickerModal.tsx';
import { useKawalAlert } from '../../../components/ui/useKawalAlert.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { formatMinutesToTime, type CalendarOccurrence } from '../../../data/repositories/calendarRepo.ts';
import { formatDateIndoShort } from '../../../domain/time.ts';
import { isOnlineRoom, onlinePlatform, onlineRoom, sessionDate, type MoveTarget } from '../../../domain/session.ts';
import ConflictWarningModal, { type ConflictModalData } from '../../modals/ConflictWarningModal.tsx';
import { createStyles } from './session.styles.ts';

interface MoveSessionScreenProps {
  occurrence: CalendarOccurrence | null;
  today: string;
  onClose: () => void;
  /** Isi peringatan bila tujuan bertabrakan; `null` bila aman. */
  findClash: (occurrence: CalendarOccurrence, target: MoveTarget) => ConflictModalData | null;
  onSave: (occurrence: CalendarOccurrence, target: MoveTarget) => void;
  onRestore: (occurrence: CalendarOccurrence) => void;
}

export function MoveSessionScreen({ occurrence, onClose, ...rest }: MoveSessionScreenProps) {
  return (
    <Modal visible={occurrence !== null} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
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
  const [note, setNote] = useState(occ.isMoved ? occ.exceptionNote ?? '' : '');
  const [picker, setPicker] = useState<'date' | 'start' | 'end' | null>(null);
  const [clash, setClash] = useState<ConflictModalData | null>(null);

  const original = sessionDate(occ);
  const originalRoom = occ.originalDate ? occ.originalRoom : occ.room;
  const originalTime = `${formatMinutesToTime(occ.originalStartMin ?? occ.startMin)} - ${formatMinutesToTime(occ.originalEndMin ?? occ.endMin)}`;
  const target: MoveTarget = { date, startMin, endMin, room: online ? onlineRoom(platform) : room, note };

  const submit = () => {
    const problem = endMin <= startMin ? 'session.timeInvalid' : date < today ? 'session.dateInvalid' : null;
    if (problem) {
      showAlert({ title: t('session.saveFailed'), message: t(problem), variant: 'danger' });
      return;
    }
    const found = findClash(occ, target);
    if (found) setClash(found);
    else onSave(occ, target);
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

  return (
    <KeyboardAvoidingView style={styles.screen} behavior="padding">
      <View style={[styles.form, styles.intro, { paddingTop: Math.max(session.screenTop, insets.top) }]}>
        <AppTopBar title={t('session.moveScreenTitle')} onBack={onClose} backLabel={t('actions.cancel')} />
      </View>
      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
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
              style={styles.fieldInput}
            />
          </View>
        </AppFieldGroup>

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
      </ScrollView>

      <View style={styles.footer}>
        <AppButton title={t('session.saveMove')} style={styles.tallButton} onPress={submit} />
        {occ.isMoved && (
          <Pressable style={styles.link} onPress={() => onRestore(occ)} accessibilityRole="button">
            <Text style={styles.linkText}>{t('session.restoreLink')}</Text>
          </Pressable>
        )}
      </View>

      <KawalDatePickerModal visible={picker === 'date'} value={date} onChange={setDate} onClose={() => setPicker(null)} />
      <KawalTimePickerModal
        visible={picker === 'start' || picker === 'end'}
        value={picker === 'end' ? endMin : startMin}
        onChange={picker === 'end' ? setEndMin : setStartMin}
        onClose={() => setPicker(null)}
      />
      <ConflictWarningModal
        visible={clash !== null}
        data={clash}
        onClose={() => setClash(null)}
        onDecision={(saveAnyway) => {
          setClash(null);
          if (saveAnyway) onSave(occ, target);
        }}
      />
      {alertElement}
    </KeyboardAvoidingView>
  );
}
