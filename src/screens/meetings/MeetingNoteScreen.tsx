import React, { useState } from 'react';
import { Text, TextInput } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { saveMeetingToDb } from '../../data/repositories/meetingsRepo.ts';
import { MeetingFormFrame } from './components/MeetingFormFrame.tsx';
import { meetingName } from './meetingText.ts';
import { useMeeting } from './useMeeting.ts';
import { createStyles } from './meetings.styles.ts';

/** Tulis catatan (41:1574). */
export function MeetingNoteScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const { item } = useMeeting();
  const initial = item?.meeting?.notes ?? '';
  const [notes, setNotes] = useState(initial);
  if (!item) return null;

  return (
    <MeetingFormFrame
      title={t('meetings.noteTitle')}
      saveLabel={t('meetings.saveNote')}
      savedToast={t('toast.changes')}
      isDirty={notes.trim() !== initial.trim()}
      onSave={() => {
        saveMeetingToDb(item, { notes });
        return true;
      }}
    >
      <Text style={[styles.eyebrow, styles.noteHead]} numberOfLines={1}>
        {[meetingName(t, item), item.meeting?.title].filter(Boolean).join(' · ')}
      </Text>
      <TextInput
        value={notes}
        onChangeText={setNotes}
        multiline
        style={styles.noteInput}
        placeholder={t('meetings.notePh')}
        placeholderTextColor={colors.textMuted}
        accessibilityLabel={t('meetings.note')}
        importantForAutofill="no"
      />
    </MeetingFormFrame>
  );
}
